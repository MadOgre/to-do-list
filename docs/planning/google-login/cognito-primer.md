# Primer: Google sign-in with Cognito, one operation at a time

This primer follows one person from a click on "Continue with Google" to the moment when `GET /api/todos` returns that person's Todos. It uses this project's addresses and code.

**Three kinds of traffic.** Each step says which kind it is:

- **[Browser navigation]**: the browser loads a new URL in the address bar. The page that was open stops running. The server can answer with HTTP `302` and a `Location` header, and the browser then goes to that URL by itself.
- **[Front-end request]**: JavaScript in the React front end sends an HTTP request (`fetch` or axios) and reads the response. The page stays open.
- **[Server to server]**: one server calls another server directly. The browser takes no part, and never sees the data.

**Three labels on facts:**

- **Requirement**: the protocol or the service demands it. The project can't change it.
- **Decision**: the project chooses it. The grilling rounds settle it. The primer shows one likely choice.
- **Illustration**: a made-up value or a simplified model, to make a step concrete. Real values look different.

URLs, parameter names and JSON keys are the documented ones, unless a step says "illustration".

---

## Before the first click: the records that already exist

Three records are set up once, before anyone signs in. Think of them as rows in other people's databases.

**1. Google's row for Cognito.** You create it by hand in the Google Cloud console. Google calls it an "OAuth client" of the type "Web application".

| Column | Example value | What it is |
| --- | --- | --- |
| Google client ID | `123-abc.apps.googleusercontent.com` (illustration) | A public random string. It names Cognito to Google. |
| Google client secret | `GOCSPX-…` (illustration) | A random string that only Google and Cognito know. It works as Cognito's password at Google. |
| Allowed redirect URI | `https://<cognito-domain>/oauth2/idpresponse` | The only address that Google sends a signed-in person back to. |

**2. Cognito's user pool.** Terraform creates it in AWS. A **user pool** is Cognito's user table for one Environment, plus the web endpoints that sign people in and issue tokens. It has:

- a **domain**: the host name of its web endpoints, such as `<prefix>.auth.us-east-1.amazoncognito.com` (free) or `auth.todos.msemko.com` (needs a certificate). Which one is a **Decision**.
- a **Google identity provider**: a record that holds the Google client ID and secret from table 1. An **identity provider** is an outside service that proves who a person is.
- a pair of signing keys: a private key that only Cognito has, and the matching public key, published at `https://cognito-idp.us-east-1.amazonaws.com/<user pool ID>/.well-known/jwks.json`.

**3. Cognito's row for the React front end.** Cognito calls this record an **app client**. Terraform creates it inside the user pool.

| Column | Example value | What it is |
| --- | --- | --- |
| Client ID | `4k2j9q7r1s5t8u0v3w6x` (illustration) | A public random string. It names the React front end to Cognito. The React front end has it in its build config. |
| Client secret | none | **Requirement:** the React front end can't keep a secret, because anyone can read browser code. So its app client has no secret. |
| Allowed callback URLs | `https://todos.msemko.com/auth/callback` | The only addresses that Cognito sends a signed-in person back to. The path `/auth/callback` is a **Decision**. |
| Allowed identity providers | `Google` | |

The same pattern repeats twice: Google has a row for Cognito, and Cognito has a row for the React front end. Each row has a client ID and an allowed return address.

---

## Part 1: The sign-in

### Step 1. The person clicks "Continue with Google"

The React front end runs the click handler on the Login Page. A library does the work. `oidc-client-ts` is a likely choice (**Decision**). The handler makes three values:

| Value | What it physically is | Why |
| --- | --- | --- |
| `state` | A random string, about 32 characters | Names this one sign-in attempt. In step 9, the React front end checks that the person comes back from the attempt that it started. |
| code verifier | A random string, 43 to 128 characters | A secret that proves, in step 10, that the same browser finishes the sign-in. |
| code challenge | The SHA-256 hash of the code verifier, in Base64URL | The public half of that proof. Cognito keeps it until step 10. |

The handler stores `state` and the code verifier in `sessionStorage`.

**Why `sessionStorage`:** in step 2, the browser leaves the React front end, and all JavaScript memory is lost. `sessionStorage` survives the trip, and it belongs to this one tab.

**Nothing has left the browser yet.**

### Step 2. The browser goes to Cognito

**[Browser navigation]** The handler sets `window.location.href` to:

```text
https://<cognito-domain>/oauth2/authorize
  ?response_type=code
  &client_id=4k2j9q7r1s5t8u0v3w6x
  &redirect_uri=https://todos.msemko.com/auth/callback
  &scope=openid+email+profile
  &state=Xy7…
  &code_challenge=E9Mel…
  &code_challenge_method=S256
  &identity_provider=Google
```

| Parameter | Meaning |
| --- | --- |
| `response_type=code` | "Give me an authorization code, not tokens." Step 9 explains the code. |
| `client_id` | The React front end's row in Cognito (record 3). |
| `redirect_uri` | Where to send the person back. Must equal an allowed callback URL, letter by letter. |
| `scope` | What the React front end asks for: `openid` = the person's ID, `email`, `profile` = the name. |
| `state`, `code_challenge` | From step 1. |
| `code_challenge_method=S256` | "The challenge is a SHA-256 hash." |
| `identity_provider=Google` | "Skip your own sign-in page, and go straight to Google." |

The React front end stops running. The code verifier stays in `sessionStorage`. It isn't in this URL.

**Cognito does:**

1. Finds the app client by `client_id`.
2. Checks that `redirect_uri` is on its allowed list. If not, Cognito shows an error page and stops.
3. Stores the attempt: the client ID, the redirect URI, `state` and the code challenge. Think of it as a row in a "pending sign-ins" table (**Illustration**).

### Step 3. Cognito sends the browser to Google

**[Browser navigation]** Cognito answers with `302` and this `Location` (the exact parameters are an **Illustration**):

```text
https://accounts.google.com/o/oauth2/v2/auth
  ?response_type=code
  &client_id=123-abc.apps.googleusercontent.com
  &redirect_uri=https://<cognito-domain>/oauth2/idpresponse
  &scope=openid+email+profile
  &state=<Cognito's own state>
```

Now Cognito plays the part that the React front end played in step 2. Cognito is the client here, and Google is the server. Cognito makes its own `state`, to tie Google's answer to the pending sign-in from step 2.

### Step 4. The person signs in at Google

Google shows its own page. The person picks an account. If Google asks, the person types the password or passes a 2-step check. The first time, Google can also ask: "Share your name and email with <app name>?"

**The password goes only to Google.** Cognito and the React front end never see it.

Google then makes a **Google authorization code**: a random, one-time string, valid for a few minutes. Google stores it with the person and the Google client ID. Think of a row: `code → (Google user, Google client ID)` (**Illustration**).

### Step 5. Google sends the browser back to Cognito

**[Browser navigation]** Google answers with `302` to the allowed redirect URI from record 1:

```text
https://<cognito-domain>/oauth2/idpresponse
  ?code=4/0AY0e-g7…
  &state=<Cognito's own state>
```

Cognito checks `state`, and finds its pending sign-in from step 2.

**Why a code, and not the person's data?** This URL passes through the browser: the address bar, the history, maybe extensions and logs. A one-time code that is useless without the client secret is safe there. Step 6 shows why the code is useless alone.

### Step 6. Cognito trades Google's code for Google's tokens

**[Server to server]** Cognito sends:

```http
POST https://oauth2.googleapis.com/token
Content-Type: application/x-www-form-urlencoded

grant_type=authorization_code
&code=4/0AY0e-g7…
&client_id=123-abc.apps.googleusercontent.com
&client_secret=GOCSPX-…
&redirect_uri=https://<cognito-domain>/oauth2/idpresponse
```

Google checks three things:

1. The code exists, isn't used and isn't expired.
2. The code's client ID equals `client_id`.
3. The `client_secret` matches that client ID's row.

Like a foreign key: the code points to a client ID, and the secret must match that client's row. A thief who copied the code from the URL in step 5 doesn't have Cognito's secret.

Google answers `200`:

```json
{
  "access_token": "ya29.a0Af…",
  "id_token": "eyJhbGciOiJSUzI1NiIs…",
  "expires_in": 3599,
  "token_type": "Bearer"
}
```

- **Google ID token**: a JWT that Google signed. Its payload holds Google's ID for the person (`sub`, a string of digits), the email and the name.
- **Google access token**: a string that lets Cognito read the person's profile from Google's API.

**These Google tokens stay inside Cognito.** The React front end never receives them.

### Step 7. Cognito finds or creates the user

Cognito checks the signature of Google's ID token, and reads the person's Google `sub`, email and name. Cognito can also call Google's `userinfo` endpoint with the Google access token, to read more profile fields.

Then Cognito looks in the user pool for a user linked to that Google `sub`:

- **Not found** (the first sign-in): Cognito creates a user. The user name looks like `google_109876543210123456789`. Cognito gives the user **its own `sub`**: a random UUID such as `7c1e9a52-3b4d-4e8f-9a1b-2c3d4e5f6a7b`.
- **Found**: Cognito updates the user's email and name from Google.

Think of the user pool as a table with Cognito's `sub` as the primary key, and the Google `sub` as a unique column.

**Requirement:** Cognito's `sub` never changes for this user in this user pool. **Decision:** this project uses Cognito's `sub` as the Todo's `owner_id` (Part 2).

### Step 8. Cognito makes its own authorization code

Cognito makes a **Cognito authorization code**: a new random, one-time string, valid for a few minutes. It has nothing to do with Google's code from step 4.

Cognito links the code to the user and to the pending sign-in from step 2, which holds the code challenge.

Cognito also sets a session cookie on its own domain. If the same browser comes back to `/oauth2/authorize` soon, Cognito can skip Google. The sign-out part uses this cookie.

### Step 9. Cognito sends the browser back to the React front end

**[Browser navigation]** Cognito answers with `302`:

```text
https://todos.msemko.com/auth/callback
  ?code=a1b2c3d4-…
  &state=Xy7…
```

`state` is the React front end's own value from step 1, sent back unchanged.

The path `/auth/callback` doesn't exist as a file. CloudFront sends it to `index.html`, like every path without a dot (`infra/modules/app/cloudfront-site-gate.js`). So the React front end loads from the start. Its router shows the **callback page**: a page that only finishes the sign-in, and that the person sees for a moment.

The callback page:

1. Reads `code` and `state` from the URL.
2. Reads the stored `state` and code verifier from `sessionStorage`.
3. Compares the two `state` values. If they differ, it stops with an error. A different `state` means a sign-in that this tab didn't start.

### Step 10. The React front end trades Cognito's code for tokens

**[Front-end request]** The callback page sends:

```http
POST https://<cognito-domain>/oauth2/token
Content-Type: application/x-www-form-urlencoded

grant_type=authorization_code
&client_id=4k2j9q7r1s5t8u0v3w6x
&code=a1b2c3d4-…
&redirect_uri=https://todos.msemko.com/auth/callback
&code_verifier=dBjftJeZ4CVP…
```

There is no client secret, because the React front end has none. The code verifier takes the secret's place:

1. Cognito finds the code and its pending sign-in.
2. Cognito checks that the code isn't used or expired, and that `client_id` and `redirect_uri` equal those from step 2.
3. Cognito computes SHA-256 of `code_verifier`, and compares the result with the code challenge from step 2.

A thief who copied the code from the URL in step 9 doesn't have the verifier. It never left `sessionStorage`. This check is named **PKCE** (Proof Key for Code Exchange).

Cognito answers `200`:

```json
{
  "id_token": "eyJraWQiOiJ…",
  "access_token": "eyJraWQiOiJ…",
  "refresh_token": "eyJjdHkiOiJ…",
  "expires_in": 3600,
  "token_type": "Bearer"
}
```

| Token | What it physically is | Who uses it | Lifetime (default, a setting) |
| --- | --- | --- | --- |
| ID token | A JWT that Cognito signed. Payload: Cognito's `sub`, email, name. | The React front end, to show who is signed in | 1 hour |
| Access token | A JWT that Cognito signed. Payload: Cognito's `sub`, `client_id`, `scope`. | The API, to decide whose Todos to return | 1 hour |
| Refresh token | An encrypted string. Only Cognito can read it. | Cognito, in Part 3 | 30 days |

**These are Cognito's tokens, not Google's.** The React front end and the API never deal with Google's tokens.

### Step 11. The React front end stores the tokens

The library stores the three tokens in browser storage, and deletes `state` and the code verifier. Where it stores them is a **Decision** (Part 6, item 7). Then the React front end sends the person to the to-do screen.

The person is signed in.

```mermaid
sequenceDiagram
    participant R as React front end
    participant C as Cognito
    participant G as Google
    R-->>C: 2. /oauth2/authorize + state + code challenge
    C-->>G: 3. Google's sign-in page + Cognito's state
    Note over G: 4. The person signs in
    G-->>C: 5. /oauth2/idpresponse + Google code
    C->>G: 6. Google code + Google client secret
    G->>C: 6. Google ID token + access token
    Note over C: 7. Find or create the user, Cognito sub
    C-->>R: 9. /auth/callback + Cognito code + state
    R->>C: 10. Cognito code + code verifier
    C->>R: 10. Cognito ID, access and refresh tokens
```

Dashed arrows are browser navigations. Solid arrows are direct requests.

---

## Part 2: One API request with the token

### Step 12. What is inside the access token

A JWT is three Base64URL parts, joined with dots: `header.payload.signature`.

Header:

```json
{ "kid": "abcd1234…", "alg": "RS256" }
```

`kid` names which of Cognito's public keys checks the signature.

Payload of a Cognito access token (values are an **Illustration**):

```json
{
  "sub": "7c1e9a52-3b4d-4e8f-9a1b-2c3d4e5f6a7b",
  "iss": "https://cognito-idp.us-east-1.amazonaws.com/us-east-1_AbCdEf123",
  "client_id": "4k2j9q7r1s5t8u0v3w6x",
  "token_use": "access",
  "scope": "openid email profile",
  "exp": 1796097600,
  "iat": 1796094000,
  "username": "google_109876543210123456789"
}
```

Signature: bytes that Cognito computed from the header and the payload with its private key. Anyone can read the header and the payload. Nobody can change them without the private key, because the signature would no longer match.

### Step 13. The React front end calls the API

**[Front-end request]** The to-do screen loads the list:

```http
GET https://todos.msemko.com/api/todos
Authorization: Bearer eyJraWQiOiJ…
```

Today `apiClient` (`frontend/src/api/api-client.ts`) sends no `Authorization` header. The header is new.

### Step 14. CloudFront passes the request on

The request reaches CloudFront first. The CloudFront Function runs (`infra/modules/app/cloudfront-site-gate.js`):

- **Production:** the function lets every `/api/` request through.
- **Staging:** the function first checks the `Authorization` header for the Staging Password. A `Bearer` token isn't a Staging Password, so Staging answers `401` today. Part 6, item 1 covers this conflict.

CloudFront then sends the request to API Gateway, without caching it (`ordered_cache_behavior` in `infra/modules/app/site.tf`).

### Step 15. API Gateway checks the token

This step assumes the **JWT authorizer** of API Gateway: a token check that API Gateway runs before it calls Lambda. Whether the project uses it is a **Decision** (Part 6, item 5).

The JWT authorizer is configured with two values: the issuer (`https://cognito-idp.us-east-1.amazonaws.com/<user pool ID>`) and the audience (the client ID). For each request, it:

1. Reads the token from the `Authorization` header.
2. Gets Cognito's public keys from `<issuer>/.well-known/jwks.json`, and caches them. It doesn't call Cognito for each request.
3. Checks the signature with the key that `kid` names.
4. Checks `iss` = the issuer, `exp` in the future, and the audience. A Cognito access token has no `aud` claim, so API Gateway compares `client_id` with the audience.

If a check fails, API Gateway answers `401` with `{"message":"Unauthorized"}`. Lambda doesn't run, and the request writes no line to the function's log.

### Step 16. Lambda uses `sub` as the Owner

API Gateway calls Lambda with the event. The token's claims are in `event.requestContext.authorizer.jwt.claims`:

```json
{ "sub": "7c1e9a52-3b4d-4e8f-9a1b-2c3d4e5f6a7b", "client_id": "4k2j9q7r1s5t8u0v3w6x", "…": "…" }
```

Today `listTodos` (`api/src/resources/todos/route-handlers/list-todos.ts`) calls the repository with the fixed `DEMO_OWNER_ID`, which is `"demo-owner"` (`api/src/resources/todos/todos-repository.ts`). With logins, the route handler passes the claim's `sub`.

The todos table already has `owner_id` as its partition key (`infra/modules/app/dynamodb.tf`). DynamoDB queries the partition `owner_id = "7c1e9a52-…"`, and returns only that person's Todos. The table needs no change.

---

## Part 3: One hour later, the access token expires

### Step 17. The React front end gets new tokens

The library knows the expiry time from `expires_in`. Before the access token expires, or after an API call answers `401`, the library sends:

**[Front-end request]**

```http
POST https://<cognito-domain>/oauth2/token
Content-Type: application/x-www-form-urlencoded

grant_type=refresh_token
&client_id=4k2j9q7r1s5t8u0v3w6x
&refresh_token=eyJjdHkiOiJ…
```

Cognito decrypts the refresh token, checks that it is valid and not revoked, and answers with a new ID token and a new access token. By default, the refresh token stays the same.

The person sees nothing. No browser navigation happens, and Google takes no part.

**Why two kinds of token?** The access token goes to the API on every request, so it is exposed often, and a stolen one works only until it expires. The refresh token goes only to Cognito, and Cognito can revoke it. Short access tokens limit the damage of a leak, and the refresh token saves the person from a sign-in each hour.

### Step 18. After 30 days, the refresh token expires

The refresh in step 17 fails with `400` and `{"error":"invalid_grant"}`. The React front end deletes its tokens and shows the Login Page. The person clicks "Continue with Google" again. If the person is still signed in to Google, step 4 takes one click.

---

## Part 4: A page reload or a new tab

### Step 19. The React front end starts again

A reload ends all JavaScript memory. The React front end starts, and the library reads the stored tokens from browser storage:

- **Tokens found, access token valid:** the to-do screen loads at once.
- **Access token expired, refresh token valid:** the library runs step 17 first.
- **No tokens:** the router sends the person to the Login Page.

A new tab sees the tokens only if they are in `localStorage`. `sessionStorage` belongs to one tab. That is part of the storage **Decision**.

---

## Part 5: Signing out

### Step 20. The person clicks "Sign out"

Signing out has three levels. The **Decision** is which ones to do.

1. **Forget the tokens.** The React front end deletes them from browser storage, and shows the Login Page. Cognito's session cookie from step 8 stays. So the next "Continue with Google" can come back signed in, with no Google page at all.
2. **End Cognito's session.** **[Browser navigation]** The React front end goes to:

   ```text
   https://<cognito-domain>/logout
     ?client_id=4k2j9q7r1s5t8u0v3w6x
     &logout_uri=https://todos.msemko.com/login
   ```

   Cognito deletes its session cookie, and sends the browser to `logout_uri`. That address must be on the app client's list of allowed sign-out URLs.
3. **Revoke the refresh token.** **[Front-end request]** `POST https://<cognito-domain>/oauth2/revoke` with `token=<refresh token>&client_id=…`. A copied refresh token then stops working. The current access token still works until it expires, because API Gateway checks it without asking Cognito.

**Requirement:** none of these signs the person out of Google. The person stays signed in to Gmail and every other Google service.

---

## Part 6: What is specific to this project

Each item becomes a question in the grilling rounds.

1. **The Staging Password uses the same header.** **Requirement:** a request has one `Authorization` header. Staging's CloudFront Function expects `Basic <password>` there on every path, `/api/*` included. The API needs `Bearer <token>` there. ADR 0004 already says that this feature must change which paths the password covers.
2. **Each Environment has its own user pool.** **Requirement:** Cognito's `sub` belongs to one user pool. The same Google account gets one `sub` in Staging and another in Production, so the Todos stay separate. If a user pool is deleted, every `sub` is gone, and the Todos keep an `owner_id` that nobody can sign in as. Cognito has a deletion protection setting for a user pool.
3. **The callback URLs must match letter by letter.** **Requirement.** The app clients need `https://todos.msemko.com/auth/callback`, `https://todos-staging.msemko.com/auth/callback`, and `http://localhost:9000/auth/callback` for local development (`frontend/vite.config.ts` sets port 9000). Cognito allows `http://` only for `localhost`.
4. **The Google client secret.** **Requirement:** Cognito needs it (step 6). If Terraform sets it, Terraform also stores it in the state file in S3. ADR 0004 kept the Staging Password out of the state, for the same reason.
5. **Local development has no local Cognito.** **Requirement:** AWS has no local version of Cognito, as it has DynamoDB Local. Local sign-in must use a real user pool in AWS, or a fake sign-in. Locally, the Express dev server (`api/dev/server.ts`) plays API Gateway's part, and it has no JWT authorizer. If only API Gateway checks the token (step 15), the local API accepts any token. The other choice is that Lambda checks the token itself, with AWS's library `aws-jwt-verify`. Then the dev server and AWS run the same check.
6. **The e2e tests can't sign in through Google.** Google blocks most automated browsers on its sign-in page. Playwright (`e2e/`) needs another way to get a signed-in user.
7. **Where the tokens live.** `sessionStorage` is lost when the tab closes. `localStorage` survives tabs and restarts. Any script on the page can read both of them. So an XSS bug can steal the refresh token. The safest choice, an `HttpOnly` cookie, needs a server part that this project doesn't have.
8. **The CI deploy roles can't create Cognito resources yet.** Their policy (`local.deploy_policy` in `infra/account/main.tf`) lists the AWS services that they may touch, and Cognito (`cognito-idp`) isn't in it. You apply that configuration from your laptop (ADR 0011).
9. **The Demo Owner's Todos.** The Staging and Production tables hold Todos with `owner_id = "demo-owner"`. No token has that `sub`, so after this feature nobody sees them.
10. **Google's test mode and brand verification.** **Requirement:** until you publish the Google consent screen, only the Google accounts on its test list (100 at most) can sign in. Google's docs call a privacy policy link "required for all external production apps", but no page says that publishing is blocked without one. **Brand verification** needs the link for sure, plus a home page on a domain that you prove you own. Without brand verification, Google's screen shows only a domain, not the name "TODO" or a logo. With only `openid email profile`, Google shows no "unverified app" warning and sets no user cap. That last point is Claude's reading of Google's definition of sensitive scopes. The design's "Privacy Policy" link points to `#` today.
11. **Cost.** As of late 2026, Cognito is free up to 10,000 monthly active users who sign in through Google. A monthly active user is a person who signs in or refreshes a token in that month. Check the Cognito pricing page before a decision depends on this number.
12. **No identity pool.** Many tutorials also create a Cognito "identity pool". An identity pool trades a token for AWS credentials, so that a browser can call S3 or DynamoDB directly. This project's browser calls only its own API, so it doesn't need one.
