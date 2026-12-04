# Standards review, ticket 11

Scope: infra/modules/app/waf.tf, site.tf, infra/CLAUDE.md, docs/structure.md. ADR 0016 matches the code (300 requests, 300 s, IP key, Free plan, no managed rules, no forbidden policies). No ruling applies.

## F1 (judgment, follows-local-legacy, no severity) infra/modules/app/waf.tf:1-4, 7-8, 47-49

The rule is CODING_STANDARDS.md section 2, "Config files too ... A comment on an option says what each value means in one short line, not the reasoning behind the option." Long reasoning comments restate ADR 0016 (cost, managed rule sets, plan limits) in the file. They risk drifting from the ADR. The module's site.tf already uses comments of this length. Possible fix: shorten them and point to the ADR. Low priority.

No other findings. The hard-coded 300 appears in the code, in two docs and in a comment. That is acceptable, because the docs say what the value is.
