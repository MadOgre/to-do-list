// The Staging Allowlist check's Lambda entry point: Lambda calls index.handler. The AWS SDK comes with Lambda's Node.js
// runtime, so the zip holds only this folder's two files.

import { GetParameterCommand, SSMClient } from "@aws-sdk/client-ssm";

import { createAllowlistCheck } from "./allowlist.mjs";

const ssm = new SSMClient();

const parameterName = process.env.ALLOWLIST_PARAMETER;
if (parameterName === undefined || parameterName === "") {
  throw new Error("The function has no ALLOWLIST_PARAMETER variable");
}

export const handler = createAllowlistCheck({
  readAllowlist: async () => {
    const { Parameter } = await ssm.send(new GetParameterCommand({ Name: parameterName }));
    return Parameter?.Value ?? "";
  },
});
