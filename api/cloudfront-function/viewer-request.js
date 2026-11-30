// The CloudFront Function on the viewer request, in the cloudfront-js-2.0 runtime. Terraform reads this file with
// templatefile(), so write a dollar sign or a percent sign twice when an opening brace follows it.

// Terraform's templatefile() fills the placeholder with "true" or "false". Until the password check exists, the
// function skips the password whatever the value.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const basicAuthEnabled = "${basic_auth_enabled}" === "true";

// The runtime looks for a function declaration named handler, so this one can't be an arrow function.
// eslint-disable-next-line func-style, @typescript-eslint/no-unused-vars
async function handler(event) {
  const { request } = event;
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
