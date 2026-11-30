// Stops the e2e run, before the reset and before any test, while a server already answers on a port that pnpm dev uses.
// Playwright's own check (reuseExistingServer: false) stops the run only when /api/todos answers with a success. A pnpm dev
// that is still starting, or one whose API is down, answers 502 there. Playwright then starts a second pnpm dev, which
// WSL 1 lets listen on the same ports, and the tests could delete the developer's Todos.
// Usage, from the repo root: node e2e/check-ports-free.ts
import { once } from "node:events";
import { connect } from "node:net";

const PORTS = [
  { port: 9000, server: "the frontend" },
  { port: 3000, server: "the API" },
  { port: 8000, server: "DynamoDB Local" },
];

// pnpm dev listens on "localhost", which can be the IPv4 or the IPv6 loopback address, so the check tries both.
const LOOPBACK_ADDRESSES = ["127.0.0.1", "::1"];

const isAnswering = async (port: number, address: string) => {
  const socket = connect(port, address);
  try {
    await once(socket, "connect");
    return true;
  } catch {
    return false;
  } finally {
    socket.destroy();
  }
};

const isPortInUse = async (port: number) => {
  for (const address of LOOPBACK_ADDRESSES) {
    if (await isAnswering(port, address)) {
      return true;
    }
  }
  return false;
};

const usedPorts: string[] = [];
for (const { port, server } of PORTS) {
  if (await isPortInUse(port)) {
    usedPorts.push(`${port} (${server})`);
  }
}

if (usedPorts.length > 0) {
  console.error(`A server already answers on port ${usedPorts.join(", ")}.`);
  console.error("Stop pnpm dev, and any other server on these ports, then run pnpm test:e2e again.");
  console.error("The run stops before the reset, so the tests don't change the Todos of that server.");
  process.exit(1);
}
