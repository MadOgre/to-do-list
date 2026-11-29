// The e2e package's test:e2e script. Playwright's command line has no --video option, so this script turns --video into
// the variable E2E_VIDEO, which playwright.config.ts reads. It passes every other argument on to playwright test.
// Usage, from the repo root: pnpm test:e2e [--video] [playwright test arguments]
import { spawn } from "node:child_process";

const VIDEO_FLAG = "--video";

const args = process.argv.slice(2);
const wantsVideo = args.includes(VIDEO_FLAG);
const playwrightArgs = args.filter((arg) => arg !== VIDEO_FLAG);

const env = wantsVideo ? { ...process.env, E2E_VIDEO: "1" } : process.env;
const playwright = spawn("playwright", ["test", ...playwrightArgs], { env, stdio: "inherit" });

playwright.on("exit", (code, signal) => {
  // A run that a signal stopped has no exit code, so it counts as a failure.
  if (code !== null) {
    process.exitCode = code;
  } else if (signal) {
    process.exitCode = 1;
  }
});
