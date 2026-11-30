// The CloudFront Function on the viewer request, in the cloudfront-js-2.0 runtime. Terraform reads this file with
// templatefile(), so write a dollar sign or a percent sign twice when an opening brace follows it.

import cf from "cloudfront";

// Terraform's templatefile() fills the placeholder with "true" or "false".
const basicAuthEnabled = "${basic_auth_enabled}" === "true";

const hexDigits = "0123456789abcdef";

// The runtime rejects syntax that its reference doesn't list, such as destructuring, a catch without a variable and an
// async arrow function. So the code reads properties one at a time, names every caught error and declares its async
// functions with the function keyword.
/* eslint prefer-destructuring: "off", @typescript-eslint/no-unused-vars: ["error", { "caughtErrors": "none" }] */

// atob() gives one character for each byte, and the browser sends the credentials as UTF-8 bytes. decodeURIComponent()
// reads percent-encoded bytes as UTF-8, and throws on bytes that aren't valid UTF-8. The code uses only what the
// runtime's reference lists, so it uses codePointAt() and a lookup in place of charCodeAt() and toString(16).
const decodeUtf8 = (bytes) =>
  decodeURIComponent(
    bytes
      .split("")
      .map((byte) => {
        const code = byte.codePointAt(0);
        return "%" + hexDigits.charAt(Math.floor(code / 16)) + hexDigits.charAt(code % 16);
      })
      .join(""),
  );

// eslint-disable-next-line func-style
async function hasStagingPassword(request) {
  const authorization = request.headers.authorization;
  if (authorization === undefined) {
    return false;
  }
  const authorizationParts = authorization.value.split(" ");
  const scheme = authorizationParts[0];
  const encodedCredentials = authorizationParts[1];
  if (scheme.toLowerCase() !== "basic" || encodedCredentials === undefined) {
    return false;
  }
  let credentials;
  try {
    credentials = decodeUtf8(atob(encodedCredentials));
  } catch (error) {
    return false;
  }
  // A user name can't hold a colon (RFC 7617), and a password can, so the first colon ends the user name.
  const colonIndex = credentials.indexOf(":");
  if (colonIndex === -1) {
    return false;
  }
  const password = credentials.slice(colonIndex + 1);
  // get() rejects when the store has no password key. A missing, empty or unreadable password lets nobody in.
  try {
    const storedPassword = await cf.kvs().get("password");
    return storedPassword !== "" && password === storedPassword;
  } catch (error) {
    return false;
  }
}

// The runtime looks for a function declaration named handler, so this one can't be an arrow function.
// eslint-disable-next-line func-style, @typescript-eslint/no-unused-vars
async function handler(event) {
  const request = event.request;
  // The check comes before the /api/ branch, so the API needs the Staging Password too.
  if (basicAuthEnabled && !(await hasStagingPassword(request))) {
    return {
      statusCode: 401,
      statusDescription: "Unauthorized",
      headers: {
        "www-authenticate": { value: 'Basic realm="Staging"' },
        "content-type": { value: "text/plain; charset=utf-8" },
      },
      body: "Staging needs a password.",
    };
  }
  if (request.uri.startsWith("/api/")) {
    return request;
  }

  // A page path loads index.html, and the browser keeps its URL, so the app's router reads the original path. A last
  // segment with a dot looks like a file, and goes to the bucket as it is: a missing file gets 403 from the bucket.
  const lastSegment = request.uri.split("/").pop();
  if (!lastSegment.includes(".")) {
    request.uri = "/index.html";
  }
  return request;
}
