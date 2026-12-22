//! A landing: what a hit does, phase by phase. The logs settle the order (docs/design/lean-core.md, "Settled rules").

use crate::afflict::apply;
use crate::conditions::{Moment, amount, met};
use crate::damage::{Asking, NO_CAST, Strike, land, land_fixed, land_status, staggered_factor, zones};
use crate::events::{Happened, Origin};
use crate::fight::Fight;
use crate::giving::{gain_energy, gain_sp, give_buff};
use crate::holds::{freeze, stop_for_break};
use crate::ids::OperatorId;
use crate::kinds::{Element, Reaction, SkillKind};
use crate::model::{Application, GivenBuff, Hit, HitDamage, Model, Phase};
use crate::schedule::{ComingHit, Read};
use crate::statistics::{EnergyFrom, Source};
use crate::triggers::{act_on, hear, hear_new};
use crate::zones::{ATTACKERS_OWN, Zone, Zones};
use std::ops::Range;

pub fn land_hit(model: &Model, fight: &mut Fight, coming: ComingHit) {
    let hit = &model.hits[coming.hit.0];
    let by = Origin { operator: hit.operator, kind: hit.kind };
    let mut moment = Moment::with_count(coming.count);

    let start = fight.events.end();
    if let Some(gain) = coming.brings_sp_of.and_then(|skill| model.skills[skill.0].sp.as_ref()) {
        gain_sp(model, fight, gain, by.operator, moment);
    }
    let sp_of_cast = fight.events.since(start);
    let extra = hit.extra.as_ref().filter(|extra| met(fight, Some(&extra.condition), moment));
    let extra = extra.map_or(1.0, |extra| extra.factor);

    let afflicted = afflict(model, fight, &hit.applies, by, &mut moment);
    give_before_damage(model, fight, hit, by, moment);
    land_first(model, fight, &afflicted, by);
    let crit = deal_damage(model, fight, coming, extra, moment);

    let buffs = give_buffs(model, fight, &hit.buffs_after_damage, by.operator, moment);
    let sp_of_hit = gain_from_hit(model, fight, hit, moment);
    land_reactions(model, fight, &afflicted, by.operator);
    let stagger = deal_stagger(model, fight, hit, moment);

    let landed = fight.events.end();
    fight.events.add(by.operator, 1, Happened::Hit { hit: coming.hit, crit });
    let set_off = fight.events.end();
    hear(model, fight, landed..set_off, Phase::AfterDamage, Some(by));
    freeze_enemy(model, fight, &afflicted);
    for events in [afflicted.events, stagger, buffs, sp_of_cast, sp_of_hit] {
        hear(model, fight, events, Phase::AfterDamage, Some(by));
    }
    hear_new(model, fight, set_off, Some(by));
    fight.events.forget_from(start);
}

// Statuses: what applying some does, whoever applies them. `afflict` first, then `land_first`, `land_reactions` and
// `freeze_enemy`; a hit does its own damage and gains in between.

/// What some applications did to the enemy, and what the damage of it reads from an earlier moment.
struct Afflicted {
    events: Range<usize>,
    /// By reaction made: its damage's zones before the triggers that act on it.
    before_triggers: [Option<Zones>; 4],
    lifted: bool,
    /// The Lift's zones before the triggers that act on the Shatter it caused.
    before_shatter: Option<Zones>,
}

/// Applies them and lets the triggers act that do so before any damage: those on an infliction before it becomes a
/// reaction, those on a Shatter last.
fn afflict(
    model: &Model,
    fight: &mut Fight,
    applications: &[Application],
    by: Origin,
    moment: &mut Moment,
) -> Afflicted {
    let start = fight.events.end();
    for application in applications {
        if met(fight, application.condition.as_ref(), *moment) {
            moment.consumed += apply(model, fight, &application.what, by);
        }
    }
    let events = fight.events.since(start);
    act_on(model, fight, events.clone(), Phase::Infliction, Some(by));
    let before_triggers = zones_of_reactions(model, fight, events.clone(), by.operator);

    act_on(model, fight, events.clone(), Phase::BeforeDamage, Some(by));
    let happened = |is: fn(&Happened) -> bool| events.clone().any(|index| is(&fight.events.at(index).what));
    let lifted = happened(|what| matches!(what, Happened::Lift { .. }));
    let shattered = happened(|what| matches!(what, Happened::Shatter));
    let lift = model.operators[by.operator.0].status_hits.lift.class;
    let before_shatter = (lifted && shattered).then(|| zones(model, fight, lift, NO_CAST));
    act_on(model, fight, events.clone(), Phase::OnShatter, Some(by));
    Afflicted { events, before_triggers, lifted, before_shatter }
}

fn zones_of_reactions(model: &Model, fight: &Fight, events: Range<usize>, by: OperatorId) -> [Option<Zones>; 4] {
    let status_hits = &model.operators[by.0].status_hits;
    let mut all = [None; 4];
    for event in events.map(|index| fight.events.at(index)) {
        if let Happened::Reaction { reaction, .. } = event.what {
            let class = status_hits.reaction.of(reaction).of(event.count).class;
            all[reaction as usize] = Some(zones(model, fight, class, NO_CAST));
        }
    }
    all
}

/// What a reaction's own damage has as it was before the triggers that act on the reaction: Corrosion everything of the
/// attacker's, the others their damage bonus alone.
fn read_before_triggers(reaction: Reaction) -> &'static [Zone] {
    match reaction {
        Reaction::Corrosion => &ATTACKERS_OWN,
        Reaction::Combustion | Reaction::Electrification | Reaction::Solidification => &[Zone::DamageBonus],
    }
}

/// What comes before the damage of the hit behind it: Combustion takes its operator's ATK, and a Lift lands, whose
/// triggers act at once.
fn land_first(model: &Model, fight: &mut Fight, afflicted: &Afflicted, by: Origin) {
    if afflicted.before_triggers[Reaction::Combustion as usize].is_some() {
        note_combustion_atk(model, fight);
    }
    if !afflicted.lifted {
        return;
    }
    let lift = model.operators[by.operator.0].status_hits.lift;
    let mut read = zones(model, fight, lift.class, NO_CAST);
    if let Some(before) = &afflicted.before_shatter {
        read.take_from(before, &ATTACKERS_OWN);
    }
    land_status(model, fight, lift, read, true);
    act_on(model, fight, afflicted.events.clone(), Phase::OnLift, Some(by));
}

/// The damage of the reactions and Shatters.
fn land_reactions(model: &Model, fight: &mut Fight, afflicted: &Afflicted, by: OperatorId) {
    for index in afflicted.events.clone() {
        let event = fight.events.at(index);
        if let Happened::Reaction { reaction, .. } = event.what {
            let status = *model.operators[by.0].status_hits.reaction.of(reaction).of(event.count);
            let before = afflicted.before_triggers[reaction as usize].expect("a reaction without its zones");
            let mut read = zones(model, fight, status.class, NO_CAST);
            read.take_from(&before, read_before_triggers(reaction));
            land_status(model, fight, status, read, true);
        } else if matches!(event.what, Happened::Shatter) {
            let status = *model.operators[event.operator.0].status_hits.shatter.of(event.count);
            let read = zones(model, fight, status.class, NO_CAST);
            land_status(model, fight, status, read, true);
        }
    }
}

/// The controls among them that stop the enemy's clock.
fn freeze_enemy(model: &Model, fight: &mut Fight, afflicted: &Afflicted) {
    for index in afflicted.events.clone() {
        if let Happened::Control { freezes: Some(frames), .. } = fight.events.at(index).what {
            freeze(model, fight, frames);
        }
    }
}

// The hit's own

/// The buffs and SP a hit gives before its damage, and what they set off.
fn give_before_damage(model: &Model, fight: &mut Fight, hit: &Hit, by: Origin, moment: Moment) {
    let start = fight.events.end();
    give_buffs(model, fight, &hit.buffs_before_damage, by.operator, moment);
    hear_new(model, fight, start, Some(by));
    if hit.sp_before_damage
        && let Some(gain) = &hit.sp
    {
        gain_sp(model, fight, gain, by.operator, moment);
        hear_new(model, fight, start, Some(by));
    }
}

/// The hit's own damage; whether it crit.
fn deal_damage(model: &Model, fight: &mut Fight, coming: ComingHit, extra: f64, moment: Moment) -> bool {
    let hit = &model.hits[coming.hit.0];
    let source = Source::Hit(coming.hit);
    let strength = match &hit.damage {
        HitDamage::Fixed => {
            let Read::Damage(damage) = coming.read else { panic!("a hit of fixed damage without its damage") };
            land_fixed(fight, source, damage);
            return false;
        }
        HitDamage::Strength(strength) => amount(fight, strength, moment),
    };
    let asking = Asking { cast: coming.cast, not_raised_by: coming.not_raised_by };
    let mut read = zones(model, fight, hit.class, asking);
    if let Read::Atk(atk) = coming.read {
        read.set(Zone::Atk, atk);
    }
    let staggered = if hit.finisher { model.enemy.staggered_damage } else { staggered_factor(model, fight) };
    let strike = Strike {
        source,
        cast: coming.cast,
        damage: read.factor() * strength * extra * staggered,
        crit_rate: read.of(Zone::CritRate),
        crit_damage: read.of(Zone::CritDamage),
        rolls: hit.rolls,
    };
    land(model, fight, strike)
}

fn give_buffs(model: &Model, fight: &mut Fight, buffs: &[GivenBuff], by: OperatorId, moment: Moment) -> Range<usize> {
    let start = fight.events.end();
    for given in buffs {
        if met(fight, given.condition.as_ref(), moment) {
            give_buff(model, fight, given.buff, by, moment);
        }
    }
    fight.events.since(start)
}

/// The SP and ultimate energy a hit gives after its damage.
fn gain_from_hit(model: &Model, fight: &mut Fight, hit: &Hit, moment: Moment) -> Range<usize> {
    let start = fight.events.end();
    if let Some(gain) = hit.sp.as_ref().filter(|_| !hit.sp_before_damage) {
        gain_sp(model, fight, gain, hit.operator, moment);
    }
    if let Some(energy) = &hit.energy {
        let gain = amount(fight, energy, moment);
        gain_energy(model, fight, hit.operator, gain, EnergyFrom::AHit);
    }
    fight.events.since(start)
}

fn deal_stagger(model: &Model, fight: &mut Fight, hit: &Hit, moment: Moment) -> Range<usize> {
    let start = fight.events.end();
    let Some(stagger) = &hit.stagger else { return start..start };
    let stagger = amount(fight, stagger, moment);
    let blow = fight.stagger.take(&model.enemy, fight.now, stagger);
    for _ in 0..blow.nodes {
        fight.events.add(hit.operator, 1, Happened::StaggerNode);
    }
    if blow.broke {
        fight.events.add(hit.operator, 1, Happened::Staggered);
        stop_for_break(model, fight);
    }
    fight.events.since(start)
}

// Status damage with a time of its own

/// An Arts Burst, by its operator's own damage; `kind` is of the skill whose infliction made it.
pub fn land_burst(model: &Model, fight: &mut Fight, operator: OperatorId, element: Element, kind: SkillKind) {
    let by = Some(Origin { operator, kind });
    let start = fight.events.end();
    fight.events.add(operator, 1, Happened::Burst(element));
    let burst = fight.events.since(start);
    act_on(model, fight, burst.clone(), Phase::BeforeDamage, by);
    let status = *model.operators[operator.0].status_hits.burst.of(element);
    let read = zones(model, fight, status.class, NO_CAST);
    land_status(model, fight, status, read, true);
    act_on(model, fight, burst, Phase::AfterDamage, by);
    fight.events.forget_from(start);
}

/// A tick of Combustion takes the ATK its operator had at the tick before.
pub fn land_combustion_tick(model: &Model, fight: &mut Fight) {
    let (_, combustion, burning) = fight.statuses.next_combustion_tick().expect("a tick without Combustion");
    let status = *model.operators[combustion.by.0].status_hits.combustion_tick.of(combustion.level);
    let mut read = zones(model, fight, status.class, NO_CAST);
    read.set(Zone::Atk, burning.atk);
    fight.statuses.pass_combustion_tick(model.enemy.combustion_every);
    land_status(model, fight, status, read, false);
    note_combustion_atk(model, fight);
}

fn note_combustion_atk(model: &Model, fight: &mut Fight) {
    let Some(combustion) = fight.statuses.reaction(Reaction::Combustion, fight.now) else { return };
    let class = model.operators[combustion.by.0].status_hits.combustion_tick.of(combustion.level).class;
    let atk = zones(model, fight, class, NO_CAST).of(Zone::Atk);
    fight.statuses.set_combustion_atk(atk);
}
