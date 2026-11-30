// The Staging deploy workflow runs this file before it signs in to AWS. The workflow reads the step's "outcome" output.
import { appendFileSync } from "node:fs";

import { decideStagingDeploy } from "./deploy-decision.ts";

const readVariable = (name: string): string => {
  const value = process.env[name];
  if (value === undefined || value === "") {
    throw new Error(`The environment variable ${name} is missing`);
  }
  return value;
};

const decision = decideStagingDeploy({
  commit: readVariable("COMMIT"),
  newestMasterCommit: readVariable("NEWEST_MASTER_COMMIT"),
});

if (decision.outcome === "skip") {
  console.log(decision.summary);
  appendFileSync(readVariable("GITHUB_STEP_SUMMARY"), `${decision.summary}\n`);
}
appendFileSync(readVariable("GITHUB_OUTPUT"), `outcome=${decision.outcome}\n`);
