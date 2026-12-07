# The Staging Allowlist is checked by a Cognito trigger, not by Google's Testing mode

ADR 0013 assumed that Google's Testing mode keeps every account off the test list out of Staging. Google's own docs say otherwise: "If the app only requests basic identity scopes (`openid`, `email`, `profile`), any user can access without being on the allowlist." The app asks for exactly those three scopes, so any Google account could sign in to Staging. Strangers did.

A Lambda function on Staging's user pool, on the pre token generation trigger, now refuses every Google account whose email address isn't on the Staging Allowlist. Cognito runs the trigger before it gives a User tokens, on the first sign-in and on each later one, and an error from the trigger makes the sign-in fail. The allowlist is a `StringList` parameter, `/tdl-staging/sign-in-allowlist`, that the developer fills in by hand, so the addresses never reach git. The function reads the parameter on each sign-in, so a change applies with no deploy. Production has no trigger. This changes ADR 0013: the rest of it stands.

## Considered Options

- **Check the allowlist in the API** (rejected). A stranger could still sign in, and would see only errors.
- **Bring back the Staging Password of ADR 0004** (rejected). ADR 0013's reasons still hold: two ways to keep strangers out, and a shared password on top of a Google account.
- **Ask Google for a sensitive scope, so that Testing mode applies** (rejected). The app would ask for data it doesn't need, and Testing mode's 7-day limit on refresh tokens would end each tester's session every week.
- **The pre sign-up trigger** (rejected). Cognito runs it only on a User's first sign-in, so a User created before the check would still get in.
- **Terraform reads the parameter, and passes it to the function** (rejected). Each change would need a deploy, and the deploy roles would need a right to the parameter.

## Consequences

- To share Staging, the developer adds the person's email address to the parameter. The Staging Google project stays in Testing mode, but its test list no longer decides who can sign in.
- With no parameter, or an empty one, nobody can sign in to Staging.
- A refused sign-in shows "Could not sign you in. Try again." on the Sign-in Page, and the function's log names the User.
- AWS doesn't document whether the trigger also runs when a Google User's tokens renew. So a person removed from the list may stay signed in until the refresh token expires (30 days). To end the session at once, the developer deletes the person's User.
