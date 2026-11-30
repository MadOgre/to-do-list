// The Promote workflow runs this file before it signs in to AWS. The workflow reads the step's "commit" and "new_tag"
// outputs, and a refusal fails the step.
import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";

import {
  decidePromote,
  type ProductionTag,
  productionVersionUrl,
  type PromoteChoice,
  type StagingDeployRun,
} from "./deploy-decision.ts";

// The name of the step in .github/workflows/deploy-staging.yml that runs pnpm deploy:staging.
const stagingDeployStepName = "Deploy to Staging";

interface WorkflowRun {
  head_sha: string;
  status: string;
  conclusion: string | null;
  jobs_url: string;
}

interface WorkflowJob {
  steps: { name: string; conclusion: string | null }[];
}

const readVariable = (name: string): string => {
  const value = process.env[name];
  if (value === undefined || value === "") {
    throw new Error(`The environment variable ${name} is missing`);
  }
  return value;
};

const fetchGitHub = async (url: string): Promise<unknown> => {
  const response = await fetch(url, {
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${readVariable("GITHUB_TOKEN")}`,
    },
  });
  if (!response.ok) {
    throw new Error(`GitHub answered ${response.status} to ${url}`);
  }
  return response.json();
};

// A Staging deploy that rule 21 skipped still passes, so only its deploy step shows that it deployed nothing.
const deployedNothing = async (run: WorkflowRun): Promise<boolean> => {
  const { jobs } = (await fetchGitHub(run.jobs_url)) as { jobs: WorkflowJob[] };
  const deployStep = jobs.flatMap((job) => job.steps).find((step) => step.name === stagingDeployStepName);
  if (deployStep === undefined) {
    throw new Error(`No step "${stagingDeployStepName}" in the Staging deploy run for ${run.head_sha}`);
  }
  return deployStep.conclusion === "skipped";
};

const resultOf = async (run: WorkflowRun): Promise<StagingDeployRun["result"]> => {
  if (run.status !== "completed") {
    return "running";
  }
  if (run.conclusion === "cancelled" || run.conclusion === "skipped") {
    return run.conclusion;
  }
  if (run.conclusion !== "success") {
    return "failed";
  }
  return (await deployedNothing(run)) ? "skipped" : "passed";
};

// Newest first. The list ends at the first run that passed and deployed, because older runs can't change the decision,
// and each passed run costs one more request.
const readStagingDeploys = async (): Promise<StagingDeployRun[]> => {
  const runsUrl = `${readVariable("GITHUB_API_URL")}/repos/${readVariable("GITHUB_REPOSITORY")}/actions/workflows/deploy-staging.yml/runs?branch=master&event=push&per_page=100`;
  const { workflow_runs: runs } = (await fetchGitHub(runsUrl)) as { workflow_runs: WorkflowRun[] };
  const stagingDeploys: StagingDeployRun[] = [];
  for (const run of runs) {
    const result = await resultOf(run);
    stagingDeploys.push({ commit: run.head_sha, result });
    if (result === "passed") {
      break;
    }
  }
  return stagingDeploys;
};

// The checkout has every tag. "%(*objectname)" is the commit of an annotated tag, and is empty for a lightweight tag.
const readProductionTags = (): ProductionTag[] => {
  const lines = execFileSync(
    "git",
    ["for-each-ref", "--format=%(refname:strip=2) %(objectname) %(*objectname)", "refs/tags/prod-*"],
    { encoding: "utf8" },
  );
  return lines
    .split("\n")
    .filter((line) => line !== "")
    .map((line) => {
      const [name, objectName, taggedCommit] = line.split(" ");
      if (name === undefined || objectName === undefined || taggedCommit === undefined) {
        throw new Error(`Unexpected line from git for-each-ref: ${line}`);
      }
      return { name, commit: taggedCommit === "" ? objectName : taggedCommit };
    });
};

const readProductionVersion = async (): Promise<string | null> => {
  try {
    const response = await fetch(productionVersionUrl, { signal: AbortSignal.timeout(10_000) });
    if (!response.ok) {
      return null;
    }
    const { version } = (await response.json()) as { version?: unknown };
    return typeof version === "string" ? version : null;
  } catch {
    return null;
  }
};

const readChoice = (): PromoteChoice => {
  const choice = readVariable("CHOICE");
  if (choice !== "Staging's commit" && choice !== "One release back" && choice !== "The tag below") {
    throw new Error(`Unknown choice "${choice}" in the environment variable CHOICE`);
  }
  return choice;
};

const writeSummary = (lines: string[]) => {
  appendFileSync(readVariable("GITHUB_STEP_SUMMARY"), `${lines.join("\n\n")}\n`);
};

const choice = readChoice();
const decision = decidePromote({
  choice,
  // GitHub passes an empty string for an empty text field.
  tagText: process.env.TAG_TEXT ?? "",
  // A Rollback doesn't use the Staging deploys, so a GitHub API error can't block it.
  stagingDeploys: choice === "Staging's commit" ? await readStagingDeploys() : [],
  productionTags: readProductionTags(),
  productionVersion: await readProductionVersion(),
  now: new Date(),
});

if (decision.outcome === "refuse") {
  console.error(`::error::${decision.message}`);
  writeSummary([decision.message]);
  process.exit(1);
}

console.log(`Promote deploys ${decision.commit}.`);
writeSummary([
  `Choice: ${choice}`,
  `Commit: ${decision.commit}`,
  `Production Tag: ${decision.existingTag ?? `${decision.newTag} (new, pushed after the deploy passes)`}`,
  ...decision.notes,
  "Production: https://todos.msemko.com",
]);
// An empty new_tag means the commit already has its Production Tag.
appendFileSync(readVariable("GITHUB_OUTPUT"), `commit=${decision.commit}\nnew_tag=${decision.newTag ?? ""}\n`);
