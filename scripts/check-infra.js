// The Terraform checks of pnpm verify. They run only when the branch changes files in infra/, compared with the commit
// where the branch left master: terraform fmt on all of infra/, then terraform init and terraform validate in each folder
// that has a changed .tf file. Uncommitted and untracked files count as changes too. The init uses -backend=false, so it
// needs no AWS login and reads or writes no state: it only downloads the providers that validate needs.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import process from "node:process";

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();

const findBase = () => {
  try {
    return git("merge-base", "master", "HEAD");
  } catch {
    process.stderr.write("Can't find where this branch left master. Create a local master first: git branch master origin/master\n");
    process.exit(1);
  }
};

const base = findBase();
const changedFiles = [
  ...git("diff", "--name-only", base, "--", "infra").split("\n"),
  ...git("ls-files", "--others", "--exclude-standard", "--", "infra").split("\n"),
].filter((file) => file !== "");

if (changedFiles.length === 0) {
  process.stdout.write("No changes in infra/: the Terraform checks are skipped.\n");
  process.exit(0);
}

const terraform = (...args) => {
  try {
    execFileSync("terraform", args, { stdio: "inherit" });
  } catch {
    process.stderr.write(`terraform ${args.join(" ")} failed.\n`);
    process.exit(1);
  }
};

terraform("fmt", "-check", "-recursive", "infra");

const changedFolders = new Set(changedFiles.filter((file) => file.endsWith(".tf")).map((file) => path.posix.dirname(file)));
for (const folder of changedFolders) {
  // A folder whose files were all deleted has nothing left to validate.
  if (existsSync(folder)) {
    terraform(`-chdir=${folder}`, "init", "-backend=false", "-input=false");
    terraform(`-chdir=${folder}`, "validate");
  }
}

process.stdout.write("The Terraform checks passed.\n");
