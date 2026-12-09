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

Run `build` only for packages that declare it. Keep each action's lockfile and
build logic local, including license notices and required copied assets.
Dependency-free helpers need no bundler. Use the existing dependency updater or
native npm commands for intentional upgrades; fixture packages remain independent.

## CI responsibilities

Each action retains its dedicated integration workflow. Source tests use the
Node.js test preset, which configures native reports and optional coverage.
The normal package scripts supply test selection and coverage scope; packages
do not repeat reporter commands or report paths.
`__shared-ci.yml` calls `__checks.yml` and publishes its retained evidence once
through `publish-ci-reports.yml`. A separate completion gate checks producer and
publication outcomes. The checks workflow exposes all job results automatically.

Native matrices in `__checks.yml` list each package once. Bundled actions call
Node.js `action-ci.yml`; other packages call generic `continuous-integration.yml`.
Action CI delegates source tests, lint and the build to generic CI, then consumes
its build artifact for collection and freshness checks without rebuilding.
Separate host and Node.js container jobs test the committed bundle in isolation.
Repository security checks run once. Keep test selection and coverage scope in
the normal package script; CI adds reporters and retains native reports.

Contract tests load `process.env.ACTION_ENTRYPOINT` when supplied and source
otherwise. The isolation action defaults to the package's `test` script; declare
`test:distribution` only to select a different suite. It clears external module
lookup settings, propagates failures and removes its temporary copy on failure
as well as success. Do not edit bundles or generated license notices manually.

The documentation formatter keeps its specialized build for caller config/plugin
imports and dependency licenses. See [ADR 0011](../adr/0011-skip-unchanged-helm-documentation.md#bundle-formatting-tools).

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
