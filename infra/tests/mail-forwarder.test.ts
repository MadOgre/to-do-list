import { describe, expect, it } from "vitest";

import { createForwarder, type SesReceiptEvent } from "../account/mail-forwarder/forwarder.mjs";

const forwardTo = "owner@example.net";

// SES's event for the Lambda action of a receipt rule, with only the fields that the forwarder reads.
const receiptEvent = (verdicts: { spam: string; virus: string }): SesReceiptEvent => ({
  Records: [
    {
      eventSource: "aws:ses",
      ses: {
        mail: { messageId: "o3vrnil0e2ic28trm7dfhrc2v0clambda4nbp0g1", destination: ["admin@todos.msemko.com"] },
        receipt: {
          recipients: ["admin@todos.msemko.com"],
          spamVerdict: { status: verdicts.spam },
          virusVerdict: { status: verdicts.virus },
        },
      },
    },
  ],
});

const passingEvent = receiptEvent({ spam: "PASS", virus: "PASS" });

// The S3 bucket and SES, the forwarder's two outside services: the bucket holds one stored message, by its message
// ID, and every message sent through SES is kept for the test to read.
const fakeMail = (storedMessage: string) => {
  const bucket = new Map([["o3vrnil0e2ic28trm7dfhrc2v0clambda4nbp0g1", Buffer.from(storedMessage, "latin1")]]);
  const sent: { to: string; rawMessage: string }[] = [];
  const forwarder = createForwarder({
    forwardTo,
    readStoredMessage: (messageId) => {
      const message = bucket.get(messageId);
      if (message === undefined) {
        throw new Error(`The bucket holds no message ${messageId}`);
      }
      return Promise.resolve(message);
    },
    sendRawMessage: ({ to, rawMessage }) => {
      sent.push({ to, rawMessage: rawMessage.toString("latin1") });
      return Promise.resolve();
    },
  });
  const storedMessages = () => [...bucket.values()].map((message) => message.toString("latin1"));
  return { forwarder, sent, storedMessages };
};

describe("The email forwarder for admin@todos.msemko.com", () => {
  // SES refuses a message whose From isn't a verified identity, and the sender's own DKIM signature and Return-Path
  // no longer match the rewritten message, so the forwarder drops them.
  it("forwards a message from \"<sender's name> via TODO\", with the original sender as Reply-To", async () => {
    const { forwarder, sent } = fakeMail(
      "Return-Path: <ana@example.com>\r\n"
      + "DKIM-Signature: v=1; a=rsa-sha256; d=example.com; s=mail;\r\n"
      + "\th=From:To:Subject; b=c2lnbmF0dXJl\r\n"
      + "From: Ana Lima <ana@example.com>\r\n"
      + "To: admin@todos.msemko.com\r\n"
      + "Subject: Hello\r\n"
      + "\r\n"
      + "Hi there.\r\n",
    );

    await forwarder(passingEvent);

    expect(sent).toEqual([
      {
        to: "owner@example.net",
        rawMessage:
          "From: \"Ana Lima via TODO\" <admin@todos.msemko.com>\r\n"
          + "Reply-To: ana@example.com\r\n"
          + "To: admin@todos.msemko.com\r\n"
          + "Subject: Hello\r\n"
          + "\r\n"
          + "Hi there.\r\n",
      },
    ]);
  });

  it("forwards a message from a quoted display name with the name inside the new quotes", async () => {
    const { forwarder, sent } = fakeMail(
      "From: \"Lima, Ana \\\"Al\\\"\" <ana@example.com>\r\n"
      + "Subject: Hello\r\n"
      + "\r\n"
      + "Hi there.\r\n",
    );

    await forwarder(passingEvent);

    expect(sent.map(({ rawMessage }) => rawMessage)).toEqual([
      "From: \"Lima, Ana \\\"Al\\\" via TODO\" <admin@todos.msemko.com>\r\n"
      + "Reply-To: ana@example.com\r\n"
      + "Subject: Hello\r\n"
      + "\r\n"
      + "Hi there.\r\n",
    ]);
  });

  it("puts the sender's address in the name's place when the sender has no display name", async () => {
    const { forwarder, sent } = fakeMail(
      "From: ana@example.com\r\n"
      + "To: admin@todos.msemko.com\r\n"
      + "Subject: Hello\r\n"
      + "\r\n"
      + "Hi there.\r\n",
    );

    await forwarder(passingEvent);

    expect(sent.map(({ rawMessage }) => rawMessage)).toEqual([
      "From: \"ana@example.com via TODO\" <admin@todos.msemko.com>\r\n"
      + "Reply-To: ana@example.com\r\n"
      + "To: admin@todos.msemko.com\r\n"
      + "Subject: Hello\r\n"
      + "\r\n"
      + "Hi there.\r\n",
    ]);
  });

  // The lifecycle rule deletes a stopped message after 30 days, not the forwarder.
  it.each([
    { spam: "FAIL", virus: "PASS" },
    { spam: "PASS", virus: "FAIL" },
  ])("doesn't forward a message with spam verdict $spam and virus verdict $virus, and keeps it in the bucket", async (verdicts) => {
    const { forwarder, sent, storedMessages } = fakeMail(
      "From: Ana Lima <ana@example.com>\r\n"
      + "Subject: Hello\r\n"
      + "\r\n"
      + "Hi there.\r\n",
    );

    await forwarder(receiptEvent(verdicts));

    expect(sent).toEqual([]);
    expect(storedMessages()).toEqual([
      "From: Ana Lima <ana@example.com>\r\n"
      + "Subject: Hello\r\n"
      + "\r\n"
      + "Hi there.\r\n",
    ]);
  });

  it.each([
    { spam: "GRAY", virus: "PASS" },
    { spam: "PASS", virus: "GRAY" },
    { spam: "PROCESSING_FAILED", virus: "PASS" },
    { spam: "PASS", virus: "PROCESSING_FAILED" },
  ])("forwards a message with spam verdict $spam and virus verdict $virus", async (verdicts) => {
    const { forwarder, sent } = fakeMail(
      "From: Ana Lima <ana@example.com>\r\n"
      + "Subject: Hello\r\n"
      + "\r\n"
      + "Hi there.\r\n",
    );

    await forwarder(receiptEvent(verdicts));

    expect(sent).toEqual([
      {
        to: "owner@example.net",
        rawMessage:
          "From: \"Ana Lima via TODO\" <admin@todos.msemko.com>\r\n"
          + "Reply-To: ana@example.com\r\n"
          + "Subject: Hello\r\n"
          + "\r\n"
          + "Hi there.\r\n",
      },
    ]);
  });

  // "Ol\u00c3\u00a1" is the two UTF-8 bytes of "Ol\u00e1" read as latin1, the way the fake bucket and SES see bytes.
  it("keeps the subject and the body as they are", async () => {
    const { forwarder, sent } = fakeMail(
      "From: Ana Lima <ana@example.com>\r\n"
      + "Subject: =?UTF-8?B?T2zDoQ==?=\r\n"
      + " and a folded line\r\n"
      + "MIME-Version: 1.0\r\n"
      + "Content-Type: multipart/alternative; boundary=\"b1\"\r\n"
      + "\r\n"
      + "--b1\r\n"
      + "Content-Type: text/plain; charset=UTF-8\r\n"
      + "Content-Transfer-Encoding: 8bit\r\n"
      + "\r\n"
      + "Ol\u00c3\u00a1, From: nobody\r\n"
      + "\r\n"
      + "--b1--\r\n",
    );

    await forwarder(passingEvent);

    expect(sent.map(({ rawMessage }) => rawMessage)).toEqual([
      "From: \"Ana Lima via TODO\" <admin@todos.msemko.com>\r\n"
      + "Reply-To: ana@example.com\r\n"
      + "Subject: =?UTF-8?B?T2zDoQ==?=\r\n"
      + " and a folded line\r\n"
      + "MIME-Version: 1.0\r\n"
      + "Content-Type: multipart/alternative; boundary=\"b1\"\r\n"
      + "\r\n"
      + "--b1\r\n"
      + "Content-Type: text/plain; charset=UTF-8\r\n"
      + "Content-Transfer-Encoding: 8bit\r\n"
      + "\r\n"
      + "Ol\u00c3\u00a1, From: nobody\r\n"
      + "\r\n"
      + "--b1--\r\n",
    ]);
  });
});
