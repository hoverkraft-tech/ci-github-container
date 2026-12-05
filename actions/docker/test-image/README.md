<!-- header:start -->

# ![Icon](data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyIiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGNsYXNzPSJmZWF0aGVyIGZlYXRoZXItY2hlY2stY2lyY2xlIiBjb2xvcj0iYmx1ZSI+PHBhdGggZD0iTTIyIDExLjA4VjEyYTEwIDEwIDAgMSAxLTUuOTMtOS4xNCI+PC9wYXRoPjxwb2x5bGluZSBwb2ludHM9IjIyIDQgMTIgMTQuMDEgOSAxMS4wMSI+PC9wb2x5bGluZT48L3N2Zz4=) GitHub Action: Docker - Test Image

<div align="center">
  <img src="../../../.github/logo.svg" width="60px" align="center" alt="Docker - Test Image" />
</div>

---

<!-- header:end -->
<!-- badges:start -->

[![Marketplace](https://img.shields.io/badge/Marketplace-docker------test--image-blue?logo=github-actions)](https://github.com/marketplace/actions/docker---test-image)
[![Release](https://img.shields.io/github/v/release/hoverkraft-tech/ci-github-container)](https://github.com/hoverkraft-tech/ci-github-container/releases)
[![Stars](https://img.shields.io/github/stars/hoverkraft-tech/ci-github-container?style=social)](https://img.shields.io/github/stars/hoverkraft-tech/ci-github-container?style=social)

<!-- badges:end -->
<!-- overview:start -->

## Overview

Test one immutable image with a native Testcontainers/Node or Goss suite.
Checkout and [Docker setup](../setup/README.md) belong to the caller. Use a Linux
amd64 or arm64 runner with a local Unix Docker socket and registry authentication.
Pass a fully qualified registry digest or a local `sha256:...` image ID.

Set `working-directory` to your suite directory. `engine: auto` selects root
`*.test.js` files or `goss.yaml`; missing or ambiguous suites fail. Select `engine`
explicitly for mixed directories. A failed run never switches engines.

- [Node example](../../../tests/container-image/testcontainers-node/image.test.js):
  use `node:test` and `new GenericContainer(process.env.TESTED_IMAGE_REF)`.
  The released runner supplies Testcontainers and runs trusted suites as root with
  Docker access. `TESTED_IMAGE_REF` is the resolved local image ID;
  `TESTED_IMAGE_SOURCE` and `TESTED_IMAGE_PLATFORM` identify the original input and platform.
- [Goss image example](../../../tests/container-image/goss-image/goss.yaml): use
  `goss.yaml` to check installed tools, files, permissions or application imports.
  Goss runs as the container's command and exits after the suite finishes.
  It preserves the image's user, environment and working directory, without starting
  the application or requiring its external services. Goss and the suite are mounted
  read-only. Command assertions require `sh` in the image.
- [Goss HTTP example](../../../tests/container-image/goss/goss.yaml): a native
  `command` can call a [project-owned script](../../../tests/container-image/goss/check-http.sh)
  that starts the application, waits for readiness, checks responses and stops it.
  Keep these steps in the same script because Goss checks may run concurrently.
  Consumers can adapt their Goss suites without switching to Testcontainers.
  The suite owns application startup and cleanup; the action bounds execution and
  removes its container. A separate `goss_wait.yaml` is rejected instead of silently ignored.

Goss suites can include a [docker-args file](../../../tests/container-image/goss-image/docker-args)
shared with local Docker execution. Put one complete option per line, without shell
quoting or expansion; empty lines and lines starting with `#` are allowed. Supported
options are `--read-only`, `--cap-drop=...`, `--security-opt=no-new-privileges` and
`--tmpfs=/path:options`. `/goss` and `/goss-bin` are reserved for the suite and binary.
Other options fail preparation so callers cannot replace the tested image, user,
entrypoint, platform or cleanup labels. Testcontainers suites configure their own
runtime through the native API and reject this file.

Native JUnit reports and diagnostics are retained for seven days, including after
failures. Missing, stale, invalid, empty or all-skipped results fail validation.
Producer jobs require actions: read and contents: read, with Git and source checked out.
Prepare a fresh directory before running the suite; validate and retain reports
after execution. Call common `publish-ci-reports` once after all producer jobs using
`job-results: toJSON(needs)`. A separate `CI complete` gate requires all producer
jobs and report publication to succeed. No report plans or artifact IDs need forwarding.
The action leaves annotations, summaries and comments to the terminal reporter and cleans only its own resources; cancellation
cleanup is best effort. Keep native suite cleanup in place.

`validation` is available only after successful execution, reporting and cleanup.
For promotion, forward the original producer entry matching the tested registry
digest and require every suite/platform job. Local image IDs and single-platform
checks do not certify a later push or an entire multi-platform index.
See [ADR 0014](../../../docs/adr/0014-standardize-container-image-tests.md) for image validation
and [ADR 0016](../../../docs/adr/0016-register-native-container-reports.md) for reporting.
[ADR 0018](../../../docs/adr/0018-let-goss-suites-own-application-startup.md) defines suite-owned startup.

Run the same suites locally from a checkout with Node.js 24+ and Docker. Set
`IMAGE_DIGEST_REFERENCE` to the candidate's digest reference; tool versions come
from [tooling.json](tooling.json). The CLI prints and retains results for inspection:

```sh
node actions/docker/test-image/bin/test-image.mjs \
  --image "$IMAGE_DIGEST_REFERENCE" \
  --working-directory /path/to/container-tests \
  --output-directory .cache/container-test-results
```

<!-- overview:end -->
<!-- usage:start -->

## Usage

```yaml
- uses: hoverkraft-tech/ci-github-container/actions/docker/test-image@c9f519911d8da51954e46cc38598060a0c03aab4 # feat/unified-ci-reports
  with:
    # Fully qualified registry reference containing @sha256, or an exact local Docker sha256 image ID. Tag-only references are rejected.
    # This input is required.
    image: ""

    # Suite directory, absolute or relative to the repository root.
    # Default: `.`
    working-directory: .

    # Test engine, auto, testcontainers-node or goss. Auto requires exactly one suite kind.
    # Default: `auto`
    engine: auto

    # Requested Linux image platform (amd64 or arm64, optionally with variant). Defaults to the daemon's native
    # platform. Configure compatible runners or emulation explicitly.
    platform: ""

    # Overall engine execution timeout in seconds, from 1 to 3600. Defaults to 300. Tool acquisition is
    # separately bounded. Native suites define any readiness waits within this limit.
    # Default: `300`
    timeout: "300"

    # Optional native JUnit paths or globs, relative to working-directory or absolute, separated by newlines,
    # commas or semicolons. Every explicit entry must match a new or changed report from this invocation.
    # Defaults to the adapter's own JUnit report, which is always required for validation.
    report-file: ""

    # Optional JSON object mapping native report source prefixes to repository-relative paths.
    # Defaults to mapping the Node runner's /workspace/image prefix into working-directory.
    path-mapping: ""
```

<!-- usage:end -->
<!-- inputs:start -->

## Inputs

| **Input**               | **Description**                                                                                                                    | **Required** | **Default** |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------ | ----------- |
| **`image`**             | Fully qualified registry reference containing @sha256, or an exact local Docker sha256 image ID. Tag-only references are rejected. | **true**     | -           |
| **`working-directory`** | Suite directory, absolute or relative to the repository root.                                                                      | **false**    | `.`         |
| **`engine`**            | Test engine, auto, testcontainers-node or goss. Auto requires exactly one suite kind.                                              | **false**    | `auto`      |
| **`platform`**          | Requested Linux image platform (amd64 or arm64, optionally with variant). Defaults to the daemon's native                          | **false**    | -           |
|                         | platform. Configure compatible runners or emulation explicitly.                                                                    |              |             |
| **`timeout`**           | Overall engine execution timeout in seconds, from 1 to 3600. Defaults to 300. Tool acquisition is                                  | **false**    | `300`       |
|                         | separately bounded. Native suites define any readiness waits within this limit.                                                    |              |             |
| **`report-file`**       | Optional native JUnit paths or globs, relative to working-directory or absolute, separated by newlines,                            | **false**    | -           |
|                         | commas or semicolons. Every explicit entry must match a new or changed report from this invocation.                                |              |             |
|                         | Defaults to the adapter's own JUnit report, which is always required for validation.                                               |              |             |
| **`path-mapping`**      | Optional JSON object mapping native report source prefixes to repository-relative paths.                                           | **false**    | -           |
|                         | Defaults to mapping the Node runner's /workspace/image prefix into working-directory.                                              |              |             |

<!-- inputs:end -->
<!-- secrets:start -->
<!-- secrets:end -->
<!-- outputs:start -->

## Outputs

| **Output**                   | **Description**                                                                                       |
| ---------------------------- | ----------------------------------------------------------------------------------------------------- |
| **`report-artifact-id`**     | Native report bundle, including diagnostic metadata and available test reports after failures.        |
| **`diagnostic-artifact-id`** | Engine and available container log artifact ID, including after failures and timeouts.                |
| **`validation`**             | Successful image validation JSON with image identity, resolved engine, suite, observed platform,      |
|                              | run/attempt, executed test counts and report/log paths. Empty on failure; a diagnostic artifact never |
|                              | establishes success.                                                                                  |

<!-- outputs:end -->
<!-- examples:start -->
<!-- examples:end -->
<!-- contributing:start -->
<!-- contributing:end -->
<!-- security:start -->
<!-- security:end -->
<!-- license:start -->
<!-- license:end -->
<!-- generated:start -->

---

This documentation was automatically generated by [CI Dokumentor](https://github.com/hoverkraft-tech/ci-dokumentor).

<!-- generated:end -->
