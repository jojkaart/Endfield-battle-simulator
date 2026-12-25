//! What a press waits for: whether a skill can start now, what each button shows, and which combo the shared key fires.

use crate::conditions::{Moment, amount, met};
use crate::fight::Fight;
use crate::ids::{OperatorId, SkillId, WindowId};
use crate::kinds::SkillKind;
use crate::model::{BasicAttack, Deed, Model};
use crate::time::{Frame, rounded};

/// Whether a press of the skill starts it on this frame. The attack button asks on every frame, so what is quick to
/// ask and mostly says no comes first. No ultimate starts while another's cinematic runs: the logs have a team's stops
/// one after the other.
pub fn can_start(model: &Model, fight: &Fight, id: SkillId) -> bool {
    let skill = &model.skills[id.0];
    let Some(press) = &skill.press else { return false };
    lets_go(model, fight, id)
        && usable(model, fight, id)
        && (skill.kind != SkillKind::Ultimate || fight.now >= fight.stops.show_over)
        && (!skill.finisher
            || fight.stagger.can_be_finished(fight.now) && !attacks_are_enhanced(model, fight, skill.operator))
        && press.basic.is_none_or(|basic| fits_the_chain(model, fight, id, basic))
        && (own_hits_left(fight, skill.operator) || met(fight, Some(&skill.beside), Moment::with_count(1)))
        && met(fight, press.available.as_ref(), Moment::with_count(1))
        && older_icon(model, fight, id).is_none()
}

/// Whether the attack button is one of the attacks a battle skill or an ultimate brings.
fn attacks_are_enhanced(model: &Model, fight: &Fight, operator: OperatorId) -> bool {
    met(fight, Some(&model.operators[operator.0].buttons.enhanced), Moment::with_count(1))
}

/// Whether the player takes back whom they control from the one whose ultimate took it: once that ultimate can be cut
/// short and what it brought of attacks is over.
pub fn swaps_back(model: &Model, fight: &Fight) -> bool {
    let controlled = fight.acts.controlled();
    let running = fight.acts.running(controlled);
    let is_taking = running.is_some_and(|x| model.skills[x.skill.0].takes_control && x.free_from(model) > fight.now);
    controlled != model.controlled && !is_taking && !attacks_are_enhanced(model, fight, controlled)
}

/// What lights a skill's button up: off its cooldown, a combo's window open, its SP and energy there. Whether its
/// operator is busy isn't on the button.
fn usable(model: &Model, fight: &Fight, id: SkillId) -> bool {
    let skill = &model.skills[id.0];
    fight.cooldowns.over(id) <= fight.now
        && skill.window.is_none_or(|window| is_open(fight, window))
        && fight.sp.enough(&model.sp, fight.now, amount(fight, &skill.sp_cost, Moment::with_count(1)))
        && fight.energy.enough(skill.operator, skill.energy_cost)
}

fn is_open(fight: &Fight, window: WindowId) -> bool {
    let now = fight.now;
    let Some(open) = fight.windows.opened(window).filter(|open| open.until >= now) else { return false };
    open.while_buff
        .is_none_or(|buff| fight.buffs.all().iter().any(|x| x.buff == buff && x.is_on(now) && x.given <= open.from))
}

/// Whether the operator's running skill lets this one start: near its end, for a skill of a higher priority, or on
/// frames at which it can go over into this one; never on frames that hold it off, nor in a hit-stop, which only an
/// ultimate cuts short.
fn lets_go(model: &Model, fight: &Fight, id: SkillId) -> bool {
    let skill = &model.skills[id.0];
    let Some(acting) = fight.acts.running(skill.operator).filter(|acting| !acting.by_itself) else { return true };
    let running = &model.skills[acting.skill.0];
    if acting.in_hit_stop(fight.now) && skill.kind != SkillKind::Ultimate {
        return false;
    }
    let playing = acting.skill_frame(fight.now);
    let goes_over = || {
        let mut ways = running.goes_over.iter().filter(|way| way.skills.contains(&id));
        ways.any(|way| {
            // In a stop `playing` can fall behind a jump taken already.
            acting.frame_of(acting.first_played(way.from)) <= fight.now
                && playing <= way.until
                && (!way.as_next_step || is_next_step(fight, skill.operator, id))
        })
    };
    // A stop moves the running skill's start and the jumps it took by all it takes at once: where the skill really is,
    // it shows on the frame that adds what is still to take.
    let still = || fight.stops.still_to_take(model, Some(skill.operator), Some(acting.cast), fight.now);
    let held_off = running.held_off.iter().any(|x| {
        let reached = acting.skill_frame(fight.now + rounded(still()));
        x.from <= reached && reached < x.until && !(x.but_ultimates && skill.kind == SkillKind::Ultimate)
    });
    let free = skill.priority > running.priority || acting.free_from(model) <= fight.now || goes_over();
    free && !held_off
}

/// A later step of the basic attacks comes in its window; the first one when no other step still can. The game keeps
/// an attack input for the chain's next step from the cast on, so that step holds the first one off before its window
/// too; another choice of step does only in its own. While a buff makes the attack button something else, only that.
fn fits_the_chain(model: &Model, fight: &Fight, id: SkillId, basic: BasicAttack) -> bool {
    let operator = model.skills[id.0].operator;
    if let Some(button) = fight.buffs.attack_button(&model.operators[operator.0].buttons, fight.now) {
        return button == id;
    }
    let now = fight.now;
    match basic {
        BasicAttack::First => {
            let mut steps = fight.acts.next_steps(operator).enumerate();
            !steps.any(|(i, step)| step.skill != id && (i == 0 || step.from <= now) && now <= step.holds_off_first)
        }
        BasicAttack::Later => is_next_step(fight, operator, id),
    }
}

fn is_next_step(fight: &Fight, operator: OperatorId, id: SkillId) -> bool {
    let now = fight.now;
    fight.acts.next_steps(operator).any(|step| step.skill == id && step.from <= now && now <= step.until)
}

/// The hits of the operator's last cast have landed or left it.
fn own_hits_left(fight: &Fight, operator: OperatorId) -> bool {
    if fight.acts.running(operator).is_some_and(|acting| acting.by_itself) {
        return true;
    }
    let awaited = fight.acts.last_cast(operator).and_then(|cast| fight.schedule.last_awaited(cast));
    awaited.is_none_or(|frame| frame <= fight.now)
}

/// One key fires every combo, the icon that has been up longest first: whose it fires before this one, if there is.
pub fn older_icon(model: &Model, fight: &Fight, id: SkillId) -> Option<OperatorId> {
    let window = model.skills[id.0].window?;
    let place = |window: WindowId| {
        let owner = model.windows[window.0].operator;
        (up_since(model, fight, window), model.operators[owner.0].combo_rank)
    };
    let owner = |window: WindowId| model.windows[window.0].operator;
    let others = (0..model.windows.len()).map(WindowId).filter(|&other| {
        let up = owner(other) != owner(window) && is_open(fight, other);
        up && up_since(model, fight, other) <= fight.now && place(other) < place(window)
    });
    others.min_by_key(|&other| place(other)).map(owner)
}

/// When an open window's icon came up: once a combo it is for is off cooldown.
fn up_since(model: &Model, fight: &Fight, window: WindowId) -> Frame {
    let opened = fight.windows.opened(window).expect("the icon of a window that never opened").from;
    opened.max(fight.cooldowns.first_over(&model.windows[window.0].skills))
}

/// The skill an operator's button shows.
pub fn shown(model: &Model, fight: &Fight, operator: OperatorId, button: SkillKind) -> Option<SkillId> {
    let buttons = &model.operators[operator.0].buttons;
    let skills = match button {
        SkillKind::Battle => &buttons.battle,
        SkillKind::Combo => &buttons.combo,
        SkillKind::Ultimate => &buttons.ultimate,
        SkillKind::Basic | SkillKind::None => panic!("only battle skills, combos and ultimates have a button"),
    };
    skills.iter().copied().find(|&id| {
        let skill = &model.skills[id.0];
        let press = skill.press.as_ref().expect("a button shows a skill no press casts");
        let window = skill.window.filter(|_| press.shown_by_window);
        window.is_none_or(|window| is_open(fight, window))
            && met(fight, press.available.as_ref(), Moment::with_count(1))
    })
}

/// Whether an operator's combo is off its cooldown, its icon up or not.
pub fn combo_cooled(model: &Model, fight: &Fight, operator: OperatorId) -> bool {
    let skill = shown(model, fight, operator, SkillKind::Combo);
    skill.is_some_and(|skill| fight.cooldowns.over(skill) <= fight.now)
}

/// The skill an operator's button shows, if it is lit up.
pub fn lit(model: &Model, fight: &Fight, operator: OperatorId, button: SkillKind) -> Option<SkillId> {
    shown(model, fight, operator, button).filter(|&skill| usable(model, fight, skill))
}

/// The ring the game closes around some buttons: a press counts for more once it is there.
#[derive(Clone, Copy, PartialEq, Eq)]
pub enum Ring {
    None,
    /// The kit's trigger that brings it is on its way.
    Coming,
    On,
}

pub fn ring(model: &Model, fight: &Fight, id: SkillId) -> Ring {
    let Some(ring) = model.skills[id.0].press.as_ref().and_then(|press| press.ring) else { return Ring::None };
    if fight.buffs.has(ring, fight.now) {
        return Ring::On;
    }
    let brings = |deed: &Deed| matches!(deed, Deed::GiveBuff(giving) if giving.buff == ring);
    let coming = fight.schedule.triggers().any(|id| model.triggers[id.0].actions.iter().any(|x| brings(&x.what)));
    if coming { Ring::Coming } else { Ring::None }
}
