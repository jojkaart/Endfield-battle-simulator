//! A fight somebody watched: what they saw is said to it, each thing on its frame. Nothing is decided here and no gate is
//! asked (docs/design/lean-core-stage5.md, section 3).

use crate::acting::{MOST_JUMPS, Path, Skip};
use crate::casts::{cast, end_running, take_control};
use crate::fight::Fight;
use crate::giving::{bar_broke, move_combo_cooldown_end};
use crate::holds::stand_still;
use crate::ids::{BuffId, OperatorId, SkillId, TriggerId};
use crate::kinds::SkillKind;
use crate::model::Model;
use crate::play::{advance, start};
use crate::resources::Energy;
use crate::schedule::SeenHit;
use crate::time::{Frame, NEVER};
use crate::triggers::{hear_cast, hear_new, touch};
use serde::Deserialize;

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Watched {
    /// By frame; on one, in the order they are said. Each comes after what lands on its frame.
    seen: Vec<(Frame, What)>,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase", rename_all_fields = "camelCase")]
enum What {
    /// `by_itself`: a teammate's own attack. `jumps` None: the core judges them. The hits not named come when the kit has
    /// them.
    Cast { skill: SkillId, by_itself: bool, jumps: Option<[Option<Skip>; MOST_JUMPS]>, hits: Vec<SeenHit> },
    /// The options a trigger takes from now on, one after the other; what was said of it before is over.
    Chose { trigger: TriggerId, options: Vec<usize> },
    /// The player controls them.
    Control(OperatorId),
    /// The operator's running skill is over.
    End(OperatorId),
    /// The share of its HP the enemy has.
    Enemy(f64),
    /// The world's clock stands still for so many frames; `all`: everyone's.
    Hold { frames: Frame, all: bool },
    /// The team has so much SP, none of it returned by skills.
    Sp(f64),
    /// Each operator has so much ultimate energy.
    Energy(Vec<f64>),
    /// The combos can be used, and no icon is lit.
    CombosReady,
    /// The Stagger bar breaks.
    Staggered(OperatorId),
    /// The bar is full, and a Stagger over.
    Calm,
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
        What::Cast { skill, by_itself, jumps, hits } => {
            let own = &model.skills[skill.0].hits;
            let other = hits.iter().map(|seen| seen.hit).find(|hit| !own.contains(hit)).map(|hit| hit.0);
            assert_eq!(other, None, "a hit was seen of skill {}, which has none such", skill.0);
            let start = fight.events.end();
            let path = jumps.map(|jumps| Path { jumps, seen: true });
            let cast = cast(model, fight, *skill, *by_itself, path);
            let seen_to = fight.schedule.put(cast, fight.now, hits);
            fight.acts.saw(model.skills[skill.0].operator, cast, seen_to);
            hear_cast(model, fight, *skill, cast, start);
        }
        What::Chose { trigger, options } => {
            fight.choices.retain(|(of, _)| of != trigger);
            fight.choices.extend(options.iter().map(|&option| (*trigger, option)));
        }
        What::Control(operator) => take_control(model, fight, *operator),
        What::End(operator) => end_running(model, fight, *operator),
        What::Enemy(share) => fight.enemy_hp = *share,
        What::Hold { frames, all } => stand_still(model, fight, *frames, *all),
        What::Sp(amount) => fight.sp.set(fight.now, *amount),
        What::Energy(amounts) => fight.energy = Energy::new(model, amounts),
        What::CombosReady => make_combos_ready(model, fight),
        What::Staggered(by) => {
            fight.stagger.break_down();
            bar_broke(model, fight, *by);
        }
        What::Calm => fight.stagger.calm(&model.enemy),
        What::Ticks(buff) => fight.buffs.tick_now(*buff, fight.now),
        What::Touched(trigger) => touch(model, fight, *trigger),
    }
    hear_new(model, fight, 0, None);
    fight.let_go_of_buffs(model);
}

fn make_combos_ready(model: &Model, fight: &mut Fight) {
    fight.windows.shut_all();
    let combos = model.skills.iter().enumerate().filter(|(_, skill)| skill.kind == SkillKind::Combo);
    for skill in combos.map(|(number, _)| SkillId(number)) {
        fight.cooldowns.add(skill, fight.now, -NEVER);
        move_combo_cooldown_end(model, fight, skill);
    }
}
