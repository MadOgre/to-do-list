# Round 1 questions: scope

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

Read `cognito-primer.md` in this folder first. The questions use its words.

❓ **Q1** - **Outcome**: Is this the one sentence that is true for the user when this feature ships?

"A person opens the to-do list website, signs in with their Google account on the new login page, and then sees and changes only their own Todos. The API refuses every todos request that has no valid sign-in."

➡️ Yes, that outcome.

**Answer:**
Yes

---

❓ **Q2** - **Smallest useful version**: Is this the least that delivers the outcome?

1. **A Cognito user pool for each Environment.** Terraform creates one user pool, one app client and one domain for Staging, and the same for Production. Google is the only identity provider. Nobody can sign up with an email and a password.
2. **The login page from your design.** The React front end gets a new Page, the Login Page, built from the "Google Login" canvas (desktop and phone, light and dark). Its "Continue with Google" button starts the Google sign-in through Cognito.
3. **Signed-out people see the Login Page.** A person who isn't signed in and opens the to-do screen goes to the Login Page. After the sign-in, the person comes back to the to-do screen.
4. **The API takes the Owner from the token.** Each of the five todos Routes (`api/routes.json`) needs a valid Cognito access token. The Route Handlers use the token's `sub` as the `owner_id`, in place of `DEMO_OWNER_ID` (`api/src/resources/todos/todos-repository.ts`). A request with no token or a bad token gets `401`.
5. **A way to sign out.** Your design shows only the Login Page, so the to-do screen has no sign-out control yet. The smallest version adds one small "Sign out" control to the to-do screen. A later round asks where it goes and how it looks.
6. **The sign-in stays across reloads.** A page reload or a new tab doesn't ask the person to sign in again, until the refresh token expires.
7. **Local development and the e2e tests keep working.** Later rounds decide how, because Cognito has no local version and Playwright can't click through Google (primer, Part 6, items 5 and 6).
8. **Your manual steps.** You create the Google Cloud project and its OAuth client by hand, once. Claude gives you a numbered checklist when the step comes.

➡️ Yes, all eight items.

**Answer:**
Yes, all eight items, and I just added a sign-out look to the design. 

---

❓ **Q3** - **Out of scope**: Should this feature leave out the items below? Someone could expect each one from "the whole login system".

1. Sign-up and sign-in with an email and a password.
2. Other identity providers, such as Apple, Microsoft or GitHub.
3. A profile page, or the person's Google photo in the header.
4. Deleting an account, and exporting a person's data.
5. Sharing a list, or a Todo, between Users.
6. Roles, such as an admin who sees every User's Todos.
7. Multi-factor authentication beyond what Google itself asks for.
8. "Sign out everywhere", which revokes the sessions on every device.
9. Real Terms and Privacy Policy pages. The design links to them with `href="#"`. A later round asks what the links do. Google needs a privacy policy page before it shows the name "TODO" on its sign-in screen (primer, Part 6, item 10).

➡️ Yes, leave all nine out.

**Answer:**
Okay, most of the nine, like eight out of nine, are okay to leave out. As far as terms and privacy policy pages, I think terms need to be just removed. The link for terms needs to be just removed. Privacy policy, I think we can include. I was just talking about it in chat, and I think that kind of generic policy is a good idea. We should design a separate page using the same basic design and paste the privacy policy into it, so we can just have our i's dotted there. 

---

❓ **Q4** - **Invariants**: Must this feature leave the behavior below unchanged? Add or remove items in your answer.

1. **The todos Routes keep their contract.** The five Routes keep their methods, paths, request bodies and success responses (`api/routes.json`, `common/src/todos.ts`). The only new response is `401` for a missing or bad token.
2. **The Version check stays.** A change that names an older Version still fails with `version_conflict` (`setTodoCompleted` in `api/src/resources/todos/todos-repository.ts`).
3. **The error pop-ups stay.** A failed change still shows its pop-up message from the one place, the `MutationCache` in `frontend/src/query-client.ts`, with the texts in `frontend/src/api/error-text.ts`.
4. **The to-do screen looks the same.** The Home Page keeps its layout, filters, footer and theme toggle (`frontend/src/pages/Home/Home.tsx`, `frontend/src/components/`). The sign-out control is the only addition.
5. **The theme choice stays.** The theme toggle keeps its behavior and its stored choice (`frontend/src/components/ThemeToggle/`). The Login Page uses the same theme.
6. **Staging stays closed to strangers.** Random visitors still can't use Staging. The way that Staging keeps them out may change (primer, Part 6, item 1, and ADR 0004).
7. **Production stays open to everyone,** with no Staging Password (`infra/envs/prod/main.tf`). Anyone with a Google account can sign in.
8. **Every request still logs one line with its Outcome** (`api/src/router/router.ts`, `docs/logging.md`). A refused sign-in gets its own Outcome.
9. **Throttling stays at rate 10 and burst 20, and log retention stays at 14 days** (`infra/modules/app/main.tf`).
10. **The e2e tests run only against DynamoDB Local** (`e2e/playwright.config.ts`, `DATABASE: "local"`).
11. **The monthly cost budget of 10 USD and its alerts stay** (`infra/account/`).
12. **The Production table keeps its data.** Its deletion protection and point-in-time recovery stay on (`infra/envs/prod/main.tf`).

➡️ Yes, keep all twelve.

**Answer:**
All except number 9. After the logins are in place, we can remove the throttling.  Log retention rules stay

---

❓ **Q5** - **Extra rounds**: Should these extra rounds run?

- **Scenarios round: run it.** The feature has many behaviors that a builder would otherwise decide alone, and that you would care about. Examples: an access token that expires while the to-do screen is open, a person who cancels on Google's page, a signed-in person who opens the Login Page, and a `401` in the middle of a change.
- **Prior art question: run it.** The project already has code of the same kind for most new parts. Examples: Pages (`frontend/src/pages/`), the page layout (`frontend/src/components/PageLayout/`), Route Handlers and their tests, and the Terraform module (`infra/modules/app/`). A user pool, a token check and a sign-in flow are the first of their kind.

➡️ Yes, run both.

**Answer:**
yes

---
