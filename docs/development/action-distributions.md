# Action development

Use a supported Node.js version satisfying the action packages' engine requirements, npm and Docker.

```sh
make setup
make test
make build
make lint
```

`make setup` installs locked action dependencies with lifecycle scripts disabled.
`make test` runs source tests; `make build` runs each available build script.
Commit source, lockfiles and complete generated `dist` directories together.
`make ci` installs dependencies, tests, verifies committed distributions and lints.
It fails on modified, staged, deleted or untracked distribution files and never
applies dependency or lint fixes. Use `make lint-fix` explicitly for formatting.
Use `make deps-audit` to inspect dependency advisories without rewriting lockfiles.

For one action, use native commands from its directory:

```sh
npm ci --ignore-scripts
npm test
npm run build
```

Use `npm run test:watch` to rerun tests as you edit. Run `npm run build` only
for bundled actions. It cleans `dist` before bundling. Keep each action's
lockfile, license notices and required assets with its build logic.
Dependency-free helpers need no bundler. Use the existing dependency updater or
native npm commands for intentional upgrades; fixture packages remain independent.

## CI responsibilities

Each action retains its dedicated integration workflow. Source tests use the
Node.js test preset, which configures native reports and optional coverage.
Keep coverage patterns relative to the action directory. Include only the
action's source files and exclude `*.test.js`. The preset supplies reporters
and output paths.
`__shared-ci.yml` calls `__checks.yml` and publishes its retained evidence once
through `publish-ci-reports.yml`. A separate completion gate checks producer and
publication outcomes. The checks workflow exposes all job results automatically.

Every package in the native matrix calls the generic Node.js
`continuous-integration.yml`. Bundled packages request the ordinary build artifact
with `build: '{"artifact":"dist"}'`. Package scripts define build, lint and tests;
repository security checks run once. Dedicated action integration workflows
exercise the committed bundles through their public action interfaces.

After the package matrix, Common's existing `action-distributions.yml` compares
those build artifacts with committed output, including added and deleted chunks.
It neither rebuilds nor uploads another artifact. Its trusted `workflow_run`
caller can commit the same output for authorized dependency PRs. Test and build
jobs receive no writer credentials. See the
[distribution workflow](https://github.com/hoverkraft-tech/ci-github-common/blob/main/.github/workflows/action-distributions.md)
for setup, path restrictions and recovery.

## Automated dependency updates

Normal CI builds each action and uploads its generated output before checking
whether the committed distribution is stale. The
[commit caller](../../.github/workflows/__commit-action-distributions.yml)
listens to normal PR CI, validates artifacts for every affected package and
commits them together. It never executes PR code. A failed stale-output check
can trigger repair; a failed build supplies no artifact and cannot be published.

See the [shared distribution guide](https://github.com/hoverkraft-tech/ci-github-common/blob/main/.github/workflows/action-distributions.md)
for App setup, immutable author identities and recovery. New packages must reach
the default branch before the writer can update them; ordinary distribution CI
validates them in their introducing PR.

## CI testing strategy

Keep each action's implementation and tests together. Use a PascalCase file
for each class and keep the entry point focused on inputs, outputs and errors.
Group native Node.js cases with `describe` and `it`. Separate fixture setup,
the operation and checks of its observable result. Use `t.after` for cleanup.

Use `Arrange -`, `Act -` and `Assert -` step names in the dedicated action
workflows. Verify observable outputs and expected failures. Run necessary
`Cleanup -` steps even when assertions fail.

Use the fixtures under `tests/charts/` and maintain `Chart.lock` alongside
`Chart.yaml`. Run `make test-build-application` for the test image and
`make test-ct-install` for chart installation. Account for tag pushes when
checking metadata. Keep registry credentials in GitHub secrets.
