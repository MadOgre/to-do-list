# The Cognito `sub` is each Todo's Owner

Each Todo's `owner_id` is the `sub` claim of the User's Cognito access token: a random UUID that Cognito creates for each User in a user pool. So each Environment's user pool holds the key to every Todo in that Environment. The developer's own Staging `sub` is also the owner ID locally, and the Seed writes the Demo Todos under `SEED_OWNER_ID`.

## Consequences

- Deleting or replacing a user pool gives every User a new `sub`, and their Todos lose their Owner. Production's user pool has deletion protection on. Some user pool settings can't change after creation, such as the sign-in attributes. A change to one of them forces Terraform to replace the pool, so it needs a migration plan first.
- The Todos from before this feature stay under `"demo-owner"`, which no User's `sub` matches.
- To find a person's Todos, look up their `sub` by email in the user pool, then query the todos table by `owner_id`.
