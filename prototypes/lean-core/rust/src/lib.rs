// The kernel as a library, and the four calls Node makes of it as WASM (run.ts `wasm`): a buffer for the exported file,
// `load` (reads and checks every landing; how many), and `play` (all the fights `passes` times; the damage they sum to).
pub mod core;
pub mod fights;

use std::cell::RefCell;

thread_local! {
    static LOADED: RefCell<Option<(core::Core, Vec<fights::Fight>)>> = const { RefCell::new(None) };
}

#[no_mangle]
pub extern "C" fn buffer(n: usize) -> *mut u8 {
    Box::leak(vec![0u8; n].into_boxed_slice()).as_mut_ptr()
}

/// # Safety
/// `at` is `buffer(n)`'s answer, filled with the exported file's n bytes.
#[no_mangle]
pub unsafe extern "C" fn load(at: *const u8, n: usize) -> usize {
    let text = std::str::from_utf8(std::slice::from_raw_parts(at, n)).expect("text");
    let (mut core, list) = fights::read(text);
    let landings = fights::check(&mut core, &list);
    LOADED.with_borrow_mut(|x| *x = Some((core, list)));
    landings
}

#[no_mangle]
pub extern "C" fn play(passes: usize) -> f64 {
    LOADED.with_borrow_mut(|x| {
        let (core, list) = x.as_mut().expect("load first");
        let mut total = 0.0;
        for _ in 0..passes {
            for f in list.iter() {
                fights::play(core, f);
                total += core.s.total;
            }
        }
        total
    })
}
