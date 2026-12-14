# GitHub workflow

The existing repository is benedictCode/palatau_se_project. Its default branch at inspection was **master**. In the branch examples, use master for the current base or main if the team later renames it in GitHub. Retain the existing commits. The integration baseline is local. Each person signs into their own GitHub account.

## Step by step

1. Verify that the lecturer and all three members have appropriate repository access. Clone or fetch the existing repository. Confirm the base using git remote show origin.
2. Start with `git switch master`, `git pull --ff-only`, then `git switch -c feature/shared-foundation` or the appropriate feature branch.
3. Read the issue, design changes and module ownership. Implement a meaningful change and run the relevant tests. Record a before screenshot or failing case first where it captures a real weakness.
4. Run `git status`, check `git diff`, stage only relevant files with `git add -- path/to/file` and review with `git diff --cached`. Verify which account will own the commit.
5. Commit with `git commit -m "Describe the actual change"`, then `git push -u origin feature/your-branch`. Open a pull request with the checked-in template, select the base branch and request another member’s review.
6. Review role checks, edge cases, scope and test evidence. Address comments in follow-up commits. Merge when tested and approved. Update other feature branches from the integrated base.
7. After a verified milestone merge, create and push its tag separately. For D3 the commands are `git tag -a v1.0.0-d3 -m "D3 working system"` and `git push origin v1.0.0-d3`. D4 and D5 tags are v1.1.0-d4 and v2.0.0-final. Save release evidence after each integration.

Branch suggestions include main, feature/shared-foundation, feature/student-module, feature/lecturer-module, feature/booking-status, feature/consultation-type, feature/double-booking, feature/attendance-reliability, feature/smart-search and fix/integration-testing.

## Issue drafts for the group

| Title | Owner | Acceptance evidence |
| --- | --- | --- |
| Review and integrate the D3 foundation | Hesshan with one reviewer | Explain app start, verified migration and authentication, then review staged changes |
| Improve consultation type validation | Hesshan | Show before/after of correcting an invalid venue or URL while retaining valid values |
| Measure and improve reservation contention | Lee, proposed | Record cross-connection outcome and validate bounded safe conflict recovery |
| Improve status decision and activity feedback | Muhammad Ilyas, proposed | Capture conflict after a stale decision, then demonstrate clearer feedback and consistent history |
| Improve slot search and recommendations | All three | Identify each real code contribution, show deterministic recommendations and before/after tests |
| Prepare final system evidence | All three | Final diagrams, personal summaries and offline rehearsal |

Commit subject suggestions for changes actually present in the reference include “Add expiring sessions and seeded demo users”, “Reserve consultation slots with a SQLite index” and “Add role-specific consultation screens and tests.” Use a subject only if it describes the work being committed. A member earns contribution evidence through their genuine review, modifications, tests and explained commits.
