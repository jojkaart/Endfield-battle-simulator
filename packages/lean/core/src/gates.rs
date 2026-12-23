//! What a press waits for: whether a skill can start now, what each button shows, and which combo the shared key fires.

use crate::conditions::{Moment, amount, met};
use crate::fight::Fight;
use crate::ids::{OperatorId, SkillId, WindowId};
use crate::kinds::SkillKind;
use crate::model::{BasicAttack, Deed, Model};
use crate::time::Frame;

/// Whether a press of the skill starts it on this frame.
pub fn can_start(model: &Model, fight: &Fight, id: SkillId) -> bool {
    let skill = &model.skills[id.0];
    let Some(press) = &skill.press else { return false };
    usable(model, fight, id)
        && (!skill.finisher
            || fight.stagger.can_be_finished(fight.now) && !attacks_are_enhanced(model, fight, skill.operator))
        && press.basic.is_none_or(|basic| fits_the_chain(model, fight, id, basic))
        && lets_go(model, fight, id)
        && (own_hits_left(fight, skill.operator) || met(fight, Some(&skill.beside), Moment::with_count(1)))
        && met(fight, press.available.as_ref(), Moment::with_count(1))
        && skill.window.is_none_or(|window| !behind_an_older_icon(model, fight, window))
}

/// Whether the attack button is one of the attacks a battle skill or an ultimate brings.
fn attacks_are_enhanced(model: &Model, fight: &Fight, operator: OperatorId) -> bool {
    let buttons = &model.operators[operator.0].buttons;
    let is_available = |id: &SkillId| {
        let press = model.skills[id.0].press.as_ref().expect("an attack no press casts");
        met(fight, press.available.as_ref(), Moment::with_count(1))
    };
    fight.buffs.attack_button(buttons, fight.now).is_some() || buttons.enhanced_attacks.iter().any(is_available)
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
    ready(model, fight, id)
        && fight.sp.enough(&model.sp, fight.now, amount(fight, &skill.sp_cost, Moment::with_count(1)))
        && fight.energy.enough(skill.operator, skill.energy_cost)
}

/// Off its cooldown, and for a combo its window open.
fn ready(model: &Model, fight: &Fight, id: SkillId) -> bool {
    let window = model.skills[id.0].window;
    fight.cooldowns.over(id) <= fight.now && window.is_none_or(|window| is_open(fight, window))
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
            way.from <= playing
                && playing <= way.until
                && (!way.as_next_step || is_next_step(fight, skill.operator, id))
        })
    };
    let held_off = running
        .held_off
        .iter()
        .any(|x| x.from <= playing && playing < x.until && !(x.but_ultimates && skill.kind == SkillKind::Ultimate));
    let free = skill.priority > running.priority || acting.free_from(model) <= fight.now || goes_over();
    free && !held_off
}

/// A later step of the basic attacks comes in its window; the first one when no other step still can. While a buff
/// makes the attack button something else, only that.
fn fits_the_chain(model: &Model, fight: &Fight, id: SkillId, basic: BasicAttack) -> bool {
    let operator = model.skills[id.0].operator;
    if let Some(button) = fight.buffs.attack_button(&model.operators[operator.0].buttons, fight.now) {
        return button == id;
    }
    let now = fight.now;
    let mut steps = fight.acts.next_steps(operator);
    match basic {
        BasicAttack::First => !steps.any(|step| step.skill != id && step.from <= now && now <= step.holds_off_first),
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

/// One key fires every combo, the icon that has been up longest first: whether another operator's comes before.
fn behind_an_older_icon(model: &Model, fight: &Fight, window: WindowId) -> bool {
    let place = |window: WindowId| {
        let owner = model.windows[window.0].operator;
        (up_since(model, fight, window), model.operators[owner.0].combo_rank)
    };
    let own = model.windows[window.0].operator;
    (0..model.windows.len()).map(WindowId).any(|other| {
        let up = model.windows[other.0].operator != own && is_open(fight, other);
        up && up_since(model, fight, other) <= fight.now && place(other) < place(window)
    })
}

/// When an open window's icon came up: once a combo it is for is off cooldown.
fn up_since(model: &Model, fight: &Fight, window: WindowId) -> Frame {
    let over = model.windows[window.0].skills.iter().map(|&skill| fight.cooldowns.over(skill)).min();
    let opened = fight.windows.opened(window).expect("the icon of a window that never opened").from;
    opened.max(over.unwrap_or(0))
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

/// Whether the combo key fires this operator's.
pub fn combo_next(model: &Model, fight: &Fight, operator: OperatorId) -> bool {
    let Some(skill) = shown(model, fight, operator, SkillKind::Combo) else { return false };
    let window = model.skills[skill.0].window;
    ready(model, fight, skill) && window.is_none_or(|window| !behind_an_older_icon(model, fight, window))
}

/// Whether a button is lit up, and shows one of some skills.
pub fn button_usable(
    model: &Model,
    fight: &Fight,
    operator: OperatorId,
    button: SkillKind,
    shows: Option<&[SkillId]>,
) -> bool {
    shown(model, fight, operator, button)
        .is_some_and(|skill| shows.is_none_or(|shows| shows.contains(&skill)) && usable(model, fight, skill))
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
