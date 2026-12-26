//! A fight somebody watched: what they saw is said to it, each thing on its frame. Nothing is decided here and no gate is
//! asked (docs/design/lean-core-stage5.md, section 3).

use crate::acting::{MOST_JUMPS, Path, Skip};
use crate::buffs::Ending;
use crate::casts::{cast, end_running, take_control};
use crate::events::Happened;
use crate::fight::Fight;
use crate::gates::is_open;
use crate::giving::{bar_broke, move_combo_cooldown_end};
use crate::holds::stand_still;
use crate::ids::{BuffId, OperatorId, SkillId, TriggerId, WindowId};
use crate::kinds::{Element, SkillKind};
use crate::model::{Model, Skill};
use crate::play::{advance, start};
use crate::resources::Energy;
use crate::schedule::SeenHit;
use crate::statuses::Infliction;
use crate::time::{Frame, NEVER};
use crate::triggers::{hear_cast, hear_new, touch};
use crate::windows::OpenWindow;
use serde::Deserialize;

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Watched {
    /// By frame; on one, in the order they are said. Each comes after what lands on its frame.
    seen: Vec<(Frame, What)>,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
struct SeenCast {
    skill: SkillId,
    /// A teammate's own attack.
    by_itself: bool,
    /// None: the core judges them.
    jumps: Option<[Option<Skip>; MOST_JUMPS]>,
    /// Those not named come when the kit has them.
    hits: Vec<SeenHit>,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase", rename_all_fields = "camelCase")]
enum What {
    Cast(SeenCast),
    /// The options a trigger takes from now on, one after the other; what was said of it before is over.
    Chose {
        trigger: TriggerId,
        options: Vec<usize>,
    },
    /// The player controls them.
    Control(OperatorId),
    /// The operator's running skill is over.
    End(OperatorId),
    /// The share of its HP the enemy has.
    Enemy(f64),
    /// The world's clock stands still for so many frames; `all`: everyone's.
    Hold {
        frames: Frame,
        all: bool,
    },
    /// A combo's icon is lit for the press on this frame: where nothing lit it here, by an infliction of this element.
    Lit {
        window: WindowId,
        element: Element,
    },
    /// What is still to come of the operator's running hits finds nothing, but for those seen to land.
    Misses(OperatorId),
    /// What this trigger was to do up to a frame doesn't come.
    Undone {
        trigger: TriggerId,
        until: Frame,
    },
    /// The operator's running skill comes to its last frame, whatever is cast before that.
    GoesOn(OperatorId),
    /// The team has so much SP, none of it returned by skills.
    Sp(f64),
    /// Each operator has so much ultimate energy.
    Energy(Vec<f64>),
    /// The enemy's infliction has so many stacks, if it has one.
    Stacks(i32),
    /// The combos can be used, and no icon is lit.
    CombosReady,
    /// The Stagger bar breaks.
    Staggered(OperatorId),
    /// The bar is full, and a Stagger over.
    Calm,
    /// A buff's time is over, if it is on.
    Ended(BuffId),
    /// A buff ticks.
    Ticks(BuffId),
    /// What this trigger waits for came: somebody walked onto it, or the enemy's shield broke.
    Touched(TriggerId),
}

pub fn play_watched(model: &Model, fight: &mut Fight, Watched { seen }: &Watched) {
    start(model, fight);
    for (frame, what) in seen {
        let in_order = (fight.now..=model.fight_frames).contains(frame);
        assert!(in_order, "what was seen on frame {frame} comes after frame {} or the fight's end", fight.now);
        advance(model, fight, *frame);
        happen(model, fight, what);
    }
    advance(model, fight, model.fight_frames);
}

fn happen(model: &Model, fight: &mut Fight, what: &What) {
    match what {
        What::Cast(seen) => begin(model, fight, seen),
        What::Chose { trigger, options } => {
            fight.choices.retain(|(of, _)| of != trigger);
            fight.choices.extend(options.iter().map(|&option| (*trigger, option)));
        }
        What::Control(operator) => take_control(model, fight, *operator),
        What::End(operator) => end_running(model, fight, *operator),
        What::Enemy(share) => fight.enemy_hp = *share,
        What::Hold { frames, all } => stand_still(model, fight, *frames, *all),
        What::Lit { window, element } => light(fight, *window, *element),
        What::Misses(operator) => fight.acts.last_cast(*operator).into_iter().for_each(|x| fight.schedule.miss(x)),
        What::Undone { trigger, until } => fight.schedule.undo(*trigger, *until),
        What::GoesOn(operator) => fight.acts.goes_on(model, *operator),
        What::Sp(amount) => fight.sp.set(fight.now, *amount),
        What::Energy(amounts) => fight.energy = Energy::new(model, amounts),
        What::Stacks(stacks) => {
            if let Some(there) = fight.statuses.infliction(fight.now) {
                fight.statuses.set_infliction(Infliction { stacks: *stacks, ..there });
            }
        }
        What::CombosReady => make_combos_ready(model, fight),
        What::Staggered(by) => {
            fight.stagger.break_down();
            bar_broke(model, fight, *by);
        }
        What::Calm => fight.stagger.calm(&model.enemy),
        What::Ended(buff) => {
            let now = fight.now;
            let ending = Ending { model, events: &mut fight.events, now, used_up: false };
            fight.buffs.end(ending, |x| x.buff == *buff && x.is_on(now));
        }
        What::Ticks(buff) => fight.buffs.tick_now(*buff, fight.now),
        What::Touched(trigger) => touch(model, fight, *trigger),
    }
    hear_new(model, fight, 0, None);
    fight.let_go_of_buffs(model);
}

fn begin(model: &Model, fight: &mut Fight, SeenCast { skill, by_itself, jumps, hits }: &SeenCast) {
    let Skill { hits: own, operator, .. } = &model.skills[skill.0];
    let other = hits.iter().map(|seen| seen.hit).find(|hit| !own.contains(hit)).map(|hit| hit.0);
    assert_eq!(other, None, "a hit was seen of skill {}, which has none such", skill.0);
    let start = fight.events.end();
    let path = jumps.map(|jumps| Path { jumps, seen: true });
    let cast = cast(model, fight, *skill, *by_itself, path);
    let seen_to = fight.schedule.put(cast, fight.now, hits);
    fight.acts.saw(*operator, cast, seen_to);
    hear_cast(model, fight, *skill, cast, start);
}

fn light(fight: &mut Fight, window: WindowId, element: Element) {
    if !is_open(fight, window) {
        let (now, by) = (fight.now, Happened::Inflicted { element, before: 0 });
        fight.windows.open(window, OpenWindow { from: now, until: now, count: 1, while_buff: None, by }, now);
    }
}

fn make_combos_ready(model: &Model, fight: &mut Fight) {
    fight.windows.shut_all();
    let combos = model.skills.iter().enumerate().filter(|(_, skill)| skill.kind == SkillKind::Combo);
    for skill in combos.map(|(number, _)| SkillId(number)) {
        fight.cooldowns.add(skill, fight.now, -NEVER);
        move_combo_cooldown_end(model, fight, skill);
    }
}
