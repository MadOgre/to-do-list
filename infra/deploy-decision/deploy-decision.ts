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
