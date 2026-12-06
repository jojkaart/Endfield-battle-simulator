// The default suite with per-test-file function coverage (round 50, scripts/test-coverage.ts): vitest.config.ts plus
// tests/helpers/coverage-setup.ts, which writes each file's ran functions to EFSIM_COVERAGE_DIR.
import { defineConfig, mergeConfig } from "vitest/config";
import base from "./vitest.config.ts";

export default mergeConfig(base, defineConfig({ test: { setupFiles: ["tests/helpers/coverage-setup.ts"] } }));
