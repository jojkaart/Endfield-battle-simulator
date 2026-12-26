//! A fight somebody watched: what they saw is said to it, each thing on its frame. Nothing is decided here and no gate is
//! asked (docs/design/lean-core-stage5.md, section 3).

use crate::acting::{MOST_JUMPS, Path, Skip};
use crate::buffs::Lasts;
use crate::casts::{cast, take_control};
use crate::fight::Fight;
use crate::giving::bar_broke;
use crate::holds::stand_still;
use crate::ids::{HitId, OperatorId, SkillId, TriggerId};
use crate::model::{Model, Skill};
use crate::play::{advance, start};
use crate::resources::Energy;
use crate::schedule::SeenHit;
use crate::statuses::Infliction;
use crate::time::Frame;
use crate::triggers::{hear_cast, hear_new, touch};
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
    /// The share of its HP the enemy has.
    Enemy(f64),
    /// The world's clock stands still for so many frames; `all`: everyone's.
    Hold {
        frames: Frame,
        all: bool,
    },
    /// What is still to come of these hits finds nothing, but for those seen to land.
    Misses(Vec<HitId>),
    /// The team has so much SP, none of it returned by skills.
    Sp(f64),
    /// Each operator has so much ultimate energy.
    Energy(Vec<f64>),
    /// The enemy's infliction has so many stacks, if it has one.
    Stacks(i32),
    /// The Stagger bar breaks, and `stops` the clocks unless they were seen to stand still for it already.
    Staggered {
        by: OperatorId,
        stops: bool,
    },
    /// The bar is full, and a Stagger over.
    Calm,
    Lasts(Lasts),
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
        What::Enemy(share) => fight.enemy_hp = *share,
        What::Hold { frames, all } => stand_still(model, fight, *frames, *all),
        What::Misses(hits) => fight.schedule.miss(hits),
        What::Sp(amount) => fight.sp.set(fight.now, *amount),
        What::Energy(amounts) => fight.energy = Energy::new(model, amounts),
        What::Stacks(stacks) => {
            if let Some(there) = fight.statuses.infliction(fight.now) {
                fight.statuses.set_infliction(Infliction { stacks: *stacks, ..there });
            }
        }
        What::Staggered { by, stops } => {
            fight.stagger.break_down();
            bar_broke(model, fight, *by, *stops);
        }
        What::Calm => fight.stagger.calm(&model.enemy),
        What::Lasts(seen) => fight.buffs.lasts(fight.now, seen),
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
