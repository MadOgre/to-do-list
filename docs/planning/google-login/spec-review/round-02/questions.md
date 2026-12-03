# Spec review round 2 questions

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

❓ **Q1** - **Does the Sign-in Page's message survive a reload of `/sign-in`?**: The Sign-in Page shows "Could not sign you in. Try again." after a failed sign-in (rule 4). It shows "Your session ended. Sign in again." after a failed renewal or a `401` (rules 7 and 13). Both reviewers asked what happens when the person then reloads `/sign-in`. The spec doesn't say. The address stays `/sign-in` in every case.

A. No. The message shows once. A reload of `/sign-in` shows the page with no message.
B. Yes. The message stays until the person clicks "Continue with Google". The address must then carry the message, for example `/sign-in?reason=session-ended`.

➡️ A. The address stays `/sign-in`, as the rules say, and an old message doesn't come back.

**Answer:**
as recommended

---

❓ **Q2** - **What happens when a renewal fails while the person reads `/privacy`?**: The renewal runs on every page, because the library renews before the access token expires (rule 6). Rule 7 says that a failed renewal sends the person to `/sign-in`. But `/privacy` needs no sign-in (rules 14 and 15).

A. The stored User is deleted, and the person stays on `/privacy`. The footer link changes to "Back to sign in". No message shows.
B. The person goes to `/sign-in` with "Your session ended. Sign in again.", as on `/`.

➡️ A. The page needs no sign-in, so the reader isn't interrupted.

**Answer:**
as recommended

---

❓ **Q3** - **What does a signed-in person see on `/auth/callback` with no sign-in in progress?**: Example: a signed-in person opens a bookmark to `/auth/callback`. Rule 4 now says that every visit that doesn't store a new User is a failure, which leads to `/sign-in` with "Could not sign you in. Try again." Rule 3 sends a signed-in person on `/sign-in` to `/`. The person would then see the error flash before the to-do screen.

A. A signed-in person on `/auth/callback` goes to `/`, as on `/sign-in` (rule 3). Rule 4's failures apply only to a signed-out person.
B. Rule 4 applies to everyone: the stored User is kept, and the person sees `/sign-in` with the error, then goes to `/`.

➡️ A. Nothing failed for this person, so no error should show.

**Answer:**
as recommended

---

❓ **Q4** - **Which SES verdicts stop the forwarding?**: The forwarder doesn't forward a message with "a failed verdict" (`decisions.md`, "Spam and viruses"). SES gives each of the spam and virus verdicts one of these values: `PASS`, `FAIL`, `GRAY`, `PROCESSING_FAILED`. `GRAY` means that SES isn't sure. `PROCESSING_FAILED` means that SES couldn't check the message.

A. Only `FAIL`, in the spam or the virus verdict. `GRAY` and `PROCESSING_FAILED` messages go on to Gmail, whose own filter checks them.
B. Every value except `PASS`.

➡️ A. A real message isn't lost when SES is unsure. Gmail's spam filter still checks it.

**Answer:**
As recommended

---
