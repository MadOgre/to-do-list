// The forwarder's Lambda entry point: Lambda calls index.handler. The AWS SDK comes with Lambda's Node.js runtime, so
// the zip holds only this folder's two files.

import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { SendEmailCommand, SESv2Client } from "@aws-sdk/client-sesv2";

import { createForwarder, FORWARDER_ADDRESS } from "./forwarder.mjs";

const s3 = new S3Client();
const ses = new SESv2Client();

/** @param {string} name */
const requiredEnv = (name) => {
  const value = process.env[name];
  if (value === undefined || value === "") {
    throw new Error(`The function has no ${name} variable`);
  }
  return value;
};

const mailBucket = requiredEnv("MAIL_BUCKET");

export const handler = createForwarder({
  forwardTo: requiredEnv("FORWARD_TO_EMAIL"),

  // The receipt rule's S3 action stores each message under its SES message ID, with no prefix.
  readStoredMessage: async (messageId) => {
    const storedObject = await s3.send(new GetObjectCommand({ Bucket: mailBucket, Key: messageId }));
    if (storedObject.Body === undefined) {
      throw new Error(`The bucket returned no content for message ${messageId}`);
    }
    return Buffer.from(await storedObject.Body.transformToByteArray());
  },

  sendRawMessage: async ({ to, rawMessage }) => {
    await ses.send(new SendEmailCommand({
      FromEmailAddress: FORWARDER_ADDRESS,
      Destination: { ToAddresses: [to] },
      Content: { Raw: { Data: rawMessage } },
    }));
  },
});
