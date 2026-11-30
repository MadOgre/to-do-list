# Standards review, ticket 04

No hard findings. The comments explain why, the code follows the existing `site.tf` pattern, and infra/CLAUDE.md gains the matching row.

## S1 (judgment, follows-local-legacy): repeated origin id string
`infra/modules/app/site.tf` (new `origin` and `ordered_cache_behavior`): the string "api" appears in both places, as "site-bucket" already does for the first origin. Possible Primitive Obsession or Duplicated Code. A local would be plainer, but the file already uses literals, and the repeat is small. Recommend leaving it.
