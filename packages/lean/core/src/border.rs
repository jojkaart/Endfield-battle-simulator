//! What Node calls (packages/lean/src/core.ts): it writes a text where `reserve` says, calls `load` or `play`, and reads
//! the answer's text from `address`, `length` bytes. Nothing crosses while a fight plays. When the core stops with an
//! error, the text is what was wrong. The core's only unsafe code is here.
#![allow(unsafe_code)]

use crate::fight::Fight;
use crate::ids::SkillId;
use crate::model::Model;
use crate::play::play_presses;
use crate::player::{Run, play_rules};
use crate::rules::RuleList;
use crate::statistics::Statistics;
use crate::time::Frame;
use serde::de::DeserializeOwned;
use serde::{Deserialize, Serialize};
use std::cell::RefCell;
use std::panic;

thread_local! {
    static TEXT: RefCell<Vec<u8>> = const { RefCell::new(Vec::new()) };
    static MODEL: RefCell<Option<Model>> = const { RefCell::new(None) };
}

/// Fights to play and what to tell of them besides their statistics.
#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
struct Order {
    /// One fight with each.
    seeds: Vec<u32>,
    by: Player,
    /// Every landing.
    landings: bool,
    /// The last fight's state at its end.
    end_state: bool,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
enum Player {
    /// These skills, each at its frame, whatever a press would wait for.
    Presses(Vec<(Frame, SkillId)>),
    Rules(RuleList),
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Report {
    statistics: Statistics,
    /// By seed, for a rule list.
    runs: Vec<Run>,
    end_state: Option<Fight>,
}

#[unsafe(no_mangle)]
extern "C" fn reserve(bytes: usize) -> *mut u8 {
    panic::set_hook(Box::new(|what| {
        let text = what.payload_as_str().unwrap_or("the core stopped");
        TEXT.set(text.as_bytes().to_vec());
    }));
    TEXT.with_borrow_mut(|text| {
        text.clear();
        text.resize(bytes, 0);
        text.as_mut_ptr()
    })
}

#[unsafe(no_mangle)]
extern "C" fn address() -> *const u8 {
    TEXT.with_borrow(|text| text.as_ptr())
}

#[unsafe(no_mangle)]
extern "C" fn length() -> usize {
    TEXT.with_borrow(|text| text.len())
}

/// Reads the text Node wrote; what doesn't fit the structs is refused by its place in it.
fn asked<T: DeserializeOwned>() -> T {
    let text = TEXT.take();
    let mut reader = serde_json::Deserializer::from_slice(&text);
    let read = serde_path_to_error::deserialize(&mut reader);
    read.unwrap_or_else(|error| panic!("the core and what it was given don't fit: {error}"))
}

/// Takes a compiled fight in place of the one before.
#[unsafe(no_mangle)]
extern "C" fn load() {
    MODEL.set(Some(asked()));
}

/// Plays fights of the loaded model; the answer is their report.
#[unsafe(no_mangle)]
extern "C" fn play() {
    let order: Order = asked();
    MODEL.with_borrow(|model| {
        let model = model.as_ref().expect("no compiled fight is loaded");
        let report = play_all(model, &order);
        TEXT.set(serde_json::to_vec(&report).expect("a report can't be written"));
    });
}

fn play_all(model: &Model, order: &Order) -> Report {
    let mut statistics = Statistics::new(model, order.landings);
    let mut end_state = None;
    let mut runs = Vec::new();
    for &seed in &order.seeds {
        statistics.start_a_fight();
        let mut fight = Fight::new(model, seed, statistics);
        match &order.by {
            Player::Presses(presses) => play_presses(model, &mut fight, presses),
            Player::Rules(list) => runs.push(play_rules(model, list, &mut fight, seed)),
        }
        statistics = std::mem::replace(&mut fight.statistics, Statistics::new(model, false));
        end_state = order.end_state.then_some(fight);
    }
    Report { statistics, runs, end_state }
}
