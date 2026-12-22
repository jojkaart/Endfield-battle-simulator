// The Rust kernel's command (../README.md): `lean-core <fights.txt> [passes]`, a file run.ts `export` writes. Plays every
// press schedule, compares every landing with the TypeScript core's to the bit, then times `passes` over them and a restore.
use lean_core::{core::State, fights};

extern "C" {
    fn clock() -> i64;
}
/// Process CPU seconds.
fn cpu() -> f64 {
    // SAFETY: C's clock() takes nothing and only reads the process's times.
    unsafe { clock() as f64 / 1e6 }
}

fn main() {
    let mut args = std::env::args().skip(1);
    let text = std::fs::read_to_string(args.next().expect("the file run.ts export writes")).expect("reads");
    let passes: usize = args.next().map_or(200, |x| x.parse().expect("a number of passes"));
    let (mut core, list) = fights::read(&text);
    let landings = fights::check(&mut core, &list);
    println!("rust: {} fights, {landings} landings, every one the TypeScript core's to the bit", list.len());
    let mut times = Vec::new();
    let mut total = 0.0;
    for _ in 0..5 {
        let t = cpu();
        for _ in 0..passes {
            for f in &list {
                fights::play(&mut core, f);
                total += core.s.total;
            }
        }
        times.push((cpu() - t) * 1e6 / (landings * passes) as f64);
    }
    times.sort_by(f64::total_cmp);
    println!("rust-presses: {:.3} µs CPU a landing ({:.3}–{:.3}, five times {} landings), {:.2} ms a fight (sum {total:e})", times[2], times[0], times[4], landings * passes, times[2] * landings as f64 / list.len() as f64 / 1000.0);
    let kept = Box::new(core.s);
    let n = 200_000;
    let t = cpu();
    for _ in 0..n {
        core.restore(std::hint::black_box(&kept));
    }
    println!("rust: the state {:.1} KB, a restore {:.2} µs", std::mem::size_of::<State>() as f64 / 1024.0, (cpu() - t) * 1e6 / n as f64);
}
