# Staging and Production are the cloud environments

The project has two cloud Environments, Staging and Production, and they replace ADR 0006 ("Staging is the only cloud environment"). Each Environment is a folder in `infra/envs/` with its own Terraform state, and both use the same `infra/modules/app`. Staging asks for the Staging Password. Production is open to everyone at `todos.msemko.com`. The code names Production `prod`: `infra/envs/prod/`, `tdl-prod-*`, `pnpm deploy:prod` and `DATABASE=prod`.

## Considered Options

- **Separate AWS accounts for Staging and Production** (deferred). They give stronger isolation, but one developer with no logins yet doesn't need it. A later hardening feature can add them.

## Consequences

- Production has no seed script. Nothing writes the Demo Todos, or any other prepared data, to the Production table.
- The Production table has deletion protection, so `terraform destroy` in `infra/envs/prod/` fails at the table until somebody turns the protection off (`docs/local-development.md`).
- `pnpm deploy:prod` has no guard and no extra question, so a later CI job can run the deploy. The CI feature adds the guard.
  - Note: the ci-cd feature (`docs/planning/ci-cd/`) adds the guard. `pnpm deploy:prod` refuses uncommitted changes, untracked files, a commit that isn't part of `origin/master`, and a failed fetch. The Promote workflow (ADR 0010) runs the same script.
