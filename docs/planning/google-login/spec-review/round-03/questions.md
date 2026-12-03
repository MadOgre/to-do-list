# Spec review round 3 questions

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

❓ **Q1** - **What does a signed-in person see when a sign-in at `/auth/callback` is in progress?**: Example: the person is signed in in tab 1. In tab 2, they click "Continue with Google", and tab 2 comes back to `/auth/callback`. Both reviewers found this gap. The round 2 answer (Q3) covers a signed-in person with *no* sign-in in progress: that person goes to `/`. Rule 4's failures now apply only to a signed-out person. So a signed-in person whose callback succeeds or fails falls between the two rules. This is churn at the place of the Q3 fix: before Q3, rule 4 applied to everyone.

A. Rule 2 and rule 4 apply as usual. A success stores the new User and goes to `/`. A failure keeps the stored User and goes to `/`, with no error text, because the person is still signed in.
B. A success goes to `/`, as in A. A failure deletes the stored User, and goes to `/sign-in` with "Could not sign you in. Try again."
C. Every visit to `/auth/callback` by a signed-in person goes to `/` with no token request, as in the Q3 answer.

➡️ A. A failed second sign-in doesn't end a working session. A success replaces the User, which matters when the person picked another Google account.

**Answer:**
As recommended

---

❓ **Q2** - **Which names count as "no name" for the avatar?**: Rule 8 says that the avatar shows the first letter of the name, or of the email if the token has no name. Both reviewers asked about a name that is empty (`""`) or only spaces (`"  "`). With such a name, the avatar would be blank, and the tooltip would start with " · ". They also asked about a name whose first character isn't a letter, such as `"7even"` or `"🙂 Ana"`.

A. An empty name or a name of only spaces counts as no name, so the email's first letter shows. A first character that isn't a letter shows as it is: `7`, or `🙂`.
B. As in A, but the avatar uses the first letter in the name, in any alphabet, and skips digits, emoji and other characters. If the name has no letter, the email's first letter shows.

➡️ A. It is simple, and it never shows a blank avatar.

**Answer:**
As recommended

---

❓ **Q3** - **How long does "Sign out" wait for the revoke request?**: Rule 9 sends a `POST` to Cognito's `/oauth2/revoke`, deletes the stored User, and then goes to Cognito's `/logout`. "Sign out never stops on an error." Reviewer B asked about a revoke request that hangs without an answer. If the browser waits with no limit, "Sign out" hangs. If the browser doesn't wait, the navigation to `/logout` can cancel the revoke request.

A. "Sign out" waits for the revoke request for at most 5 seconds, then goes on as after a failed revoke.
B. "Sign out" waits with no limit.
C. "Sign out" doesn't wait, and goes on at once.

➡️ A. The revoke usually finishes, and a slow Cognito never traps the person on the to-do screen.

**Answer:**
As recommended

---
