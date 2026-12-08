// The fake Cognito settings that the e2e run gives the React front end in place of Staging's. No request reaches this
// domain: `.invalid` never exists on the internet, and a test answers each request with `page.route`.
export const FAKE_COGNITO_DOMAIN = "https://auth.e2e.invalid";
export const FAKE_COGNITO_CLIENT_ID = "e2e-client";
