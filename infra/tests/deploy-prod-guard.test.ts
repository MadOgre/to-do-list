import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const guardPath = path.resolve(import.meta.dirname, "../../bin/guard-deploy-prod.sh");

let sandbox: string;
let origin: string;
let work: string;

const git = (cwd: string, ...args: string[]): string => execFileSync("git", args, {
  cwd,
  encoding: "utf8",
  stdio: ["ignore", "pipe", "pipe"],
  env: {
    ...process.env,
    GIT_AUTHOR_NAME: "Test",
    GIT_AUTHOR_EMAIL: "test@example.com",
    GIT_COMMITTER_NAME: "Test",
    GIT_COMMITTER_EMAIL: "test@example.com",
  },
}).trim();

const commitFile = (file: string, content: string): string => {
  mkdirSync(path.dirname(path.join(work, file)), { recursive: true });
  writeFileSync(path.join(work, file), content);
  git(work, "add", file);
  git(work, "commit", "-m", `Change ${file}`);
  return git(work, "rev-parse", "--short", "HEAD");
};

const runGuard = (): { status: number | null; output: string } => {
  const result = spawnSync("bash", [guardPath], { cwd: work, encoding: "utf8" });
  return { status: result.status, output: result.stdout + result.stderr };
};

beforeEach(() => {
  sandbox = mkdtempSync(path.join(tmpdir(), "deploy-prod-guard-"));
  origin = path.join(sandbox, "origin.git");
  work = path.join(sandbox, "work");
  git(sandbox, "init", "--bare", "--initial-branch=master", origin);
  git(sandbox, "clone", origin, work);
  git(work, "checkout", "-b", "master");
  commitFile("api/src/index.ts", "export const a = 1;\n");
  git(work, "push", "origin", "master");
});

afterEach(() => {
  rmSync(sandbox, { recursive: true, force: true });
});

describe("the guard on pnpm deploy:prod", () => {
  it("passes on a clean master that matches origin/master", () => {
    const { status } = runGuard();

    expect(status).toBe(0);
  });

  it("refuses when a tracked file has uncommitted changes", () => {
    writeFileSync(path.join(work, "api/src/index.ts"), "export const a = 2;\n");

    const { status, output } = runGuard();

    expect(status).toBe(1);
    expect(output).toContain("deploy:prod refused: the working folder has uncommitted changes.");
  });

  it("refuses when a file is untracked", () => {
    writeFileSync(path.join(work, "api/src/new-route.ts"), "export const b = 1;\n");

    const { status, output } = runGuard();

    expect(status).toBe(1);
    expect(output).toContain("deploy:prod refused: the working folder has uncommitted changes.");
  });

  it("passes when the only extra files are ignored by git", () => {
    commitFile(".gitignore", ".env\nnode_modules\ndist\n");
    git(work, "push", "origin", "master");
    writeFileSync(path.join(work, ".env"), "SECRET=1\n");
    mkdirSync(path.join(work, "node_modules"));
    writeFileSync(path.join(work, "node_modules/x.js"), "x\n");
    mkdirSync(path.join(work, "dist"));
    writeFileSync(path.join(work, "dist/y.js"), "y\n");

    const { status } = runGuard();

    expect(status).toBe(0);
  });

  it("refuses a commit that isn't on origin/master yet", () => {
    const unpushed = commitFile("api/src/other.ts", "export const c = 1;\n");

    const { status, output } = runGuard();

    expect(status).toBe(1);
    expect(output).toContain(`deploy:prod refused: ${unpushed} isn't part of origin/master. Push it through a PR first.`);
  });

  it("passes on a Production Tag that is an older commit of origin/master", () => {
    git(work, "tag", "prod-2026-12-01-1");
    commitFile("api/src/newer.ts", "export const d = 1;\n");
    git(work, "push", "origin", "master");
    git(work, "checkout", "--quiet", "prod-2026-12-01-1");

    const { status } = runGuard();

    expect(status).toBe(0);
  });

  it("refuses when origin/master can't be fetched", () => {
    git(work, "remote", "set-url", "origin", path.join(sandbox, "missing.git"));

    const { status, output } = runGuard();

    expect(status).toBe(1);
    expect(output).toContain("deploy:prod refused: can't fetch origin/master.");
  });
});

describe("the scripts in package.json", () => {
  const { scripts } = JSON.parse(readFileSync(path.resolve(import.meta.dirname, "../../package.json"), "utf8")) as {
    scripts: Record<string, string>;
  };

  it("runs the guard before the build in deploy:prod", () => {
    expect(scripts["deploy:prod"]).toMatch(/^bin\/guard-deploy-prod\.sh && pnpm build /);
  });

  it("has no guard in deploy:staging", () => {
    expect(scripts["deploy:staging"]).not.toContain("guard");
  });
});
