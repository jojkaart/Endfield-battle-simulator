//! What another decision than the player's would have brought: at some moments of a fight by rules a rule is followed
//! that he wouldn't follow, or one is held back, and he plays on from there by the list.

use crate::fight::Fight;
use crate::model::Model;
use crate::noticing::Noticing;
use crate::play::{advance, start};
use crate::player::Player;
use crate::resources::Energy;
use crate::rules::RuleList;
use crate::time::Frame;
use serde::{Deserialize, Serialize};

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Tries {
    pub seed: u32,
    /// What the operators start with.
    pub energy: Energy,
    list: RuleList,
    /// Which of its rules' needs are there is told of each moment. Nobody follows it, so nothing in it may count what
    /// the player has pressed. Only until the searches' analysis is the core's, which tells what was so.
    cues: RuleList,
    /// Frames in their order, and what to do instead on each.
    moments: Vec<(Frame, Vec<Other>)>,
    /// So many frames after a moment its damage is told, in their order; the last within the fight.
    horizons: Vec<Frame>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
enum Other {
    /// Follow this rule, whatever it needs.
    Follow(usize),
    /// Don't follow this one for so many frames.
    HoldBack(usize, Frame),
}

#[derive(Serialize)]
pub struct Moment {
    /// By rule of the cues, whether what it needs is there.
    cues: Vec<bool>,
    /// By what was done instead, the fight's damage up to each horizon; None: it couldn't be begun on that frame.
    damages: Vec<Option<Vec<f64>>>,
}

pub fn play_tries(model: &Model, tries: &Tries, fight: &mut Fight) -> Vec<Moment> {
    let Tries { seed, list, cues, moments, horizons, .. } = tries;
    let past_the_end = |frame: Frame| frame + horizons.last().unwrap_or(&0) > model.fight_frames;
    assert!(moments.is_sorted_by_key(|moment| moment.0), "the moments aren't in their order");
    assert!(horizons.is_sorted(), "the horizons aren't in their order");
    assert!(!moments.last().is_some_and(|moment| past_the_end(moment.0)), "a horizon is past the fight's end");
    let mut player = Player::new(list, *seed, false);
    start(model, fight);
    let mut told = Vec::new();
    for (frame, others) in moments {
        player.play_to(model, list, fight, frame - 1);
        // The branches begin before anything is pressed on this frame.
        advance(model, fight, *frame);
        let mut damages = Vec::new();
        for other in others {
            let mut other_player = player.clone();
            let is_begun = match other {
                Other::Follow(rule) => other_player.turn_to(model, list, fight, *rule),
                Other::HoldBack(rule, frames) => {
                    other_player.hold_back(*rule, frame + frames);
                    true
                }
            };
            damages.push(is_begun.then(|| damages_after(model, tries, fight.clone(), other_player, *frame)));
        }
        told.push(Moment { cues: seen(model, cues, fight), damages });
    }
    told
}

/// Plays a branch on; its damage up to each horizon.
fn damages_after(model: &Model, tries: &Tries, mut fight: Fight, mut player: Player, moment: Frame) -> Vec<f64> {
    let mut damages = Vec::new();
    for horizon in &tries.horizons {
        player.play_to(model, &tries.list, &mut fight, moment + horizon);
        damages.push(fight.statistics.damage());
    }
    damages
}

/// Which of the cues hold.
fn seen(model: &Model, cues: &RuleList, fight: &Fight) -> Vec<bool> {
    let mut eyes = Noticing::new(cues, 0);
    eyes.look(model, cues, fight);
    cues.rules.iter().map(|rule| eyes.holds(rule, false)).collect()
}
