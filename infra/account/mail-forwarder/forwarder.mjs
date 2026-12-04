// The email forwarder's logic: SES has stored a message for admin@todos.msemko.com in the S3 bucket, and the forwarder
// sends it on to the developer's own address, from admin@todos.msemko.com. index.mjs connects it to S3 and SES.

/**
 * @typedef {object} SesReceiptRecord
 * @property {string} eventSource
 * @property {{ mail: { messageId: string, destination: string[] }, receipt: SesReceipt }} ses
 */

/**
 * @typedef {object} SesReceipt
 * @property {string[]} recipients
 * @property {{ status: string }} spamVerdict
 * @property {{ status: string }} virusVerdict
 */

/** @typedef {{ Records: SesReceiptRecord[] }} SesReceiptEvent */

/**
 * @typedef {object} ForwarderServices
 * @property {string} forwardTo The developer's own address, which SES verified.
 * @property {(messageId: string) => Promise<Buffer>} readStoredMessage
 * @property {(message: { to: string, rawMessage: Buffer }) => Promise<void>} sendRawMessage
 */

export const FORWARDER_ADDRESS = "admin@todos.msemko.com";

// The sender's own headers. SES sends only from a verified identity, and the sender's DKIM signature and Return-Path
// don't fit the rewritten message.
const SENDER_HEADERS = new Set(["from", "reply-to", "return-path", "sender", "dkim-signature"]);

/**
 * Splits the raw message into its header section and its body. The body stays as bytes, so the forwarder sends it on
 * unchanged.
 *
 * @param {Buffer} rawMessage
 */
const splitMessage = (rawMessage) => {
  const blankLine = rawMessage.indexOf("\r\n\r\n");
  if (blankLine === -1) {
    throw new Error("The stored message has no blank line after its headers");
  }
  // latin1 maps each byte to one character and back, so any 8-bit byte in a header survives the round trip.
  const headerSection = rawMessage.subarray(0, blankLine).toString("latin1");
  const body = rawMessage.subarray(blankLine);
  return { headerSection, body };
};

/**
 * Each header with its continuation lines, which start with a space or a tab.
 *
 * @param {string} headerSection
 */
const splitHeaders = (headerSection) => {
  /** @type {string[]} */
  const headers = [];
  for (const line of headerSection.split("\r\n")) {
    const isContinuation = line.startsWith(" ") || line.startsWith("\t");
    if (isContinuation && headers.length > 0) {
      headers[headers.length - 1] += `\r\n${line}`;
    } else {
      headers.push(line);
    }
  }
  return headers;
};

/** @param {string} header */
const headerName = (header) => header.slice(0, header.indexOf(":")).trim().toLowerCase();

/** @param {string} header */
const headerValue = (header) => header.slice(header.indexOf(":") + 1).replaceAll(/\r\n[ \t]/g, " ").trim();

/**
 * The display name and the address of a From value, such as `Ana Lima <ana@example.com>`. A quoted name, such as
 * `"Lima, Ana"`, loses its outer quotes and keeps its escapes, so it can go inside new quotes as it is.
 *
 * @param {string} from
 */
const parseSender = (from) => {
  const nameAndAddress = /^(.*)<([^>]+)>$/.exec(from);
  if (nameAndAddress === null) {
    return { name: "", address: from };
  }
  const [, rawName = "", address = ""] = nameAndAddress;
  const name = rawName.trim();
  const isQuoted = name.length >= 2 && name.startsWith("\"") && name.endsWith("\"");
  return { name: isQuoted ? name.slice(1, -1) : name, address: address.trim() };
};

/**
 * @param {Buffer} rawMessage
 */
const rewriteSender = (rawMessage) => {
  const { headerSection, body } = splitMessage(rawMessage);
  const headers = splitHeaders(headerSection);

  const fromHeader = headers.find((header) => headerName(header) === "from");
  if (fromHeader === undefined) {
    throw new Error("The stored message has no From header");
  }
  const sender = parseSender(headerValue(fromHeader));
  const senderName = sender.name === "" ? sender.address : sender.name;

  const keptHeaders = headers.filter((header) => !SENDER_HEADERS.has(headerName(header)));
  const newHeaders = [
    `From: "${senderName} via TODO" <${FORWARDER_ADDRESS}>`,
    `Reply-To: ${sender.address}`,
    ...keptHeaders,
  ];

  return Buffer.concat([Buffer.from(newHeaders.join("\r\n"), "latin1"), body]);
};

/**
 * The Lambda handler for the receipt rule's Lambda action, with S3 and SES passed in.
 *
 * @param {ForwarderServices} services
 * @returns {(event: SesReceiptEvent) => Promise<void>}
 */
export const createForwarder = ({ forwardTo, readStoredMessage, sendRawMessage }) => async (event) => {
  for (const record of event.Records) {
    const { messageId } = record.ses.mail;
    const { spamVerdict, virusVerdict } = record.ses.receipt;
    if (spamVerdict.status === "FAIL" || virusVerdict.status === "FAIL") {
      console.warn(`Not forwarded: message ${messageId} has spam verdict ${spamVerdict.status} and virus verdict ${virusVerdict.status}`);
      continue;
    }
    const storedMessage = await readStoredMessage(messageId);
    await sendRawMessage({ to: forwardTo, rawMessage: rewriteSender(storedMessage) });
  }
};
