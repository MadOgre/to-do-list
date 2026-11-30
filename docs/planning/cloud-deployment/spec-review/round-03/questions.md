# Spec review round 3 questions

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

❓ **Q1** - **The AWS region for the staging table**: Should Seed Staging and the dev server with `DATABASE=staging` always use the region `us-east-1`?

Background: the staging table lives in `us-east-1`, because the staging configuration copies the region of `infra/envs/dev/main.tf`. Today the dev server makes its DynamoDB client from `dynamoDbClientConfig` (`api/src/database/dynamodb-client-config.ts`). For every value but `local`, that function returns no settings, so the AWS SDK takes the region from your AWS profile or environment. If your profile names another region, Seed Staging prints "The table tdl-staging-todos doesn't exist", and the dev server's todos routes fail. The deployed Lambda gets no `DATABASE`, and Lambda sets the region itself, so the Lambda doesn't change with any answer.

- A. Seed Staging sets `us-east-1` itself. The dev server keeps the SDK's region, as it does today with `dev`.
- B. Both set `us-east-1`: `dynamoDbClientConfig("staging")` returns `{ region: "us-east-1" }`, and Seed Staging uses the same function. The Lambda, which has no `DATABASE`, keeps the SDK's defaults.
- C. Neither sets a region. The docs tell you to use a profile with `us-east-1`.

➡️ B. Both commands then reach the staging table on any machine, and the region lives in one place in the code.

**Answer:**
B

---
