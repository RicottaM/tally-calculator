---
name: review
description: Independent review of a pull request, posted as short inline comments
argument-hint: <pull request number>
disable-model-invocation: true
---

Review pull request #$ARGUMENTS.

Use the `reviewer` subagent. Give it only the pull request number. Do not summarize the change, explain the implementation, or say what you think of it: the point of the review is that it is not anchored on the author's view.

The reviewer posts one review with short inline comments on the lines concerned. When it returns, relay its verdict and findings to the user unchanged, including the ones you disagree with. Do not merge and do not mark anything approved; the merge decision belongs to the user.
