# Standards review, ticket 03

No hard findings. No ruling applies. ADR 0012 is matched by master.json (empty bypass, merge only, up to date, six checks).

## S1 (judgment, new)
docs/ci-cd.md, "First-time setup": the list starts at "3." and refers to "Steps 1 and 2" that this diff doesn't contain. A reader sees a list with missing steps. This may be on purpose for later tickets (deploy workflows). Leave it if tickets 04+ add steps 1 and 2. Otherwise say so plainly.

## S2 (judgment, new)
docs/ci-cd.md, ruleset section and setup step: the docs say "a change to the rules goes through a reviewed PR", but give no command to send a changed master.json again. The ADR says a change has no effect until resent. The setup step warns that a second POST creates a second ruleset. Add an update command (PUT to rulesets/ID) or point to one. Possible Shotgun Surgery or hidden trap.

## S3 (judgment, new)
master.json hard-codes `integration_id: 15368` six times, with no explanation in the docs. Mysterious Name or number. Add one line in docs/ci-cd.md saying it is the GitHub Actions app ID ("Only a check from GitHub Actions counts" is nearby). Recommend a doc line only: JSON can't hold comments.
