import { describe, expect, it } from "vitest";

import { dynamoDbClientConfig } from "../../src/database/dynamodb-client-config.ts";

describe("dynamoDbClientConfig", () => {
  it("sends the client to DynamoDB Local, with fake credentials and region, for local", () => {
    expect(dynamoDbClientConfig("local")).toEqual({
      endpoint: "http://localhost:8000",
      region: "local",
      credentials: { accessKeyId: "local", secretAccessKey: "local" },
    });
  });

  it("sends the client to the real DynamoDB in us-east-1 for staging", () => {
    expect(dynamoDbClientConfig("staging")).toEqual({ region: "us-east-1" });
  });

  it("sends the client to the real DynamoDB in us-east-1 for prod", () => {
    expect(dynamoDbClientConfig("prod")).toEqual({ region: "us-east-1" });
  });

  it("leaves the client on the real DynamoDB in AWS when no database is set, as in the deployed Lambda", () => {
    expect(dynamoDbClientConfig(undefined)).toEqual({});
  });
});
