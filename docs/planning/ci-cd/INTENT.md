User provided description: this is going to be a feature that introduces CI/CD to the whole thing. It's been planned for a while but I think I've finally arrived at what I want to do. GitHub Actions is what we're going with for the CI/CD provider.

I want the following situation: when I make a PR from master, it should run automated checks. It should run all of the tests in all of the workspace folders: all the unit tests, all the end-to-end tests. All of them must show up on the PR and pass. Only then should the PR be allowed to merge.

Once the PR merges it should proceed to deploy to staging and appear on staging after it deploys. Then there should be a way to promote the current staging build to production from within the GitHub interface, possibly by using tags.

Obviously I would want to hash this out a little bit more. If you have any questions that's what the grilling session is for. This is going to be a bit of a learning activity as well as the feature. For this specific feature I would like you to be more educational, if you will, about how GitHub Actions work because I've never done something with GitHub Actions. More descriptions are better.
