<!-- header:start -->

# ![Icon](data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyIiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGNsYXNzPSJmZWF0aGVyIGZlYXRoZXItcGFja2FnZSIgY29sb3I9ImJsdWUiPjxsaW5lIHgxPSIxNi41IiB5MT0iOS40IiB4Mj0iNy41IiB5Mj0iNC4yMSI+PC9saW5lPjxwYXRoIGQ9Ik0yMSAxNlY4YTIgMiAwIDAgMC0xLTEuNzNsLTctNGEyIDIgMCAwIDAtMiAwbC03IDRBMiAyIDAgMCAwIDMgOHY4YTIgMiAwIDAgMCAxIDEuNzNsNyA0YTIgMiAwIDAgMCAyIDBsNy00QTIgMiAwIDAgMCAyMSAxNnoiPjwvcGF0aD48cG9seWxpbmUgcG9pbnRzPSIzLjI3IDYuOTYgMTIgMTIuMDEgMjAuNzMgNi45NiI+PC9wb2x5bGluZT48bGluZSB4MT0iMTIiIHkxPSIyMi4wOCIgeDI9IjEyIiB5Mj0iMTIiPjwvbGluZT48L3N2Zz4=) GitHub Action: Docker - Build image

<div align="center">
  <img src="../../../.github/logo.svg" width="60px" align="center" alt="Docker - Build image" />
</div>

---

<!-- header:end -->

<!-- badges:start -->

[![Marketplace](https://img.shields.io/badge/Marketplace-docker------build--image-blue?logo=github-actions)](https://github.com/marketplace/actions/docker---build-image)
[![Release](https://img.shields.io/github/v/release/hoverkraft-tech/ci-github-container)](https://github.com/hoverkraft-tech/ci-github-container/releases)
[![License](https://img.shields.io/github/license/hoverkraft-tech/ci-github-container)](http://choosealicense.com/licenses/mit/)
[![Stars](https://img.shields.io/github/stars/hoverkraft-tech/ci-github-container?style=social)](https://img.shields.io/github/stars/hoverkraft-tech/ci-github-container?style=social)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](https://github.com/hoverkraft-tech/ci-github-container/blob/main/CONTRIBUTING.md)
![GitHub Verified Creator](https://img.shields.io/badge/GitHub-Verified%20Creator-4493F8?logo=data:image/svg%2bxml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxNiAxNiIgd2lkdGg9IjE2IiBoZWlnaHQ9IjE2IiBmaWxsPSJyZ2IoNjgsIDE0NywgMjQ4KSI+CiAgPHBhdGggZD0ibTkuNTg1LjUyLjkyOS42OGMuMTUzLjExMi4zMzEuMTg2LjUxOC4yMTVsMS4xMzguMTc1YTIuNjc4IDIuNjc4IDAgMCAxIDIuMjQgMi4yNGwuMTc0IDEuMTM5Yy4wMjkuMTg3LjEwMy4zNjUuMjE1LjUxOGwuNjguOTI4YTIuNjc3IDIuNjc3IDAgMCAxIDAgMy4xN2wtLjY4LjkyOGExLjE3NCAxLjE3NCAwIDAgMC0uMjE1LjUxOGwtLjE3NSAxLjEzOGEyLjY3OCAyLjY3OCAwIDAgMS0yLjI0MSAyLjI0MWwtMS4xMzguMTc1YTEuMTcgMS4xNyAwIDAgMC0uNTE4LjIxNWwtLjkyOC42OGEyLjY3NyAyLjY3NyAwIDAgMS0zLjE3IDBsLS45MjgtLjY4YTEuMTc0IDEuMTc0IDAgMCAwLS41MTgtLjIxNUwzLjgzIDE0LjQxYTIuNjc4IDIuNjc4IDAgMCAxLTIuMjQtMi4yNGwtLjE3NS0xLjEzOGExLjE3IDEuMTcgMCAwIDAtLjIxNS0uNTE4bC0uNjgtLjkyOGEyLjY3NyAyLjY3NyAwIDAgMSAwLTMuMTdsLjY4LS45MjhjLjExMi0uMTUzLjE4Ni0uMzMxLjIxNS0uNTE4bC4xNzUtMS4xNGEyLjY3OCAyLjY3OCAwIDAgMSAyLjI0LTIuMjRsMS4xMzktLjE3NWMuMTg3LS4wMjkuMzY1LS4xMDMuNTE4LS4yMTVsLjkyOC0uNjhhMi42NzcgMi42NzcgMCAwIDEgMy4xNyAwWk03LjMwMyAxLjcyOGwtLjkyNy42OGEyLjY3IDIuNjcgMCAwIDEtMS4xOC40ODlsLTEuMTM3LjE3NGExLjE3OSAxLjE3OSAwIDAgMC0uOTg3Ljk4N2wtLjE3NCAxLjEzNmEyLjY3NyAyLjY3NyAwIDAgMS0uNDg5IDEuMThsLS42OC45MjhhMS4xOCAxLjE4IDAgMCAwIDAgMS4zOTRsLjY4LjkyN2MuMjU2LjM0OC40MjQuNzUzLjQ4OSAxLjE4bC4xNzQgMS4xMzdjLjA3OC41MDkuNDc4LjkwOS45ODcuOTg3bDEuMTM2LjE3NGEyLjY3IDIuNjcgMCAwIDEgMS4xOC40ODlsLjkyOC42OGMuNDE0LjMwNS45NzkuMzA1IDEuMzk0IDBsLjkyNy0uNjhhMi42NyAyLjY3IDAgMCAxIDEuMTgtLjQ4OWwxLjEzNy0uMTc0YTEuMTggMS4xOCAwIDAgMCAuOTg3LS45ODdsLjE3NC0xLjEzNmEyLjY3IDIuNjcgMCAwIDEgLjQ4OS0xLjE4bC42OC0uOTI4YTEuMTc2IDEuMTc2IDAgMCAwIDAtMS4zOTRsLS42OC0uOTI3YTIuNjg2IDIuNjg2IDAgMCAxLS40ODktMS4xOGwtLjE3NC0xLjEzN2ExLjE3OSAxLjE3OSAwIDAgMC0uOTg3LS45ODdsLTEuMTM2LS4xNzRhMi42NzcgMi42NzcgMCAwIDEtMS4xOC0uNDg5bC0uOTI4LS42OGExLjE3NiAxLjE3NiAwIDAgMC0xLjM5NCAwWk0xMS4yOCA2Ljc4bC0zLjc1IDMuNzVhLjc1Ljc1IDAgMCAxLTEuMDYgMEw0LjcyIDguNzhhLjc1MS43NTEgMCAwIDEgLjAxOC0xLjA0Mi43NTEuNzUxIDAgMCAxIDEuMDQyLS4wMThMNyA4Ljk0bDMuMjItMy4yMmEuNzUxLjc1MSAwIDAgMSAxLjA0Mi4wMTguNzUxLjc1MSAwIDAgMSAuMDE4IDEuMDQyWiI+PC9wYXRoPgo8L3N2Zz4K)
[![Continuous Integration](https://github.com/hoverkraft-tech/ci-github-container/actions/workflows/__main-ci.yml/badge.svg)](https://github.com/hoverkraft-tech/ci-github-container/actions/workflows/__main-ci.yml)

<!-- badges:end -->

<!-- overview:start -->

## Overview

Build a single-platform image with Docker Buildx. The `built-image` output
contains the registry digest, tags and annotations for a published image.

Set `push: false` to load the image into the local Docker daemon and skip registry
authentication. For a build step with `id: build`, pass
`fromJSON(steps.build.outputs.built-image).image-id` to the
[image test action](../test-image/README.md) in the same job.
A local image ID cannot be used for registry promotion.
Authenticate private base-image pulls before calling this action when needed.

## Build caches

Caches are configured from the existing image and build inputs. No additional
cache configuration is required. Layer imports and exports follow the image,
branch and platform; exports include intermediate stages using `max` mode.

With `cache-type: gha`, Dockerfile cache mounts persist downloaded packages between
runners. Snapshots match the image, context, target, platform, Dockerfile contents
and build arguments exactly. Different identities use separate snapshot keys and
local directories. Pin toolchains in Dockerfiles or build arguments to include
them in that identity. Missing snapshots start with empty mounts.

Read-only GHA triggers restore snapshots without extracting or saving them. Exact
hits skip redundant extraction and saving. New snapshots are extracted before
builder teardown and saved after a successful job. Dependency-file changes alone
do not refresh an existing snapshot; installers may download additional packages
again when their layer is invalidated. A restored mount never replaces validation
or authorizes skipping an installer.

### Recovery

Set the existing `cache-type` input to `false` or an empty string to bypass layer
imports, exports and mount persistence and force a cold build. This does not delete
shared caches. For a damaged snapshot, find its exact key in the build logs and
delete only that entry through GitHub's cache management UI or CLI, then rerun.
Keep credentials outside cache mounts. Changes to secret values and elapsed time
alone do not invalidate install layers.

The [decision record](../../../docs/adr/0004-scope-build-cache-imports-and-mount-snapshots.md)
contains the design, deferred optimizations and dated validation evidence.

<!-- overview:end -->

## Permissions

If default GitHub token is used, the following permissions are required:

```yml
permissions:
  contents: read
  packages: write
```

<!-- usage:start -->

## Usage

````yaml
- uses: hoverkraft-tech/ci-github-container/actions/docker/build-image@0ab8fc16d79b968e7d065e4026d4c803bd066a91 # 5.0.3
  with:
    # Publish to the registry. When false, load the image locally for testing without publication.
    # Incompatible with candidate, multi-platform and registry cache modes.
    #
    # Default: `true`
    push: "true"

    # OCI registry configuration used to pull, push and cache images.
    # Accepts either a registry hostname string (default format) or a JSON object.
    # JSON example: `{"pull":"docker.io","pull:private":"ghcr.io","push":"ghcr.io"}`
    # JSON object keys:
    # - `pull`: registry used to pull public or default base images
    # - `pull:<name>`: additional pull registry
    # - `push`: registry used for published images
    # - `cache`: registry used when `cache-type` is `registry`
    # If no `pull` key is provided, the `push` registry is also used for pulls.
    #
    # This input is required.
    # Default: `ghcr.io`
    oci-registry: ghcr.io

    # Username configuration used to log against OCI registries.
    # Accepts either a single username string (default format) or a JSON object using the same keys as `oci-registry`.
    # JSON example:
    # `{"pull:private":"$\{{ github.repository_owner }}","push":"$\{{ github.repository_owner }}"}`
    # See https://github.com/docker/login-action#usage.
    #
    # This input is required.
    # Default: `${{ github.repository_owner }}`
    oci-registry-username: ${{ github.repository_owner }}

    # Password or personal access token configuration used to log against OCI registries.
    # Accepts either a single password/token string (default format) or a JSON object using the same keys as `oci-registry`.
    # JSON example: `{"pull:private":"$\{{ github.token }}","push":"$\{{ github.token }}"}`
    # Can be passed in using `secrets.GITHUB_TOKEN`.
    # See https://github.com/docker/login-action#usage.
    #
    # This input is required.
    # Default: `${{ github.token }}`
    oci-registry-password: ${{ github.token }}

    # Repository name.
    # Example: `my-org/my-repo`.
    # See [Docker get-image-metadata action](../get-image-metadata/README.md).
    #
    # Default: `${{ github.repository }}`
    repository: ${{ github.repository }}

    # Additional image name.
    # Example: `application`.
    # See [Docker get-image-metadata action](../get-image-metadata/README.md).
    image: ""

    # Force the intended image tag and OCI version. Candidate mode records this destination without publishing it.
    tag: ""

    # Publish under a unique temporary tag, preserving normal OCI metadata.
    # Normal tags are returned as `candidate.destinations` in `built-image` without
    # publishing them. The additional `candidate.source` and `candidate.run` fields
    # describe the build identity, not successful validation. No promotion or
    # automatic cleanup is performed. Consume the returned digest reference.
    #
    # Default: `false`
    candidate: "false"

    # Platform to build for. Example: `linux/amd64`.
    # See https://github.com/docker/build-push-action#inputs.
    #
    # This input is required.
    platform: ""

    # Build's context is the set of files located in the specified PATH or URL.
    # See https://github.com/docker/build-push-action#inputs.
    #
    # Default: `.`
    context: .

    # Location of Dockerfile (defaults to Dockerfile).
    # See https://github.com/docker/build-push-action#inputs.
    #
    # Default: `Dockerfile`
    dockerfile: Dockerfile

    # List of build-time variables.
    # See https://github.com/docker/build-push-action#inputs.
    build-args: ""

    # Sets the target stage to build.
    # See https://github.com/docker/build-push-action#inputs.
    target: ""

    # List of secrets to expose to the build.
    # See https://docs.docker.com/build/ci/github-actions/secrets/.
    secrets: ""

    # List of secret environment variables to expose to the build (e.g., `key=envname, MY_SECRET=MY_ENV_VAR`).
    # See https://docs.docker.com/build/ci/github-actions/secrets/.
    secret-envs: ""

    # Cache type. Set to `false` or empty to disable cache entirely.
    # For `gha`, cache restore remains enabled on untrusted default-branch-scoped triggers,
    # but cache export is skipped automatically because GitHub only grants read-only cache access there.
    # See https://docs.docker.com/build/cache/backends.
    #
    # Default: `gha`
    cache-type: gha

    # Inline BuildKit daemon configuration.
    # See https://github.com/docker/setup-buildx-action#inputs.
    # Example for insecure registry:
    # ```ini
    # [registry."my-registry.local:5000"]
    # http = true
    # insecure = true
    # ```
    buildkitd-config-inline: ""

    # Whether this build participates in a multi-platform image publication.
    # When true, the image is pushed by digest only so manifests can be assembled later.
    # When false, the image is pushed with its tags directly.
    multi-platform: ""
````

<!-- usage:end -->

<!-- inputs:start -->

## Inputs

| **Input**                     | **Description**                                                                                                                                  | **Required** | **Default**                      |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------ | -------------------------------- |
| **`push`**                    | Publish to the registry. When false, load the image locally for testing without publication.                                                     | **false**    | `true`                           |
|                               | Incompatible with candidate, multi-platform and registry cache modes.                                                                            |              |                                  |
| **`oci-registry`**            | OCI registry configuration used to pull, push and cache images.                                                                                  | **true**     | `ghcr.io`                        |
|                               | Accepts either a registry hostname string (default format) or a JSON object.                                                                     |              |                                  |
|                               | JSON example: `{"pull":"docker.io","pull:private":"ghcr.io","push":"ghcr.io"}`                                                                   |              |                                  |
|                               | JSON object keys:                                                                                                                                |              |                                  |
|                               | - `pull`: registry used to pull public or default base images                                                                                    |              |                                  |
|                               | - `pull:<name>`: additional pull registry                                                                                                        |              |                                  |
|                               | - `push`: registry used for published images                                                                                                     |              |                                  |
|                               | - `cache`: registry used when `cache-type` is `registry`                                                                                         |              |                                  |
|                               | If no `pull` key is provided, the `push` registry is also used for pulls.                                                                        |              |                                  |
| **`oci-registry-username`**   | Username configuration used to log against OCI registries.                                                                                       | **true**     | `${{ github.repository_owner }}` |
|                               | Accepts either a single username string (default format) or a JSON object using the same keys as `oci-registry`.                                 |              |                                  |
|                               | JSON example:                                                                                                                                    |              |                                  |
|                               | `{"pull:private":"$\{{ github.repository_owner }}","push":"$\{{ github.repository_owner }}"}`                                                    |              |                                  |
|                               | See <https://github.com/docker/login-action#usage>.                                                                                              |              |                                  |
| **`oci-registry-password`**   | Password or personal access token configuration used to log against OCI registries.                                                              | **true**     | `${{ github.token }}`            |
|                               | Accepts either a single password/token string (default format) or a JSON object using the same keys as `oci-registry`.                           |              |                                  |
|                               | JSON example: `{"pull:private":"$\{{ github.token }}","push":"$\{{ github.token }}"}`                                                            |              |                                  |
|                               | Can be passed in using `secrets.GITHUB_TOKEN`.                                                                                                   |              |                                  |
|                               | See <https://github.com/docker/login-action#usage>.                                                                                              |              |                                  |
| **`repository`**              | Repository name.                                                                                                                                 | **false**    | `${{ github.repository }}`       |
|                               | Example: `my-org/my-repo`.                                                                                                                       |              |                                  |
|                               | See [Docker get-image-metadata action](../get-image-metadata/README.md).                                                                         |              |                                  |
| **`image`**                   | Additional image name.                                                                                                                           | **false**    | -                                |
|                               | Example: `application`.                                                                                                                          |              |                                  |
|                               | See [Docker get-image-metadata action](../get-image-metadata/README.md).                                                                         |              |                                  |
| **`tag`**                     | Force the intended image tag and OCI version. Candidate mode records this destination without publishing it.                                     | **false**    | -                                |
| **`candidate`**               | Publish under a unique temporary tag, preserving normal OCI metadata.                                                                            | **false**    | `false`                          |
|                               | Normal tags are returned as `candidate.destinations` in `built-image` without                                                                    |              |                                  |
|                               | publishing them. The additional `candidate.source` and `candidate.run` fields                                                                    |              |                                  |
|                               | describe the build identity, not successful validation. No promotion or                                                                          |              |                                  |
|                               | automatic cleanup is performed. Consume the returned digest reference.                                                                           |              |                                  |
| **`platform`**                | Platform to build for. Example: `linux/amd64`.                                                                                                   | **true**     | -                                |
|                               | See <https://github.com/docker/build-push-action#inputs>.                                                                                        |              |                                  |
| **`context`**                 | Build's context is the set of files located in the specified PATH or URL.                                                                        | **false**    | `.`                              |
|                               | See <https://github.com/docker/build-push-action#inputs>.                                                                                        |              |                                  |
| **`dockerfile`**              | Location of Dockerfile (defaults to Dockerfile).                                                                                                 | **false**    | `Dockerfile`                     |
|                               | See <https://github.com/docker/build-push-action#inputs>.                                                                                        |              |                                  |
| **`build-args`**              | List of build-time variables.                                                                                                                    | **false**    | -                                |
|                               | See <https://github.com/docker/build-push-action#inputs>.                                                                                        |              |                                  |
| **`target`**                  | Sets the target stage to build.                                                                                                                  | **false**    | -                                |
|                               | See <https://github.com/docker/build-push-action#inputs>.                                                                                        |              |                                  |
| **`secrets`**                 | List of secrets to expose to the build.                                                                                                          | **false**    | -                                |
|                               | See <https://docs.docker.com/build/ci/github-actions/secrets/>.                                                                                  |              |                                  |
| **`secret-envs`**             | List of secret environment variables to expose to the build (e.g., `key=envname, MY_SECRET=MY_ENV_VAR`).                                         | **false**    | -                                |
|                               | See <https://docs.docker.com/build/ci/github-actions/secrets/>.                                                                                  |              |                                  |
| **`cache-type`**              | Cache type. Set to `false` or empty to disable cache entirely.                                                                                   | **false**    | `gha`                            |
|                               | For `gha`, cache restore remains enabled on untrusted default-branch-scoped triggers,                                                            |              |                                  |
|                               | but cache export is skipped automatically because GitHub only grants read-only cache access there.                                               |              |                                  |
|                               | See <https://docs.docker.com/build/cache/backends>.                                                                                              |              |                                  |
| **`buildkitd-config-inline`** | Inline BuildKit daemon configuration.                                                                                                            | **false**    | -                                |
|                               | See <https://github.com/docker/setup-buildx-action#inputs>.                                                                                      |              |                                  |
|                               | Example for insecure registry:                                                                                                                   |              |                                  |
|                               | <!-- textlint-disable --><pre lang="ini">[registry."my-registry.local:5000"]&#13; http = true&#13; insecure = true</pre><!-- textlint-enable --> |              |                                  |
| **`multi-platform`**          | Whether this build participates in a multi-platform image publication.                                                                           | **false**    | `false`                          |
|                               | When true, the image is pushed by digest only so manifests can be assembled later.                                                               |              |                                  |
|                               | When false, the image is pushed with its tags directly.                                                                                          |              |                                  |

<!-- inputs:end -->

<!-- secrets:start -->
<!-- secrets:end -->

<!-- markdownlint-disable MD013 -->

<!-- outputs:start -->

## Outputs

| **Output**        | **Description**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`built-image`** | With `push: false`, the JSON contains the image name, requested platform and exact local Docker image ID.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
|                   | <!-- textlint-disable --><pre lang="json">{&#13; "name": "application",&#13; "platform": "linux/amd64",&#13; "image-id": "sha256:d448c14d606eb2d8d45dc65fdaa15d452c6b9057dfa749c0cff2c774f16f450b"&#13;}</pre><!-- textlint-enable -->                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
|                   | With `push: true`, the JSON contains the registry reference, digest and publication metadata.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
|                   | <!-- textlint-disable --><pre lang="json">{&#13; "name": "application",&#13; "registry": "ghcr.io",&#13; "repository": "my-org/my-repo/application",&#13; "digest": "sha256:d31aa93410434ac9dcfc9179cac2cb1fd4d7c27f11527addc40299c7c675f49d",&#13; "image": "ghcr.io/my-org/my-repo/application@sha256:d31aa93410434ac9dcfc9179cac2cb1fd4d7c27f11527addc40299c7c675f49d",&#13; "tags": [&#13; "pr-63-5222075",&#13; "pr-63"&#13; ],&#13; "annotations": {&#13; "org.opencontainers.image.created": "2021-09-30T14:00:00Z",&#13; "org.opencontainers.image.description": "Application image"&#13; },&#13; "platform": "linux/amd64",&#13; "multi-platform": false&#13;}</pre><!-- textlint-enable --> |

<!-- outputs:end -->

<!-- markdownlint-enable MD013 -->

<!-- examples:start -->
<!-- examples:end -->

<!--
// jscpd:ignore-start
-->

<!-- contributing:start -->

## Contributing

Contributions are welcome! Please see the [contributing guidelines](https://github.com/hoverkraft-tech/ci-github-container/blob/main/CONTRIBUTING.md) for more details.

<!-- contributing:end -->

<!-- security:start -->
<!-- security:end -->

<!-- license:start -->

## License

This project is licensed under the MIT License.

SPDX-License-Identifier: MIT

Copyright © 2026 hoverkraft

For more details, see the [license](http://choosealicense.com/licenses/mit/).

<!-- license:end -->

<!-- generated:start -->

---

This documentation was automatically generated by [CI Dokumentor](https://github.com/hoverkraft-tech/ci-dokumentor).

<!-- generated:end -->

<!--
// jscpd:ignore-end
-->
