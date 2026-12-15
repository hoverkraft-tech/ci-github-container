# Continuous Integration - GitHub - Container

<div align="center">
  <img src=".github/logo.svg" width="60" alt="CI GitHub Container logo" />
</div>

![GitHub Verified Creator](https://img.shields.io/badge/GitHub-Verified%20Creator-4493F8?logo=data:image/svg%2bxml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxNiAxNiIgd2lkdGg9IjE2IiBoZWlnaHQ9IjE2IiBmaWxsPSJyZ2IoNjgsIDE0NywgMjQ4KSI+CiAgPHBhdGggZD0ibTkuNTg1LjUyLjkyOS42OGMuMTUzLjExMi4zMzEuMTg2LjUxOC4yMTVsMS4xMzguMTc1YTIuNjc4IDIuNjc4IDAgMCAxIDIuMjQgMi4yNGwuMTc0IDEuMTM5Yy4wMjkuMTg3LjEwMy4zNjUuMjE1LjUxOGwuNjguOTI4YTIuNjc3IDIuNjc3IDAgMCAxIDAgMy4xN2wtLjY4LjkyOGExLjE3NCAxLjE3NCAwIDAgMC0uMjE1LjUxOGwtLjE3NSAxLjEzOGEyLjY3OCAyLjY3OCAwIDAgMS0yLjI0MSAyLjI0MWwtMS4xMzguMTc1YTEuMTcgMS4xNyAwIDAgMC0uNTE4LjIxNWwtLjkyOC42OGEyLjY3NyAyLjY3NyAwIDAgMS0zLjE3IDBsLS45MjgtLjY4YTEuMTc0IDEuMTc0IDAgMCAwLS41MTgtLjIxNUwzLjgzIDE0LjQxYTIuNjc4IDIuNjc4IDAgMCAxLTIuMjQtMi4yNGwtLjE3NS0xLjEzOGExLjE3IDEuMTcgMCAwIDAtLjIxNS0uNTE4bC0uNjgtLjkyOGEyLjY3NyAyLjY3NyAwIDAgMSAwLTMuMTdsLjY4LS45MjhjLjExMi0uMTUzLjE4Ni0uMzMxLjIxNS0uNTE4bC4xNzUtMS4xNGEyLjY3OCAyLjY3OCAwIDAgMSAyLjI0LTIuMjRsMS4xMzktLjE3NWMuMTg3LS4wMjkuMzY1LS4xMDMuNTE4LS4yMTVsLjkyOC0uNjhhMi42NzcgMi42NzcgMCAwIDEgMy4xNyAwWk03LjMwMyAxLjcyOGwtLjkyNy42OGEyLjY3IDIuNjcgMCAwIDEtMS4xOC40ODlsLTEuMTM3LjE3NGExLjE3OSAxLjE3OSAwIDAgMC0uOTg3Ljk4N2wtLjE3NCAxLjEzNmEyLjY3NyAyLjY3NyAwIDAgMS0uNDg5IDEuMThsLS42OC45MjhhMS4xOCAxLjE4IDAgMCAwIDAgMS4zOTRsLjY4LjkyN2MuMjU2LjM0OC40MjQuNzUzLjQ4OSAxLjE4bC4xNzQgMS4xMzdjLjA3OC41MDkuNDc4LjkwOS45ODcuOTg3bDEuMTM2LjE3NGEyLjY3IDIuNjcgMCAwIDEgMS4xOC40ODlsLjkyOC42OGMuNDE0LjMwNS45NzkuMzA1IDEuMzk0IDBsLjkyNy0uNjhhMi42NyAyLjY3IDAgMCAxIDEuMTgtLjQ4OWwxLjEzNy0uMTc0YTEuMTggMS4xOCAwIDAgMCAuOTg3LS45ODdsLjE3NC0xLjEzNmEyLjY3IDIuNjcgMCAwIDEgLjQ4OS0xLjE4bC42OC0uOTI4YTEuMTc2IDEuMTc2IDAgMCAwIDAtMS4zOTRsLS42OC0uOTI3YTIuNjg2IDIuNjg2IDAgMCAxLS40ODktMS4xOGwtLjE3NC0xLjEzN2ExLjE3OSAxLjE3OSAwIDAgMC0uOTg3LS45ODdsLTEuMTM2LS4xNzRhMi42NzcgMi42NzcgMCAwIDEtMS4xOC0uNDg5bC0uOTI4LS42OGExLjE3NiAxLjE3NiAwIDAgMC0xLjM5NCAwWk0xMS4yOCA2Ljc4bC0zLjc1IDMuNzVhLjc1Ljc1IDAgMCAxLTEuMDYgMEw0LjcyIDguNzhhLjc1MS43NTEgMCAwIDEgLjAxOC0xLjA0Mi43NTEuNzUxIDAgMCAxIDEuMDQyLS4wMThMNyA4Ljk0bDMuMjItMy4yMmEuNzUxLjc1MSAwIDAgMSAxLjA0Mi4wMTguNzUxLjc1MSAwIDAgMSAuMDE4IDEuMDQyWiI+PC9wYXRoPgo8L3N2Zz4K)
[![Continuous Integration](https://github.com/hoverkraft-tech/ci-github-container/actions/workflows/__main-ci.yml/badge.svg)](https://github.com/hoverkraft-tech/ci-github-container/actions/workflows/__main-ci.yml)
[![GitHub tag](https://img.shields.io/github/tag/hoverkraft-tech/ci-github-container?include_prereleases=&sort=semver&color=blue)](https://github.com/hoverkraft-tech/ci-github-container/releases/)
[![License](https://img.shields.io/badge/License-MIT-blue)](#license)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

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

## Actions

### Docker

- [Attest image](actions/docker/attest-image/README.md)
- [Build image](actions/docker/build-image/README.md)
- [Clean images](actions/docker/clean-images/README.md)
- [Create image manifests](actions/docker/create-images-manifests/README.md)
- [Get image metadata](actions/docker/get-image-metadata/README.md)
- [Get image name](actions/docker/get-image-name/README.md)
- [Promote images](actions/docker/promote-images/README.md)
- [Prune pull request image tags](actions/docker/prune-pull-requests-image-tags/README.md)
- [Set up Docker](actions/docker/setup/README.md)
- [Sign images](actions/docker/sign-images/README.md)
- [Test image](actions/docker/test-image/README.md)
- [Verify images](actions/docker/verify-images/README.md)

### Helm

- [Generate chart documentation](actions/helm/generate-docs/README.md)
- [Parse chart URI](actions/helm/parse-chart-uri/README.md)
- [Set up Helm](actions/helm/setup/README.md)
- [Sign chart](actions/helm/sign-chart/README.md)
- [Update chart values](actions/helm/update-chart-values/README.md)
- [Prepare chart](actions/helm/prepare-chart/README.md)
- [Lint chart](actions/helm/lint-chart/README.md)
- [Prepare a chart release](actions/helm/prepare-release/README.md)
- [Release chart](actions/helm/release-chart/README.md)
- [Test chart](actions/helm/test-chart/README.md)

## Reusable workflows

- [Docker build images](.github/workflows/docker-build-images.md)
- [Docker promote images](.github/workflows/docker-promote-images.md)
- [Helm chart CI](.github/workflows/helm-chart-ci.md)
- [Prepare a chart release](.github/workflows/prepare-chart-release.md)
- [Helm chart release](.github/workflows/helm-chart-release.md)
- [Prune pull request image tags](.github/workflows/prune-pull-requests-images-tags.md)

See the [documentation index](docs/README.md) for additional guides.

## Contributing

See the [contributing guidelines](CONTRIBUTING.md) and
[development guide](docs/development/action-distributions.md).

## License

[MIT](LICENSE). Copyright [Hoverkraft](https://hoverkraft.cloud).
