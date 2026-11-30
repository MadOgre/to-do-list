# Staging is the only cloud environment, and replaces dev

Superseded by ADR 0007.

The project had one cloud environment, dev (`infra/envs/dev/`, `pnpm deploy:dev`, the `tdl-dev-*` resources). Staging replaces dev: staging has the frontend, CloudFront and the Staging Password, and does everything that dev did. For one developer with no production yet, staging is also the place to try risky changes. Locally, `DATABASE=staging` replaces `DATABASE=dev`.

## Consequences

- `terraform destroy` removes dev's resources and Todos. Nothing copies the dev Todos to staging, and Seed Staging writes the Demo Todos instead.
- Production, when it comes, is a second folder in `infra/envs/` that uses the same `modules/app`. A dev environment is cheap to add back in the same way.
