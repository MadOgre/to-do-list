// The Staging Allowlist check: Cognito's pre token generation trigger, which runs before Cognito gives a User tokens,
// on the first Google sign-in and on each later one. An error from the trigger makes the sign-in fail. Google's Testing
// mode doesn't keep strangers out of an app that asks only for openid, email and profile (ADR 0013), so this check
// does. index.mjs connects it to Parameter Store.

/**
 * @typedef {object} PreTokenGenerationEvent
 * @property {string} triggerSource
 * @property {string} userName
 * @property {{ userAttributes: Record<string, string> }} request
 * @property {object} response
 */

/**
 * @typedef {object} AllowlistServices
 * @property {() => Promise<string>} readAllowlist The allowlist as the parameter stores it: comma-separated addresses.
 */

/** @param {string} storedValue */
const parseAllowlist = (storedValue) =>
  new Set(storedValue.split(",").map((address) => address.trim().toLowerCase()).filter((address) => address !== ""));

/**
 * Returns the trigger's handler. The allowlist is read on each sign-in, so a change to the parameter applies at once,
 * with no deploy.
 *
 * @param {AllowlistServices} services
 * @returns {(event: PreTokenGenerationEvent) => Promise<PreTokenGenerationEvent>}
 */
export const createAllowlistCheck = ({ readAllowlist }) => async (event) => {
  const allowlist = parseAllowlist(await readAllowlist());
  const email = (event.request.userAttributes.email ?? "").trim().toLowerCase();
  if (email === "" || !allowlist.has(email)) {
    // Cognito shows the message to nobody: the front end only learns that the sign-in failed. The log names the User.
    console.warn(`Refused: User ${event.userName} is not on the Staging Allowlist`);
    throw new Error("The Google account is not on the Staging Allowlist");
  }
  // Cognito expects the event back. An unchanged response leaves the tokens as they are.
  return event;
};
