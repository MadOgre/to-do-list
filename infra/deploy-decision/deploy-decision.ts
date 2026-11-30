// Decides, before AWS, what a deploy run deploys. The workflow gathers the facts, so this module reaches no network.

interface StagingDeployFacts {
  commit: string;
  newestMasterCommit: string;
}

interface DeployDecision {
  outcome: "deploy";
  commit: string;
}

interface SkipDecision {
  outcome: "skip";
  summary: string;
}

// The summary shows a commit the way GitHub's pages show one: its first seven characters.
const shortCommit = (commit: string): string => commit.slice(0, 7);

export const decideStagingDeploy = ({
  commit,
  newestMasterCommit,
}: StagingDeployFacts): DeployDecision | SkipDecision => {
  if (commit === newestMasterCommit) {
    return { outcome: "deploy", commit };
  }
  return {
    outcome: "skip",
    summary: `Skipped: master is now ${shortCommit(newestMasterCommit)}, and its own deploy covers ${shortCommit(commit)}.`,
  };
};

export const productionVersionUrl = "https://todos.msemko.com/version.json";

export interface StagingDeployRun {
  commit: string;
  // "skipped" is a run that deployed nothing, such as a re-run of a commit that master had moved past.
  result: "cancelled" | "failed" | "passed" | "running" | "skipped";
}

export interface ProductionTag {
  name: string;
  commit: string;
}

interface StagingsCommitFacts {
  // Newest first, as GitHub lists the runs of the Staging deploy workflow.
  stagingDeploys: StagingDeployRun[];
  productionTags: ProductionTag[];
  // The version that Production's /version.json shows, or null when the file can't be read.
  productionVersion: string | null;
  // The time of the run. The new Production Tag takes its UTC date.
  now: Date;
}

// A refusal fails the run before it reaches AWS.
interface Refusal {
  outcome: "refuse";
  message: string;
}

interface PromoteDeploy {
  outcome: "deploy";
  commit: string;
  // The commit's Production Tag, when it already has one.
  existingTag: string | null;
  // The Production Tag that this Promote creates, or null when the commit already has one.
  newTag: string | null;
  // Lines for the run's summary.
  notes: string[];
}

// "git describe --tags --always --dirty" shows a tag's name, a tag with a distance and a short commit
// ("prod-2026-12-01-1-4-gc3c3c3c"), or a bare short commit. A "-dirty" value is code that no commit holds.
const describedCommit = /^(?:.+-g)?([0-9a-f]{7,40})$/;

const productionRunsCommit = (productionVersion: string, productionTags: ProductionTag[], commit: string): boolean => {
  const shortCommitShown = describedCommit.exec(productionVersion)?.[1];
  if (shortCommitShown !== undefined) {
    return commit.startsWith(shortCommitShown);
  }
  return productionTags.some((tag) => tag.name === productionVersion && tag.commit === commit);
};

// A Production Tag is "prod-<UTC date>-<number>", and the number counts the Promotes of that day from 1.
// A stray tag such as "prod-test" doesn't match, so a Promote ignores it.
const productionTagName = /^prod-(\d{4}-\d{2}-\d{2})-(\d+)$/;

const nextProductionTag = (productionTags: ProductionTag[], now: Date): string => {
  const dayPrefix = `prod-${now.toISOString().slice(0, 10)}-`;
  const numbersOfTheDay = productionTags
    .filter((tag) => tag.name.startsWith(dayPrefix))
    .map((tag) => Number(tag.name.slice(dayPrefix.length)));
  return `${dayPrefix}${Math.max(0, ...numbersOfTheDay) + 1}`;
};

export const decideStagingsCommitPromote = ({
  stagingDeploys,
  productionTags,
  productionVersion,
  now,
}: StagingsCommitFacts): PromoteDeploy | Refusal => {
  const notes: string[] = [];
  let lastPassed: StagingDeployRun | undefined;
  // A cancelled or skipped run doesn't count: the loop looks at the runs before it.
  for (const run of stagingDeploys) {
    if (run.result === "running") {
      notes.push(`A newer Staging deploy, for ${shortCommit(run.commit)}, was still running.`);
    }
    if (run.result === "failed") {
      return {
        outcome: "refuse",
        message: `The newest Staging deploy, for ${shortCommit(run.commit)}, failed. Fix Staging first, or choose The tag below.`,
      };
    }
    if (run.result === "passed") {
      lastPassed = run;
      break;
    }
  }
  if (lastPassed === undefined) {
    return { outcome: "refuse", message: "No Staging deploy has passed yet." };
  }

  const { commit } = lastPassed;
  if (productionVersion === null) {
    notes.push(`Can't read ${productionVersionUrl}, so the check whether Production already runs ${shortCommit(commit)} was skipped.`);
  }
  if (productionVersion !== null && productionRunsCommit(productionVersion, productionTags, commit)) {
    return { outcome: "refuse", message: `Production already runs ${shortCommit(commit)} (${productionVersion}).` };
  }

  const existingTag = productionTags.find((tag) => tag.commit === commit);
  const newTag = existingTag === undefined ? nextProductionTag(productionTags, now) : null;
  return { outcome: "deploy", commit, existingTag: existingTag?.name ?? null, newTag, notes };
};

// The choices of the drop-down "What to deploy" on the Promote form.
export type PromoteChoice = "Staging's commit" | "One release back" | "The tag below";

interface PromoteFacts extends StagingsCommitFacts {
  choice: PromoteChoice;
  // The text field under the drop-down, which holds the Production Tag for "The tag below".
  tagText: string;
}

// A Rollback deploys the commit of an earlier Production Tag, so it creates no tag.
const decideTagBelowPromote = (tagText: string, productionTags: ProductionTag[]): PromoteDeploy | Refusal => {
  if (tagText === "") {
    return { outcome: "refuse", message: "Type a Production Tag in the text field." };
  }
  const tag = productionTags.find((productionTag) => productionTag.name === tagText);
  if (tag === undefined) {
    return { outcome: "refuse", message: `${tagText} isn't a Production Tag.` };
  }
  return { outcome: "deploy", commit: tag.commit, existingTag: tag.name, newTag: null, notes: [] };
};

// "prod-2026-12-03-10" holds the date "2026-12-03" and the number 10.
// decidePromote passes only tags that match productionTagName, so each tag has both parts.
const releaseOf = (tag: ProductionTag): { date: string; number: number } => {
  const [, date = "", number = ""] = productionTagName.exec(tag.name) ?? [];
  return { date, number: Number(number) };
};

// Oldest first: by the date, then by the number as a number, so prod-2026-12-03-10 comes after prod-2026-12-03-9.
// An ISO date sorts correctly as text.
const byRelease = (first: ProductionTag, second: ProductionTag): number => {
  const firstRelease = releaseOf(first);
  const secondRelease = releaseOf(second);
  if (firstRelease.date !== secondRelease.date) {
    return firstRelease.date.localeCompare(secondRelease.date);
  }
  return firstRelease.number - secondRelease.number;
};

// A Rollback to the Production Tag just before the one that Production runs, so it creates no tag.
const decideOneReleaseBackPromote = (
  productionVersion: string | null,
  productionTags: ProductionTag[],
): PromoteDeploy | Refusal => {
  if (productionVersion === null) {
    return { outcome: "refuse", message: `Can't read ${productionVersionUrl}.` };
  }
  const releases = productionTags.toSorted(byRelease);
  const runningIndex = releases.findIndex((tag) => tag.name === productionVersion);
  if (runningIndex === -1) {
    return {
      outcome: "refuse",
      message: `Production runs ${productionVersion}, which has no Production Tag. Choose The tag below.`,
    };
  }
  const releaseBefore = releases[runningIndex - 1];
  if (releaseBefore === undefined) {
    return { outcome: "refuse", message: `${productionVersion} is the oldest Production Tag.` };
  }
  return { outcome: "deploy", commit: releaseBefore.commit, existingTag: releaseBefore.name, newTag: null, notes: [] };
};

export const decidePromote = ({ choice, tagText, ...allFacts }: PromoteFacts): PromoteDeploy | Refusal => {
  const facts = {
    ...allFacts,
    productionTags: allFacts.productionTags.filter((tag) => productionTagName.test(tag.name)),
  };
  if (choice === "The tag below") {
    return decideTagBelowPromote(tagText, facts.productionTags);
  }
  if (tagText !== "") {
    return {
      outcome: "refuse",
      message: "The text field is only for The tag below. Empty the field, or choose The tag below.",
    };
  }
  if (choice === "One release back") {
    return decideOneReleaseBackPromote(facts.productionVersion, facts.productionTags);
  }
  return decideStagingsCommitPromote(facts);
};
