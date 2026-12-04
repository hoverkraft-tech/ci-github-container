<!-- header:start -->

# ![Icon](data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyIiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGNsYXNzPSJmZWF0aGVyIGZlYXRoZXItcGFja2FnZSIgY29sb3I9ImJsdWUiPjxsaW5lIHgxPSIxNi41IiB5MT0iOS40IiB4Mj0iNy41IiB5Mj0iNC4yMSI+PC9saW5lPjxwYXRoIGQ9Ik0yMSAxNlY4YTIgMiAwIDAgMC0xLTEuNzNsLTctNGEyIDIgMCAwIDAtMiAwbC03IDRBMiAyIDAgMCAwIDMgOHY4YTIgMiAwIDAgMCAxIDEuNzNsNyA0YTIgMiAwIDAgMCAyIDBsNy00QTIgMiAwIDAgMCAyMSAxNnoiPjwvcGF0aD48cG9seWxpbmUgcG9pbnRzPSIzLjI3IDYuOTYgMTIgMTIuMDEgMjAuNzMgNi45NiI+PC9wb2x5bGluZT48bGluZSB4MT0iMTIiIHkxPSIyMi4wOCIgeDI9IjEyIiB5Mj0iMTIiPjwvbGluZT48L3N2Zz4=) GitHub Action: Docker - Setup

<!-- header:end -->
<!-- badges:start -->

[![Marketplace](https://img.shields.io/badge/Marketplace-docker------setup-blue?logo=github-actions)](https://github.com/marketplace/actions/docker---setup)
[![Release](https://img.shields.io/github/v/release/hoverkraft-tech/ci-github-container)](https://github.com/hoverkraft-tech/ci-github-container/releases)
[![Stars](https://img.shields.io/github/stars/hoverkraft-tech/ci-github-container?style=social)](https://img.shields.io/github/stars/hoverkraft-tech/ci-github-container?style=social)

<!-- badges:end -->
<!-- overview:start -->

## Overview

Shared action to configure Docker tooling and OCI registry authentication.

<!-- overview:end -->
<!-- usage:start -->

## Usage

````yaml
- uses: hoverkraft-tech/ci-github-container/actions/docker/setup@f56f64c8fe5bd66a5e1b59d591d2babdc6b00f16 # feat/unified-ci-reports
  with:
    # OCI registry configuration used to pull, push and cache images.
    # Set empty to configure Docker tooling without registry authentication.
    # Accepts either a registry hostname string (default format) or a JSON object.
    # JSON example: `{"pull":"docker.io","pull:private":"ghcr.io","push":"ghcr.io"}`
    #
    # This input is required.
    # Default: `ghcr.io`
    oci-registry: ghcr.io

    # Username configuration used to log against OCI registries.
    # Accepts either a single username string (default format) or a JSON object using the same keys as `oci-registry`.
    oci-registry-username: ""

    # Password or personal access token configuration used to log against OCI registries.
    # Accepts either a single password/token string (default format) or a JSON object using the same keys as `oci-registry`.
    oci-registry-password: ""

    # Inline BuildKit daemon configuration for the `docker-container` driver; ignored with `docker`.
    # See https://github.com/docker/setup-buildx-action#inputs.
    # Example for insecure registry:
    # ```ini
    # [registry."my-registry.local:5000"]
    # http = true
    # insecure = true
    # ```
    buildkitd-config-inline: ""

    # Optional built images payload used to resolve manifest publication registries.
    # When provided, registry authentication targets are inferred from the built image data.
    built-images: ""

    # Whether to enforce the configured Docker client and daemon versions.
    # Set this and `setup-buildx` to `false` for registry authentication only.
    # When disabled, reuse an existing Docker CLI without contacting its daemon.
    # If the CLI is missing, install the configured Docker version so authentication remains available.
    #
    # Default: `true`
    setup-docker: true

    # Whether to install and configure Docker Buildx.
    #
    # Default: `true`
    setup-buildx: true

    # Buildx driver: `docker-container` (default) or `docker`.
    # Use `docker` to reuse the Docker daemon's builder without pulling or starting a BuildKit container.
    # The Buildx version remains managed by this action. Ignored when `setup-buildx` is `false`.
    #
    # Default: `docker-container`
    buildx-driver: docker-container

    # Required Docker version. The action installs it when the active Docker client or daemon reports a different version.
    # When `DOCKER_HOST` is set, the Docker daemon is managed outside of the runner (e.g. a Docker-in-Docker sidecar) and is kept as is.
    #
    # Default: `29.7.2`
    docker-version: 29.7.2

    # Buildx version used by docker/setup-buildx-action.
    #
    # Default: `v0.39.1`
    buildx-version: v0.39.1

    # BuildKit image used by the `docker-container` driver; ignored with `docker`.
    #
    # Default: `moby/buildkit:v0.35.1`
    buildkit-image: moby/buildkit:v0.35.1
````

<!-- usage:end -->
<!-- inputs:start -->

## Inputs

| **Input**                     | **Description**                                                                                                                                  | **Required** | **Default**             |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------ | ----------------------- |
| **`oci-registry`**            | OCI registry configuration used to pull, push and cache images.                                                                                  | **true**     | `ghcr.io`               |
|                               | Set empty to configure Docker tooling without registry authentication.                                                                           |              |                         |
|                               | Accepts either a registry hostname string (default format) or a JSON object.                                                                     |              |                         |
|                               | JSON example: `{"pull":"docker.io","pull:private":"ghcr.io","push":"ghcr.io"}`                                                                   |              |                         |
| **`oci-registry-username`**   | Username configuration used to log against OCI registries.                                                                                       | **false**    | -                       |
|                               | Accepts either a single username string (default format) or a JSON object using the same keys as `oci-registry`.                                 |              |                         |
| **`oci-registry-password`**   | Password or personal access token configuration used to log against OCI registries.                                                              | **false**    | -                       |
|                               | Accepts either a single password/token string (default format) or a JSON object using the same keys as `oci-registry`.                           |              |                         |
| **`buildkitd-config-inline`** | Inline BuildKit daemon configuration for the `docker-container` driver; ignored with `docker`.                                                   | **false**    | -                       |
|                               | See <https://github.com/docker/setup-buildx-action#inputs>.                                                                                      |              |                         |
|                               | Example for insecure registry:                                                                                                                   |              |                         |
|                               | <!-- textlint-disable --><pre lang="ini">[registry."my-registry.local:5000"]&#13; http = true&#13; insecure = true</pre><!-- textlint-enable --> |              |                         |
| **`built-images`**            | Optional built images payload used to resolve manifest publication registries.                                                                   | **false**    | -                       |
|                               | When provided, registry authentication targets are inferred from the built image data.                                                           |              |                         |
| **`setup-docker`**            | Whether to enforce the configured Docker client and daemon versions.                                                                             | **false**    | `true`                  |
|                               | Set this and `setup-buildx` to `false` for registry authentication only.                                                                         |              |                         |
|                               | When disabled, reuse an existing Docker CLI without contacting its daemon.                                                                       |              |                         |
|                               | If the CLI is missing, install the configured Docker version so authentication remains available.                                                |              |                         |
| **`setup-buildx`**            | Whether to install and configure Docker Buildx.                                                                                                  | **false**    | `true`                  |
| **`buildx-driver`**           | Buildx driver: `docker-container` (default) or `docker`.                                                                                         | **false**    | `docker-container`      |
|                               | Use `docker` to reuse the Docker daemon's builder without pulling or starting a BuildKit container.                                              |              |                         |
|                               | The Buildx version remains managed by this action. Ignored when `setup-buildx` is `false`.                                                       |              |                         |
| **`docker-version`**          | Required Docker version. The action installs it when the active Docker client or daemon reports a different version.                             | **false**    | `29.7.2`                |
|                               | When `DOCKER_HOST` is set, the Docker daemon is managed outside of the runner (e.g. a Docker-in-Docker sidecar) and is kept as is.               |              |                         |
| **`buildx-version`**          | Buildx version used by docker/setup-buildx-action.                                                                                               | **false**    | `v0.39.1`               |
| **`buildkit-image`**          | BuildKit image used by the `docker-container` driver; ignored with `docker`.                                                                     | **false**    | `moby/buildkit:v0.35.1` |

<!-- inputs:end -->

### Multiple registries

The default single-registry format still works:

```yaml
oci-registry: ghcr.io
oci-registry-username: ${{ github.repository_owner }}
oci-registry-password: ${{ github.token }}
```

To configure distinct pull, push and cache registries, pass JSON objects:

```yaml
oci-registry: |
  {"pull":"docker.io","pull:private":"ghcr.io","push":"ghcr.io"}
oci-registry-username: |
  {"pull:private":"${{ github.repository_owner }}","push":"${{ github.repository_owner }}"}
oci-registry-password: |
  {"pull:private":"${{ github.token }}","push":"${{ github.token }}"}
```

Registry credentials are resolved by role using the same keys as `oci-registry`.
`pull` is the default pull registry, while `pull:<name>` can be repeated for additional pull registries.
When no pull registry is provided, the push registry is also used for pulls.
Optional pull registries without credentials are skipped, which is useful for public registries such as Docker Hub.

<!-- secrets:start -->
<!-- secrets:end -->

<!-- outputs:start -->

## Outputs

| **Output**            | **Description**                                               |
| --------------------- | ------------------------------------------------------------- |
| **`push-registry`**   | Registry used for published images/manifests.                 |
| **`cache-registry`**  | Registry used for registry-backed build cache.                |
| **`pull-registries`** | JSON array of registries used to pull base images.            |
| **`buildx-name`**     | Docker Buildx builder name. Empty when setup-buildx is false. |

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
