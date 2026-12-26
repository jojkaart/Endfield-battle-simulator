//! The lean core: a compiled fight played by the game's rules (docs/design/lean-core.md). Each file uses only those
//! above it, but for triggers and landings (a hit's, a status's damage), which set each other off.

mod ids;
mod kinds;
mod time;
mod zones;

mod listeners;
mod model;

mod events;

mod acting;
mod schedule;

mod buffs;
mod limits;
mod random;

mod attacks;
mod resources;
mod stagger;
mod statistics;
mod statuses;
mod stops;
mod windows;

mod fight;

mod conditions;
mod damage;
mod holds;

mod giving;

mod afflict;
mod casts;

mod status_damage;

mod landing;
mod triggers;

mod gates;
mod teammates;

mod play;

mod watched;

mod rules;

mod noticing;

mod looks;

mod player;

mod tries;

mod border;
