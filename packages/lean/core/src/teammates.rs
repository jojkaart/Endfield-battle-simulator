//! What the operators the player doesn't control do by themselves: their basic attacks, one chain after the other.

use crate::fight::Fight;
use crate::ids::OperatorId;
use crate::model::Model;
use crate::schedule::{AttackAfter, Coming, Due};
use crate::time::Frame;
use crate::triggers::cast_skill;

/// A teammate's next attack is due: it waits for a skill of theirs, goes on with the chain or starts a new one.
pub fn attack(model: &Model, fight: &mut Fight, operator: OperatorId, after: AttackAfter) {
    let own = &model.operators[operator.0];
    let now = fight.now;
    let delay = match after {
        AttackAfter::TheStart => own.opening_delay,
        AttackAfter::ASwap => own.attack_delay,
        AttackAfter::TheStepBefore | AttackAfter::APause => 0,
    };
    let start = busy_until(model, fight, operator).map_or(now, |end| end + own.attack_delay).max(now + delay);
    if start > now {
        return attack_later(model, fight, operator, start, AttackAfter::APause);
    }
    let by_itself = fight.acts.running(operator).is_some_and(|acting| acting.by_itself);
    let next = fight.acts.next_steps(operator).next().copied().filter(|next| next.until >= now);
    let next = next.filter(|_| by_itself && after == AttackAfter::TheStepBefore);
    if let Some(next) = next.filter(|next| next.from > now) {
        return attack_later(model, fight, operator, next.from, after);
    }
    let first = || fight.buffs.attack_button(&own.buttons, fight.now).or(own.buttons.first_attacks.first().copied());
    let Some(skill) = next.map(|next| next.skill).or_else(first) else { return };
    cast_skill(model, fight, skill, true);
    let next = fight.acts.next_steps(operator).next().copied();
    match next {
        Some(next) => attack_later(model, fight, operator, next.from.max(now + 1), AttackAfter::TheStepBefore),
        None => attack_later(model, fight, operator, now + model.chain_pause, AttackAfter::APause),
    }
}

/// The end of a skill the player pressed: when any other could cut it short and nothing more is to leave it.
fn busy_until(model: &Model, fight: &Fight, operator: OperatorId) -> Option<Frame> {
    let acting = fight.acts.running(operator).filter(|acting| !acting.by_itself)?;
    let awaited = fight.schedule.last_awaited(acting.cast);
    Some(acting.free_from(model).max(awaited.unwrap_or(0)))
}

fn attack_later(model: &Model, fight: &mut Fight, operator: OperatorId, frame: Frame, after: AttackAfter) {
    fight.schedule.add(model, Due { frame, clock: operator, cast: None, what: Coming::TeammateAttack(after) });
}

/// Every teammate attacks from the fight's start on.
pub fn start(model: &Model, fight: &mut Fight) {
    for operator in (0..model.operators.len()).map(OperatorId).filter(|&operator| operator != model.controlled) {
        attack_later(model, fight, operator, 0, AttackAfter::TheStart);
    }
}
