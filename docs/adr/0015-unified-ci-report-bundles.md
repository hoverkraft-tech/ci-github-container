# ADR 0015: Run container suites and publish their native results

Accepted on 2026-11-28. This supersedes the Goss lifecycle, report transfer and
grouping decisions in [ADR 0014](0014-standardize-container-image-tests.md).

## Context

The [certificate syncer](https://github.com/hoverkraft-tech/kube-certificates-syncer/pull/25)
needs to check its Python installation, runtime user and writable certificate
volume. Its normal entrypoint contacts Kubernetes. The [HTTP fixture](../../tests/container-image/goss/goss.yaml)
needs a running service. Both should be testable locally and in CI with the same
suite, and both should contribute to the same CI report as language tests.

## Decision

### Image identity

The [build action](../../actions/docker/build-image/README.md) returns one
`built-image` object. When `push: false`, its `image-id` comes from inspecting the
loaded image in the local Docker daemon. A published build returns a registry
reference and digest. A local test cannot certify a later push or rebuild.

The [test action](../../actions/docker/test-image/README.md) resolves the supplied
identity and checks the observed Linux platform before running the suite. It
keeps the original reference and the resolved image ID together in the report.

### Suite execution

With `engine: auto`, require exactly one suite type. A caller can explicitly select
`goss` or `testcontainers-node` when both exist. Keep Testcontainers for suites
that need its lifecycle APIs or additional containers.

Run the checksum-verified Goss binary as the image command. Mount Goss and the
suite read-only and preserve the image's user, environment and working directory.
A suite may supply one Docker option per line in `docker-args` for a read-only
root, dropped capabilities, no new privileges or restricted tmpfs mounts. Reject
options that change the tested image, identity, platform or reserved mounts.

Goss can evaluate resources concurrently. Keep service startup, bounded readiness
checks, assertions and cleanup in one [suite-owned command](../../tests/container-image/goss/check-http.sh).
Reject a separate `goss_wait.yaml` so readiness checks cannot be silently skipped.
The action bounds execution and removes only the resources it created.

### Reports and validation

Before running the engine, create a fresh directory and describe the expected
JUnit report with the suite path, engine, image and platform. After execution,
stage the reports and call Common's `prepare-ci-reports` to retain available
results even on failure. Keep logs in a separate diagnostic artifact.

The engine report is mandatory. Each additional selection must match fresh files.
Missing, malformed, stale, failed or skipped-only results fail validation. Expose
`validation` only after execution, report validation and cleanup succeed. Neither
a report artifact nor a diagnostic log authorizes promotion.

Call `publish-ci-reports.yml` once after all producers to publish annotations,
the summary and configured comments. The separate `check-jobs.yml` workflow
checks the producers and publication. Callers need no report plans or artifact IDs.

## Alternatives and consequences

The 2026-11-26 proposal used `record-ci-reports` and a caller-supplied report plan.
[Common's reporting workflow](https://github.com/hoverkraft-tech/ci-github-common/pull/683)
discovers reports across jobs and matrix executions, removing that coordination.

On 2026-11-28 we considered separate image and service modes using
[dgoss](https://github.com/goss-org/goss/blob/v0.4.10/extras/dgoss/dgoss) for services.
A native [Goss command](https://github.com/goss-org/goss/blob/v0.4.10/resource/command.go)
covers the HTTP case without a second adapter or a startup input. Consumers own
service readiness and teardown. Packaging checks alone give no evidence that
the normal application starts.

## Validation

The [image-test workflow](../../.github/workflows/__test-action-docker-test-image.yml)
exercises direct Goss checks on a non-root image, the HTTP suite and Testcontainers.
It covers failures, timeouts, retained reports and cleanup of owned resources.
The [build workflow](../../.github/workflows/__test-action-docker-build-image.yml)
checks the local ID against Docker and verifies registry metadata for pushed images.
