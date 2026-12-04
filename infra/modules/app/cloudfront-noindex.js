// The CloudFront Function on the viewer response, in the cloudfront-js-2.0 runtime, only on Staging's distribution. It
// adds x-robots-tag: noindex to every response, so search engines stay out of Staging (ADR 0013). CloudFront runs it only
// when the origin's status is below 400, so error responses get no header. The Free plan forbids a custom response
// headers policy (ADR 0016), so a function adds the header.

// The runtime looks for a function declaration named handler, so this one can't be an arrow function.
// eslint-disable-next-line func-style, @typescript-eslint/no-unused-vars
function handler(event) {
  event.response.headers["x-robots-tag"] = { value: "noindex" };
  return event.response;
}
