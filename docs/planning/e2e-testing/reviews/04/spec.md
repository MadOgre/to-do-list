# Spec review: ticket 04 (seeing the list)

Scope: `e2e/tests/see-the-list.spec.ts` (new) and `docs/structure.md`. The diff follows the seam (seam 1, Givens through the `createTodo` fixture, Thens on the page). It doesn't change `frontend/src/` (invariant 5). The phone test uses `test.use`, as the ticket asks. The structure doc names the new file. No scope creep, and no tautological tests: every expected value is a literal.

## Findings

### S1 | partial | new | - | e2e/tests/see-the-list.spec.ts:56

Criterion: "**Each filter**: ... All shows both."

Check: `await expect(page.getByRole("checkbox")).toHaveCount(2);`

The test counts two rows, but it doesn't check the titles "Buy milk" and "Walk the dog" under All. The Active and Completed steps check their titles (lines 41, 49). The All step checks only part of the Then.

### S2 | partial | new | - | e2e/tests/see-the-list.spec.ts:114-115

Criterion: "**Phone width**: ... then the footer shows no filters. The card under the list shows them."

Checks: `footer.getByRole("button", { name: "Completed", exact: true })).toHaveCount(0)` and `page.getByRole("button", { name: "Completed", exact: true })).toBeVisible()`.

- "The footer shows no filters": the test checks only the Completed button. It doesn't check All and Active.
- "The card under the list shows them": the test checks one visible Completed button anywhere on the page. It doesn't scope the check to the card, and it doesn't check All and Active. The card's place under the list is not checked. In the current DOM, the only visible Completed button is the card's (`Home.tsx:101`), so the check passes for the right reason today. But the check doesn't prove the Then as written.

### Notes (no finding)

- Desktop width (lines 127-131): the test proves "no filter card" through a count of one visible Active button. The card uses `hiddenFrom="sm"`, so the card's buttons are hidden and `getByRole` skips them. The code comment explains this. The check is indirect but sound.
- The empty-list, empty-filter and count tests check the literal texts from the criteria.
