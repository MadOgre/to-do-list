// The CloudFront Function on the viewer request, in the cloudfront-js-2.0 runtime. It sends page paths to index.html.

// The runtime rejects syntax that its reference doesn't list, such as destructuring, so the code reads properties one at
// a time.
/* eslint prefer-destructuring: "off" */

// The runtime looks for a function declaration named handler, so this one can't be an arrow function.
// eslint-disable-next-line func-style, @typescript-eslint/no-unused-vars
function handler(event) {
  const request = event.request;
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
