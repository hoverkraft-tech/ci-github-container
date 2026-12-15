<!-- header:start -->

# Continuous Integration - GitHub - Container

<div align="center">
  <img src=".github/logo.svg" width="60px" align="center" alt="hoverkraft-tech/ci-github-container" />
</div>

---

<!-- header:end -->

[![Continuous Integration](https://github.com/hoverkraft-tech/ci-github-container/actions/workflows/__main-ci.yml/badge.svg)](https://github.com/hoverkraft-tech/ci-github-container/actions/workflows/__main-ci.yml)

<!-- badges:start -->

[![Release](https://img.shields.io/github/v/release/hoverkraft-tech/ci-github-container)](https://github.com/hoverkraft-tech/ci-github-container/releases)
[![License](https://img.shields.io/github/license/hoverkraft-tech/ci-github-container)](http://choosealicense.com/licenses/mit/)
[![Stars](https://img.shields.io/github/stars/hoverkraft-tech/ci-github-container?style=social)](https://img.shields.io/github/stars/hoverkraft-tech/ci-github-container?style=social)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](https://github.com/hoverkraft-tech/ci-github-container/blob/main/CONTRIBUTING.md)
![GitHub Verified Creator](https://img.shields.io/badge/GitHub-Verified%20Creator-4493F8?logo=data:image/svg%2bxml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxNiAxNiIgd2lkdGg9IjE2IiBoZWlnaHQ9IjE2IiBmaWxsPSJyZ2IoNjgsIDE0NywgMjQ4KSI+CiAgPHBhdGggZD0ibTkuNTg1LjUyLjkyOS42OGMuMTUzLjExMi4zMzEuMTg2LjUxOC4yMTVsMS4xMzguMTc1YTIuNjc4IDIuNjc4IDAgMCAxIDIuMjQgMi4yNGwuMTc0IDEuMTM5Yy4wMjkuMTg3LjEwMy4zNjUuMjE1LjUxOGwuNjguOTI4YTIuNjc3IDIuNjc3IDAgMCAxIDAgMy4xN2wtLjY4LjkyOGExLjE3NCAxLjE3NCAwIDAgMC0uMjE1LjUxOGwtLjE3NSAxLjEzOGEyLjY3OCAyLjY3OCAwIDAgMS0yLjI0MSAyLjI0MWwtMS4xMzguMTc1YTEuMTcgMS4xNyAwIDAgMC0uNTE4LjIxNWwtLjkyOC42OGEyLjY3NyAyLjY3NyAwIDAgMS0zLjE3IDBsLS45MjgtLjY4YTEuMTc0IDEuMTc0IDAgMCAwLS41MTgtLjIxNUwzLjgzIDE0LjQxYTIuNjc4IDIuNjc4IDAgMCAxLTIuMjQtMi4yNGwtLjE3NS0xLjEzOGExLjE3IDEuMTcgMCAwIDAtLjIxNS0uNTE4bC0uNjgtLjkyOGEyLjY3NyAyLjY3NyAwIDAgMSAwLTMuMTdsLjY4LS45MjhjLjExMi0uMTUzLjE4Ni0uMzMxLjIxNS0uNTE4bC4xNzUtMS4xNGEyLjY3OCAyLjY3OCAwIDAgMSAyLjI0LTIuMjRsMS4xMzktLjE3NWMuMTg3LS4wMjkuMzY1LS4xMDMuNTE4LS4yMTVsLjkyOC0uNjhhMi42NzcgMi42NzcgMCAwIDEgMy4xNyAwWk03LjMwMyAxLjcyOGwtLjkyNy42OGEyLjY3IDIuNjcgMCAwIDEtMS4xOC40ODlsLTEuMTM3LjE3NGExLjE3OSAxLjE3OSAwIDAgMC0uOTg3Ljk4N2wtLjE3NCAxLjEzNmEyLjY3NyAyLjY3NyAwIDAgMS0uNDg5IDEuMThsLS42OC45MjhhMS4xOCAxLjE4IDAgMCAwIDAgMS4zOTRsLjY4LjkyN2MuMjU2LjM0OC40MjQuNzUzLjQ4OSAxLjE4bC4xNzQgMS4xMzdjLjA3OC41MDkuNDc4LjkwOS45ODcuOTg3bDEuMTM2LjE3NGEyLjY3IDIuNjcgMCAwIDEgMS4xOC40ODlsLjkyOC42OGMuNDE0LjMwNS45NzkuMzA1IDEuMzk0IDBsLjkyNy0uNjhhMi42NyAyLjY3IDAgMCAxIDEuMTgtLjQ4OWwxLjEzNy0uMTc0YTEuMTggMS4xOCAwIDAgMCAuOTg3LS45ODdsLjE3NC0xLjEzNmEyLjY3IDIuNjcgMCAwIDEgLjQ4OS0xLjE4bC42OC0uOTI4YTEuMTc2IDEuMTc2IDAgMCAwIDAtMS4zOTRsLS42OC0uOTI3YTIuNjg2IDIuNjg2IDAgMCAxLS40ODktMS4xOGwtLjE3NC0xLjEzN2ExLjE3OSAxLjE3OSAwIDAgMC0uOTg3LS45ODdsLTEuMTM2LS4xNzRhMi42NzcgMi42NzcgMCAwIDEtMS4xOC0uNDg5bC0uOTI4LS42OGExLjE3NiAxLjE3NiAwIDAgMC0xLjM5NCAwWk0xMS4yOCA2Ljc4bC0zLjc1IDMuNzVhLjc1Ljc1IDAgMCAxLTEuMDYgMEw0LjcyIDguNzhhLjc1MS43NTEgMCAwIDEgLjAxOC0xLjA0Mi43NTEuNzUxIDAgMCAxIDEuMDQyLS4wMThMNyA4Ljk0bDMuMjItMy4yMmEuNzUxLjc1MSAwIDAgMSAxLjA0Mi4wMTguNzUxLjc1MSAwIDAgMSAuMDE4IDEuMDQyWiI+PC9wYXRoPgo8L3N2Zz4K)

<!-- badges:end -->

## Overview

[Build Docker images](.github/workflows/docker-build-images.md),
[test them](actions/docker/test-image/README.md) and
[promote the tested digests](.github/workflows/docker-promote-images.md).
For Kubernetes projects, start with [Helm chart CI](.github/workflows/helm-chart-ci.md).

## Prerequisites

Use GitHub.com and a runner that supports same-repository `$/` references.
Pin external actions and workflows to a reviewed commit SHA.

Use a Linux runner with Docker for image builds and tests. Supply registry
credentials for publication and cluster access for Helm installation tests.

<!-- actions:start -->

## Actions

### Docker

| Action                                                                                                         | Description                                                                                          |
| -------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| [Docker - Attest image](actions/docker/attest-image/README.md)                                                 | Action to generate build provenance attestations for OCI images.                                     |
| [Docker - Build image](actions/docker/build-image/README.md)                                                   | Build a single-platform image with Docker Buildx.                                                    |
| [Docker - Clean images](actions/docker/clean-images/README.md)                                                 | Action to clean up container images from GitHub Container Registry (ghcr.io).                        |
| [Docker - Create images manifests](actions/docker/create-images-manifests/README.md)                           | Action to create built images manifests.                                                             |
| [Get image metadata](actions/docker/get-image-metadata/README.md)                                              | Action to retrieve required metadata to build Docker image.                                          |
| [Get image name](actions/docker/get-image-name/README.md)                                                      | Action to forge the name of a given image including registry, repository and given input image name. |
| [Docker - Promote images](actions/docker/promote-images/README.md)                                             | Implementation of the Docker promote images workflow.                                                |
| [Prune pull requests image tags from GitHub Packages](actions/docker/prune-pull-requests-image-tags/README.md) | Action to prune existing package versions related to closed pull requests.                           |
| [Docker - Setup](actions/docker/setup/README.md)                                                               | Shared action to configure Docker tooling and OCI registry authentication.                           |
| [Docker - Sign images](actions/docker/sign-images/README.md)                                                   | Action to sign OCI images.                                                                           |
| [Docker - Test Image](actions/docker/test-image/README.md)                                                     | Test one immutable image with a native Testcontainers/Node or Goss suite.                            |
| [Docker - Verify images](actions/docker/verify-images/README.md)                                               | Verify existing keyless Cosign signatures on digest-qualified OCI images or Helm charts.             |

### Helm

| Action                                                                      | Description                                                                                      |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| [Helm - Generate Chart Documentation](actions/helm/generate-docs/README.md) | Action to generate documentation for a Helm chart.                                               |
| [Lint Helm Chart](actions/helm/lint-chart/README.md)                        | Validate one prepared Helm chart archive and its expected SHA-256 checksum.                      |
| [Parse chart URI](actions/helm/parse-chart-uri/README.md)                   | Extracts the chart URI parts from a given chart URI.                                             |
| [Prepare Helm Chart](actions/helm/prepare-chart/README.md)                  | Finalize and package one root Helm chart with its local dependencies.                            |
| [Prepare Helm release](actions/helm/prepare-release/README.md)              | Commit chart versions on the default branch and dispatch the caller at an immutable release tag. |
| [Release Helm Chart](actions/helm/release-chart/README.md)                  | Publish one prepared Helm chart archive to an OCI registry.                                      |
| [Helm - Setup](actions/helm/setup/README.md)                                | Ensure Helm is available, optionally with chart-testing, Yamale and yamllint.                    |
| [Sign Helm Chart](actions/helm/sign-chart/README.md)                        | Action to sign OCI Helm charts.                                                                  |
| [Test Helm Chart](actions/helm/test-chart/README.md)                        | Install one prepared Helm chart in a fresh kind cluster and run its Helm tests.                  |
| [Update chart values](actions/helm/update-chart-values/README.md)           | Updates Helm chart values files before release.                                                  |

<!-- actions:end -->

<!-- workflows:start -->

## Reusable workflows

| Workflow                                                                                | Description                                                                                 |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| [Docker build images](.github/workflows/docker-build-images.md)                         | Workflow to build multiple Docker images.                                                   |
| [Docker promote images](.github/workflows/docker-promote-images.md)                     | Promote candidate digests after successful validation, without rebuilding images.           |
| [Helm chart CI](.github/workflows/helm-chart-ci.md)                                     | Prepare, lint and install one root Helm chart on a single runner.                           |
| [Helm chart release](.github/workflows/helm-chart-release.md)                           | Validate and publish the same prepared Helm chart archive.                                  |
| [Prepare Helm Chart Release](.github/workflows/prepare-chart-release.md)                | Prepare committed Helm versions for a manual or scheduled release.                          |
| [Prune pull requests images tags](.github/workflows/prune-pull-requests-images-tags.md) | Workflow to prune closed pull request image tags for organization- and user-owned packages. |

<!-- workflows:end -->

See the [documentation index](docs/README.md) for additional guides or the
[development guide](docs/development/action-distributions.md) for local checks.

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

Copyright © 2026 hoverkraft-tech

For more details, see the [license](http://choosealicense.com/licenses/mit/).

<!-- license:end -->
