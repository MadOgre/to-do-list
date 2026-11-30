// Checks that pnpm dev starts: it starts both dev servers, waits until the frontend and the API answer, and then stops
// every process that it started. It prints the servers' output only when the check fails.
//
// pnpm verify doesn't run this check, because CI will run pnpm verify and has no use for a dev server. Run it only while
// your own pnpm dev is stopped: the ports are fixed, and every Vite server shares frontend/node_modules/.vite/deps.
import { spawn, spawnSync } from "node:child_process";
import http from "node:http";
import process from "node:process";
import { setTimeout as sleep } from "node:timers/promises";

const startTimeoutMs = 90_000;
const stopTimeoutMs = 15_000;

const fail = (message) => {
  process.stderr.write(`${message}\n`);
  process.exit(1);
};

// The ports are fixed in code: the frontend's in frontend/vite.config.ts, the API's in api/dev/server.ts.
const ports = [9000, 3000];
// pnpm dev also starts DynamoDB Local, on the port that api/package.json's dev:db script sets. The check waits for it to
// stop too, so that no server is left running.
const allPorts = [...ports, 8000];

const requestTimeoutMs = 1000;

// True when a server listens on the port: it answers HTTP, whatever the status code, or it accepts the connection and
// stays silent past the timeout. False when nothing listens.
const answers = (port) =>
  new Promise((resolve) => {
    const request = http.get({ host: "localhost", port, path: "/", timeout: requestTimeoutMs }, (response) => {
      response.resume();
      resolve(true);
    });
    request.on("timeout", () => {
      resolve(true);
      request.destroy();
    });
    request.on("error", () => resolve(false));
  });

const answeringPorts = async (portsToCheck) => {
  const results = await Promise.all(portsToCheck.map(answers));
  return portsToCheck.filter((port, index) => results[index]);
};

const busyPorts = await answeringPorts(allPorts);
if (busyPorts.length > 0) {
  fail(`Port ${busyPorts.join(", ")} already answers. Stop your own pnpm dev first.`);
}

// Vite changes its config when it detects an agent, and the shared deps would be rebuilt each time an agent's server
// and the developer's server alternate. Without these variables, Vite runs as the developer's own pnpm dev does.
const env = { ...process.env };
delete env.CLAUDECODE;
delete env.AI_AGENT;

const isWindows = process.platform === "win32";

// On Linux and macOS, detached puts pnpm dev and its children in their own process group, so one signal stops them
// all. On Windows, pnpm is a .cmd file, which only a shell can start.
const devServer = spawn("pnpm", ["dev"], { env, shell: isWindows, detached: !isWindows });

let output = "";
devServer.stdout.on("data", (chunk) => {
  output += chunk;
});
devServer.stderr.on("data", (chunk) => {
  output += chunk;
});

let exited = false;
devServer.on("exit", () => {
  exited = true;
});

// Stops pnpm dev and every process under it, by process ID.
const stopDevServer = () => {
  if (isWindows) {
    spawnSync("taskkill", ["/pid", String(devServer.pid), "/T", "/F"]);
    return;
  }
  try {
    process.kill(-devServer.pid, "SIGTERM");
  } catch {
    // The process group is already gone.
  }
};

// Ctrl+C doesn't reach a detached process group, so pass it on.
process.on("SIGINT", () => {
  stopDevServer();
  process.exit(130);
});

const startDeadline = Date.now() + startTimeoutMs;
let started = false;
while (!started && !exited && Date.now() < startDeadline) {
  await sleep(1000);
  const answering = await answeringPorts(ports);
  started = answering.length === ports.length;
}

stopDevServer();

const stopDeadline = Date.now() + stopTimeoutMs;
let stillAnswering = await answeringPorts(allPorts);
while (stillAnswering.length > 0 && Date.now() < stopDeadline) {
  await sleep(500);
  stillAnswering = await answeringPorts(allPorts);
}

if (!started) {
  let reason = `pnpm dev didn't answer on ports ${ports.join(" and ")} within ${startTimeoutMs / 1000} seconds.`;
  if (exited) {
    reason = "pnpm dev stopped before both servers answered.";
  }
  fail(`${reason} Its output:\n\n${output}`);
}

if (stillAnswering.length > 0) {
  fail(`pnpm dev started, but port ${stillAnswering.join(", ")} still answers after the stop. Stop that process by hand.`);
}

process.stdout.write(`pnpm dev started: ports ${ports.join(" and ")} answered, and every server stopped again.\n`);
