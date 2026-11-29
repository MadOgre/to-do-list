# Observations

## A refused e2e run can delete another run's test results
Found: 05-tests-for-the-theme @ c382f3a
Axis: spec
Why deferred: the port check stops a second `pnpm test:e2e`, but Playwright may empty `e2e/test-results/` first, which deleted the running suite's trace files once. It needs the developer to start two runs at once, and it loses only failure files.
