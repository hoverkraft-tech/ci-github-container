GIT_COMMON_DIR := $(shell git rev-parse --path-format=absolute --git-common-dir)

SHELL := /bin/bash
.DEFAULT_GOAL := help
.PHONY: help lint lint-fix test-build-application test-ct-install setup test build check-distributions deps-audit ci

ACTION_PACKAGES := $(sort $(patsubst %/package.json,%,$(shell find actions -name node_modules -prune -o -name dist -prune -o -name package.json -print)))

help: ## Display help
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-30s\033[0m %s\n", $$1, $$2}'

lint: ## Execute linting
	$(call run_linter,)

lint-fix: ## Execute linting and fix
	$(call run_linter, \
		-e FIX_SPELL_CODESPELL=true \
		-e FIX_MARKDOWN=true \
		-e FIX_MARKDOWN_PRETTIER=true \
		-e FIX_NATURAL_LANGUAGE=true \
		-e FIX_SHELL_SHFMT=true \
		-e FIX_BIOME_LINT=true \
		-e FIX_BIOME_FORMAT=true \
	)

test-build-application: ## Build the test application image
	@docker buildx build \
		--push --platform linux/amd64,linux/arm64 \
		--target prod \
		-t ghcr.io/hoverkraft-tech/ci-github-container/application-test:0.1.0 ./tests/application

test-ct-install: ## Run ct install to install the test application
	@set -eu; \
	for command in ct helm kind kubectl docker; do \
		if ! command -v "$$command" >/dev/null 2>&1; then \
			echo "Error: '$$command' is required for Kind-based chart install tests"; \
			exit 1; \
		fi; \
	done; \
	KIND_CLUSTER="test-chart-$$(date +%s)"; \
	NAMESPACE="test-chart-$$(date +%s)"; \
	APP_IMAGE="ghcr.io/hoverkraft-tech/ci-github-container/application-test:0.1.0"; \
	trap 'exit_code=$$?; kubectl delete namespace "$$NAMESPACE" --ignore-not-found >/dev/null 2>&1 || true; if [ "$${TEST_CT_KEEP_KIND:-0}" != "1" ]; then kind delete cluster --name "$$KIND_CLUSTER" >/dev/null 2>&1 || true; else echo "Keeping Kind cluster $$KIND_CLUSTER for debugging"; fi; exit $$exit_code' EXIT; \
	echo "Building test image $$APP_IMAGE..."; \
	DOCKER_BUILDKIT=1 docker build --target prod --file tests/application/Dockerfile --tag "$$APP_IMAGE" tests/application; \
	echo "Creating Kind cluster '$$KIND_CLUSTER'..."; \
	kind create cluster --name "$$KIND_CLUSTER" >/dev/null; \
	echo "Loading image into Kind cluster..."; \
	kind load docker-image --name "$$KIND_CLUSTER" "$$APP_IMAGE" >/dev/null; \
	kubectl config use-context "kind-$$KIND_CLUSTER" >/dev/null; \
	kubectl create namespace "$$NAMESPACE" >/dev/null; \
	echo "Running ct install..."; \
	helm repo remove valkey-io >/dev/null 2>&1 || true; \
	ct install --config ct.yaml --namespace "$$NAMESPACE" --helm-extra-set-args "--set=namespace=$$NAMESPACE,image.registry=ghcr.io,image.repository=hoverkraft-tech/ci-github-container/application-test,image.tag=0.1.0,image.digest=,image.pullPolicy=IfNotPresent,application.healthCheckPath=/health/check"

setup: ## Install locked action development dependencies
	$(call run_npm_for_packages,ci --ignore-scripts --no-audit --no-fund)

test: ## Run action source tests
	$(call run_npm_for_packages,test)

build: ## Rebuild action distributions where present
	$(call run_npm_for_packages,run --if-present build)

check-distributions: build ## Verify committed distributions match their source
	@set -eu; changes="$$(git status --porcelain --untracked-files=all -- ':(glob)actions/**/dist/**')"; \
	if [ -n "$$changes" ]; then \
		printf '%s\n' "$$changes"; \
		echo 'Run make build and commit the generated distributions.' >&2; \
		exit 1; \
	fi

deps-audit: ## Check action dependencies without changing lockfiles
	$(call run_npm_for_packages,audit)

ci: ## Install dependencies and run checks without applying fixes
	$(MAKE) setup
	$(MAKE) test
	$(MAKE) check-distributions
	$(MAKE) lint

define run_linter
	DEFAULT_WORKSPACE="$(CURDIR)"; \
	LINTER_IMAGE="ci-github-container-linter:local"; \
	VOLUME="$$DEFAULT_WORKSPACE:$$DEFAULT_WORKSPACE"; \
	DEFAULT_BRANCH="$$(git -C "$$DEFAULT_WORKSPACE" rev-parse --abbrev-ref HEAD)"; \
	docker build --platform=linux/amd64 --build-arg UID=$(shell id -u) --build-arg GID=$(shell id -g) --tag $$LINTER_IMAGE .; \
	docker run \
		-v "$(GIT_COMMON_DIR):$(GIT_COMMON_DIR):ro" \
		--platform=linux/amd64 \
		-v $$VOLUME \
		--rm \
		-e RUN_LOCAL=true \
		-e IGNORE_GITIGNORED_FILES=true \
		-e USE_FIND_ALGORITHM=false \
		-e DEFAULT_WORKSPACE="$$DEFAULT_WORKSPACE" \
		-e DEFAULT_BRANCH="$$DEFAULT_BRANCH" \
		-e FILTER_REGEX_INCLUDE="$(filter-out $@,$(MAKECMDGOALS))" \
		$(1) \
		$$LINTER_IMAGE
endef

#############################
# Argument fix workaround
#############################
ifneq ($(filter lint lint-fix,$(firstword $(MAKECMDGOALS))),)
%:
	@:
endif

define run_npm_for_packages
	@set -eu; \
	for directory in $(ACTION_PACKAGES); do \
		npm --prefix "$$directory" $(1); \
	done
endef
