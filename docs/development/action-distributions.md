# Action distributions

Bundled action packages declare `build`, `check:dist` and `test:distribution` in
their own `package.json`. CI discovers these packages at the repository root or
under `actions/`, including nested actions. Adding a package requires no path list
in CI, rebuild callers, linter exclusions or Git attributes.

Packages with maintained JavaScript use ES modules under `src/`, with `*.test.js` beside their
source. Each package owns its lockfile and the `test`, `test:watch` and `test:ci`
scripts. The CI script writes native JUnit and LCOV into the fresh
`CI_REPORTS_DIR` supplied by the test action. Enable coverage only when
`CI_TEST_COVERAGE=true`, and measure the package's maintained source files.
Keep source tests, bundle checks and public-action integration checks separate.

Use the Node.js `continuous-integration` workflow for each package's `test:ci`,
with explicit native report selectors and job permissions. Disable build and
lint while retaining CodeQL and dependency review. Producers validate and retain
reports without publishing comments. One outer `ci-reports` job consolidates all
results, including failures, and updates the CI summary and comment. A separate
`CI complete` job requires all producers and reporting to succeed; it explicitly
lists any jobs that may be skipped. See the
[common reporting contract](https://github.com/hoverkraft-tech/ci-github-common/blob/feat/native-github-coverage/docs/usage/ci-reports.md).

Dependency-free composite actions follow the same package and CI test pattern,
and import ES modules directly from `src/` using `actions/github-script`. They do
not need a bundle. Omit `build`, `check:dist` and `test:distribution` for these
packages; distribution discovery selects only packages that declare the build
and distribution check scripts.

For bundled source or dependency changes, run these commands in the package directory:

```sh
npm ci --ignore-scripts
npm run build
npm test
```

Commit source, lockfile and the complete generated `dist` directory together.
After staging generated output, `npm run check:dist` rebuilds it and rejects
modified or untracked files. Do not edit bundles or license notices manually.

The shared distribution test workflow runs `check:dist` and isolated bundle
contract tests on a host and in a Node.js container. Each package's
`test:distribution` script selects its own behavior tests. Those tests load
`process.env.ACTION_ENTRYPOINT` when supplied, falling back to source locally.
The shared test action supplies an isolated `dist/index.js`, clears external module
lookup settings, propagates failures and removes the copy after every run.
The documentation formatter uses esbuild to preserve caller config/plugin imports
and ncc to collect dependency licenses; its package exposes the same build/check/test
commands. See [ADR 0011](../adr/0011-skip-unchanged-helm-documentation.md#bundle-formatting-tools).

No repository-level test runner is needed. Keep assertions for errors and
caller-owned files in the action's tests; security checks remain enabled.

Allowed dependency PRs use the shared
[distribution automation](https://github.com/hoverkraft-tech/ci-github-common/blob/main/.github/workflows/action-distributions.md)
to regenerate bundles and licenses in the same PR. Both the
[build caller](../../.github/workflows/__rebuild-action-distributions.yml) and
[commit caller](../../.github/workflows/__commit-action-distributions.yml) use
package discovery from default-branch manifests and configure allowed authors.
The shared guide owns App setup, Renovate author handling and recovery instructions.
New packages must reach the default branch before the writer can update them;
normal distribution CI validates them in their introducing PR.
