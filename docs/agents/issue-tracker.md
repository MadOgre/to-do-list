# Issue tracker: Local Markdown in `docs/planning/`

Issues and specs for this repo live as markdown files in `docs/planning/`. That folder is committed with the repo; it is the project's planning record, not scratch space.

Some skills name `.scratch/<feature-slug>/` as the home of local issue files. In this repo that path is always `docs/planning/<feature-slug>/`.

## Conventions

- One feature per directory: `docs/planning/<feature-slug>/`
- The feature slug is the feature name the developer gives, lowercased, with every run of characters other than `a-z` and `0-9` turned into one hyphen and no hyphen at either end: "Mantine install" → `mantine-install`. When a folder for the same feature already exists under another spelling, ask the developer before creating a second one.
- Every feature folder holds an `INTENT.md`: see [The intent document](#the-intent-document)
- Grilling rounds are `docs/planning/<feature-slug>/questions-round-NN.md`, numbered with two digits from `01`. The rounds of earlier features keep their old names, `round_<N>_questions.md`
- The decisions of a grilling session are `docs/planning/<feature-slug>/decisions.md`
- The spec is `docs/planning/<feature-slug>/SPEC.md`. Earlier features keep their old name, `spec.md`
- Implementation tickets are one file per ticket at `docs/planning/<feature-slug>/tickets/<NN>-<slug>.md`, numbered from `01`, never a single combined tickets file. Earlier features keep their old folder, `issues/`
- Triage state is recorded as a `Status:` line near the top of each issue file (see `triage-labels.md` for the role strings)
- Comments and conversation history append to the bottom of the file under a `## Comments` heading

## The intent document

`INTENT.md` states what the feature is for. Everything else in the folder (grilling rounds, spec, tickets) is derived from it.

- **Read it first** whenever you work on a feature, before its other planning files.
- **Who writes it** depends on how the feature starts:
  - If the developer starts the feature with `/forge:kickoff`, the developer writes `INTENT.md` in their own words. When it's missing, create it with the template below, ask the developer to fill it in, and stop. Continue the feature's work only once they have.
  - If a grilling session starts from a description that the developer gives in the chat, Claude writes `INTENT.md`. The developer's description goes word for word under `## Brain dump`. Claude fills in the other sections from the description, and writes only what the developer said or what follows logically from it. A section that the description gives nothing for stays empty. A line under the title says that only the Brain dump is the developer's own text. If something about the intent is truly ambiguous, Claude asks one or two questions first.
  - If the feature is Claude's proposal (for example, from an architecture review), Claude drafts `INTENT.md` from the proposal. A line under the title says that Claude wrote the whole file, and that the feature is Claude's proposal. The developer corrects the draft before the grilling starts.
- Once `INTENT.md` exists, its wording stays as written. Record later decisions in the rounds, the spec or ticket comments.

Template, the same one that `/forge:kickoff` writes:

```markdown
# Intent: <Feature name>

## Goal (required)

## Acceptance criteria (optional)

## Constraints (optional)

## Relevant files (optional)

## Technical notes (optional)

## Brain dump (optional, encouraged)
```

## When a skill says "publish to the issue tracker"

Create a new file under `docs/planning/<feature-slug>/`. If the folder is new, the intent document comes first.

## When a skill says "fetch the relevant ticket"

Read the file at the referenced path, and the feature's `INTENT.md`. The user will normally pass the path or the issue number directly.

## Wayfinding operations

Used by `/wayfinder`. The **map** is a file with one **child** file per ticket.

- **Map**: `docs/planning/<effort>/map.md` (the Notes / Decisions-so-far / Fog body), next to the effort's `INTENT.md`.
- **Child ticket**: `docs/planning/<effort>/issues/NN-<slug>.md`, numbered from `01`, with the question in the body. A `Type:` line records the ticket type (`research`/`prototype`/`grilling`/`task`); a `Status:` line records `claimed`/`resolved`.
- **Blocking**: a `Blocked by: NN, NN` line near the top. A ticket is unblocked when every file it lists is `resolved`.
- **Frontier**: scan `docs/planning/<effort>/issues/` for files that are open, unblocked, and unclaimed; first by number wins.
- **Claim**: set `Status: claimed` and save before any work.
- **Resolve**: append the answer under an `## Answer` heading, set `Status: resolved`, then append a context pointer (gist + link) to the map's Decisions-so-far in `map.md`.
