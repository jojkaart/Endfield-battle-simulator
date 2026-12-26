//! What happens in a fight that triggers can hear: one queue of events, and who hears each.

use crate::ids::{BuffId, CastId, ClassId, ControlId, HitId, OperatorId, SkillId, SpSourceId, StackId, TriggerId};
use crate::kinds::{Attack, Element, Physical, Reaction, SkillKind};
use crate::model::Model;
use crate::time::Frame;
use crate::zones::AtkOfThen;
use serde::Serialize;
use std::ops::Range;

#[derive(Clone, Copy, Serialize)]
pub struct Event {
    /// Who caused it; the owner of a buff; whom the enemy attacks.
    pub operator: OperatorId,
    /// What a kit's "count" reads: a cast's from its combo window, a status's stacks or level, else 1.
    pub count: i32,
    pub what: Happened,
    /// The class of the damage the status dealt by itself, if that crit.
    pub crit: Option<ClassId>,
}

#[derive(Clone, Copy, Serialize)]
pub enum Happened {
    BuffEnded {
        buff: BuffId,
        used_up: bool,
        remains: Remains,
    },
    BuffGiven(BuffId),
    BuffTick {
        buff: BuffId,
        at_its_start: bool,
        atk_of_last_tick: AtkOfThen,
    },
    Burst(Element),
    /// `of_hit`: its damage is a kit's hit, not the one that comes a while after an infliction.
    BurstApplied {
        element: Element,
        of_hit: bool,
    },
    Cast {
        skill: SkillId,
        cast: CastId,
        beside: bool,
    },
    ComboCooldownEnded,
    Control {
        control: ControlId,
        freezes: Option<Frame>,
    },
    EnemyAttack(Attack),
    FightStart,
    Heal {
        healed: OperatorId,
        kind: SkillKind,
    },
    Hit {
        hit: HitId,
        crit: bool,
    },
    Inflicted {
        element: Element,
        before: i32,
    },
    InflictionConsumed(Element),
    Physical(Physical),
    ReactionConsumed(Reaction),
    ReactionForced(Reaction),
    ReactionMade {
        reaction: Reaction,
        met: Element,
    },
    Shatter,
    Sp(SpSourceId),
    StackChanged(StackId),
    StaggerNode,
    Staggered,
    /// Somebody walked onto what a kit left on the ground: only a watched fight tells, and the one trigger it is for.
    Touched,
    Vulnerable {
        before: i32,
    },
}

/// What is known of a buff that ended, or of several at once.
#[derive(Clone, Copy, Default, Serialize)]
pub struct Remains {
    /// The damage recorded.
    pub recorded: f64,
    /// The frames of its own time it wasn't on for; of several the most.
    pub unused: Frame,
}

impl Remains {
    pub fn and(self, other: Remains) -> Remains {
        Remains { recorded: self.recorded + other.recorded, unused: self.unused.max(other.unused) }
    }
}

impl Event {
    /// Whom it is about, where a trigger does something for each: of a heal who was healed.
    pub fn subject(&self) -> OperatorId {
        if let Happened::Heal { healed, .. } = self.what { healed } else { self.operator }
    }
}

impl Happened {
    pub fn cast(&self) -> Option<CastId> {
        if let Happened::Cast { cast, .. } = self { Some(*cast) } else { None }
    }

    /// What a combo repeats of it: of a reaction an infliction of its element, or, at once, of the one it met.
    pub fn repeated(self, at_once: bool) -> Happened {
        let Happened::ReactionMade { reaction, met } = self else { return self };
        Happened::Inflicted { element: if at_once { met } else { reaction.element() }, before: 0 }
    }

    /// When a landing lets a trigger act on this, one that acts before the hit's damage or another.
    pub fn phase(&self, before_damage: bool, on_infliction: bool) -> Phase {
        match (self, before_damage) {
            (_, true) if on_infliction => Phase::Infliction,
            (Happened::Shatter, true) => Phase::Shatter,
            (_, true) => Phase::BeforeDamage,
            (Happened::Physical(status), false) if status.lands_first() => Phase::AfterStatus,
            (_, false) => Phase::AfterDamage,
        }
    }
}

/// The moments of a landing in which triggers act on what happened in it, in their order. Outside a landing every
/// trigger acts as its event happens.
#[derive(Clone, Copy, PartialEq, Eq)]
pub enum Phase {
    /// On an infliction, before what a reaction's own damage reads.
    Infliction,
    /// On anything else that acts before the hit's damage.
    BeforeDamage,
    /// On a Shatter: the damage of a Lift, Knock Down or Crush behind it doesn't have what they give.
    Shatter,
    /// Right after the own damage of a Lift, Knock Down or Crush, before the hit's.
    AfterStatus,
    AfterDamage,
}

/// The skill that set something off: a landing's or a cast's triggers know whose it is and which kind.
#[derive(Clone, Copy, Serialize)]
pub struct Origin {
    pub operator: OperatorId,
    pub kind: SkillKind,
    /// None: a trigger's hit or a burst.
    pub cast: Option<CastId>,
}

impl Origin {
    /// The kind of the skill behind something, where it is this operator's own.
    pub fn kind_of(by: Option<Origin>, operator: OperatorId) -> SkillKind {
        by.filter(|by| by.operator == operator).map_or(SkillKind::None, |by| by.kind)
    }
}

/// The events not heard yet. Whoever adds some has them heard and takes them off again, so a rule that runs inside
/// another adds its own behind the other's.
#[derive(Clone, Default, Serialize)]
pub struct Events {
    queue: Vec<Event>,
}

/// More events at once than any kit sets off: triggers that set each other off without an end.
const TOO_MANY: usize = 4096;

impl Events {
    pub fn add(&mut self, operator: OperatorId, count: i32, what: Happened) {
        assert!(self.queue.len() < TOO_MANY, "triggers set each other off without an end");
        self.queue.push(Event { operator, count, what, crit: None });
    }

    /// The own damage of the status that this event is about crit.
    pub fn crit(&mut self, index: usize, class: ClassId) {
        self.queue[index].crit = Some(class);
    }

    /// Where the next event goes.
    pub fn end(&self) -> usize {
        self.queue.len()
    }

    /// The events added since `from`.
    pub fn since(&self, from: usize) -> Range<usize> {
        from..self.queue.len()
    }

    pub fn at(&self, index: usize) -> Event {
        self.queue[index]
    }

    pub fn those(&self, range: Range<usize>) -> &[Event] {
        &self.queue[range]
    }

    pub fn forget_from(&mut self, from: usize) {
        self.queue.truncate(from);
    }
}

/// The triggers that hear an event, in the order they act.
pub fn listeners<'a>(model: &'a Model, event: &Event) -> &'a [TriggerId] {
    let heard = &model.listeners;
    let by = event.operator.0;
    match event.what {
        Happened::BuffEnded { buff, used_up, .. } => &heard.buff_ended[buff.0][usize::from(used_up)],
        Happened::BuffGiven(buff) => &heard.buff_given[buff.0],
        Happened::BuffTick { buff, .. } => &heard.buff_tick[buff.0],
        Happened::Burst(element) => &heard.burst.of(element)[by],
        Happened::BurstApplied { element, .. } => &heard.burst_applied.of(element)[by],
        Happened::Cast { skill, beside, .. } => &heard.cast[skill.0][usize::from(beside)],
        Happened::ComboCooldownEnded => &heard.combo_cooldown_ended[by],
        Happened::Control { control, .. } => &heard.control[control.0][by],
        Happened::EnemyAttack(Attack::Arts(element)) => &heard.attacked_with_arts.of(element)[by],
        Happened::EnemyAttack(Attack::Charge) => &heard.enemy_charge,
        Happened::EnemyAttack(Attack::Physical) => &heard.attacked_physically[by],
        Happened::FightStart => &heard.fight_start,
        Happened::Heal { healed, kind } => &heard.heal.of(kind)[by][healed.0],
        Happened::Hit { hit, crit } => &heard.hit[hit.0][usize::from(crit)],
        Happened::Inflicted { element, .. } => &heard.inflicted.of(element).of(event.count)[by],
        Happened::InflictionConsumed(element) => &heard.consumed.of(element)[by],
        Happened::Physical(status) => &heard.physical.of(status)[by],
        Happened::ReactionConsumed(reaction) => &heard.reaction_consumed.of(reaction)[by],
        Happened::ReactionForced(reaction) => &heard.reaction_forced.of(reaction)[by],
        Happened::ReactionMade { reaction, met } => &heard.reaction_made.of(reaction).of(met)[by],
        Happened::Shatter => &heard.shatter[by],
        Happened::Sp(source) => &heard.sp[source.0],
        Happened::StackChanged(stack) => &heard.stack_changed[stack.0],
        Happened::StaggerNode => &heard.stagger_node[by],
        Happened::Staggered => &heard.staggered[by],
        Happened::Touched => &[],
        Happened::Vulnerable { before } => &heard.vulnerable[before as usize].of(event.count)[by],
    }
}
