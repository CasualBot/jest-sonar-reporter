# Releasing

For maintainers and agents. 2.x and 3.x are released independently, each from its own branch. Agents: do not run the publish workflow, publish, tag or push a release unless the maintainer asks for that release in the current task.

## The two lines

| | 3.x | 2.x |
| --- | --- | --- |
| Branch | `main` | `2.x` |
| Bump | `major` once for 3.0.0, then `patch` or `minor` | `patch` or `minor` |
| npm dist-tag | `latest` | `latest-2` |
| Git tags | `v3.*` | `v2.*` |
| Node used by the workflow | 26 | 24 |
| Install | `npm install @casualbot/jest-sonar-reporter` | `npm install @casualbot/jest-sonar-reporter@^2` |

The workflow stops before publishing if the new version is outside the branch's line, so a 2.x release cannot take `latest` and the git tags cannot collide. Before releasing, check that `publish.yml` on that branch has the "Refuse a version outside" step.

## Requirements

- Run the workflow as `CasualBot`. For anyone else the job is skipped.
- The `PERSONAL_ACCESS_TOKEN` repository secret must be able to push to the branch.
- The workflow has no npm token. npm trusted publishing is set up for `publish.yml`, so keep that filename on both branches.

## Before

1. Merge the changes into the line's branch through a pull request, with CI green.
2. On `main`, update `CHANGELOG.md`. Leave `version` in `package.json` alone.
3. Note the current tags: `npm view @casualbot/jest-sonar-reporter dist-tags`.

## Release

1. **Actions**, **Publish to npm**, **Run workflow**.
2. **Use workflow from:** `main` or `2.x`.
3. **Version bump type:** see the table.
4. Run once with **Dry run** ticked and check the version and file list in the log. A dry run publishes and pushes nothing.
5. Run again with **Dry run** unticked.

The same from a terminal, with `--ref 2.x` and `bump=patch` for 2.x:

```bash
gh workflow run publish.yml --ref main -f bump=major -f dry_run=true
```

## After

1. `npm view @casualbot/jest-sonar-reporter dist-tags`: only the line you released has moved.
2. The `v<version>` tag and the `chore: release v<version>` commit are on the branch.
3. Install the new version in a scratch project and run Jest once.

## If a release goes wrong

A published version number can never be used again, so fix forward. These commands need `npm login` as a maintainer.

1. Point the dist-tag back at the last good version, using `latest-2` for 2.x:

   ```bash
   npm dist-tag add @casualbot/jest-sonar-reporter@<good> latest
   ```

2. Warn people who already have it:

   ```bash
   npm deprecate @casualbot/jest-sonar-reporter@<bad> "Broken release, use <good>"
   ```

3. Fix the problem on the branch and release a `patch`.

Unpublishing is limited by npm's [unpublish policy](https://docs.npmjs.com/policies/unpublish/) and should be a last resort, for example for a leaked secret. Revoke the secret first.

**Published but not pushed:** if the npm publish worked and the last step failed, the branch is missing the release, and may have moved on since. The push can also send the tag but not the branch, so check for the tag first:

```bash
git ls-remote --tags origin v<version>
```

If it prints nothing, tag the commit the workflow run shows, not the tip of the branch, and push the tag:

```bash
git checkout <commit the run used>
npm version <version> -m "chore: release v%s"
git push origin v<version>
```

Then, whether or not the tag was already there, merge it into the branch:

```bash
git fetch origin --tags
git checkout <branch> && git pull
git merge v<version> && git push
```
