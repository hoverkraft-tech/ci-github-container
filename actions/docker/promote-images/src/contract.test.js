import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { candidate, claim, context, digest } from "../test/fixtures.js";
import { promotionContract } from "./contract.js";

describe("promotionContract.builder", () => {
	for (const actionRepository of [
		"builders/automation",
		"Other-Org/container.ci",
	]) {
		it(`uses the default workflow from ${actionRepository}`, () => {
			// Arrange
			const workflow = `${actionRepository}/.github/workflows/docker-build-images.yml`;

			// Act
			const builder = promotionContract.builder("", actionRepository);

			// Assert
			const identity = new RegExp(builder.identityRegexp);
			assert.equal(builder.workflow, workflow);
			assert.match(`https://github.com/${workflow}@main`, identity);
			assert.doesNotMatch(
				"https://github.com/example/application/.github/workflows/docker-build-images.yml@main",
				identity,
			);
		});
	}

	for (const repository of ["fork/container", ""]) {
		it(`prefers an explicit workflow when the action repository is ${JSON.stringify(repository)}`, () => {
			// Arrange
			const workflow = "separate/builders/.github/workflows/build.yml";

			// Act
			const builder = promotionContract.builder(workflow, repository);

			// Assert
			assert.equal(builder.workflow, workflow);
			assert.match(
				`https://github.com/${workflow}@main`,
				new RegExp(builder.identityRegexp),
			);
		});
	}

	for (const actionRepository of [
		undefined,
		"",
		"owner",
		"owner/repo@main",
		"owner/repo/subdir",
	]) {
		it(`requires an explicit workflow for repository ${JSON.stringify(actionRepository)}`, () => {
			// Arrange
			const workflow = "";

			// Act
			const discover = () =>
				promotionContract.builder(workflow, actionRepository);

			// Assert
			assert.throws(discover, /build-workflow must/);
		});
	}

	for (const workflow of [
		"builders/automation/.github/workflows/build-images.yml",
		"Other-Org/container.ci/.github/workflows/build.v2.yaml",
	]) {
		it(`trusts only the exact workflow path ${workflow} with a ref`, () => {
			// Arrange
			const url = `https://github.com/${workflow}`;

			// Act
			const { identityRegexp } = promotionContract.builder(workflow);

			// Assert
			const identity = new RegExp(identityRegexp);
			assert.match(`${url}@refs/heads/main`, identity);
			assert.match(`${url}@${context.sha}`, identity);
			assert.doesNotMatch(
				`https://github.com/untrusted/${workflow}@main`,
				identity,
			);
			assert.doesNotMatch(
				`https://github.com/${workflow.replaceAll(".", "x")}@main`,
				identity,
			);
			assert.doesNotMatch(`${url}.other@main`, identity);
			assert.doesNotMatch(`${url}@`, identity);
		});
	}
});

describe("promotionContract.collect", () => {
	function results(images = { backend: candidate() }) {
		return {
			build: {
				result: "success",
				outputs: { "built-images": JSON.stringify(images) },
			},
			test: {
				result: "success",
				outputs: { "validated-images": JSON.stringify(images) },
			},
			lint: { result: "success", outputs: {} },
		};
	}

	function reusableWorkflow(checks, result = "success") {
		return JSON.stringify({
			validate: { result, outputs: { "job-results": JSON.stringify(checks) } },
		});
	}

	it("accepts matching evidence from multiple validation jobs", () => {
		// Arrange
		const checks = results();
		checks.chart = structuredClone(checks.test);

		// Act
		const images = promotionContract.collect(JSON.stringify(checks));

		// Assert
		assert.deepEqual(images, { backend: candidate() });
	});

	it("collects candidates from a successful reusable workflow", () => {
		// Arrange
		const jobs = reusableWorkflow(results());

		// Act
		const images = promotionContract.collect(jobs);

		// Assert
		assert.deepEqual(images, { backend: candidate() });
	});

	it("rejects a failed reusable workflow even when all nested jobs passed", () => {
		// Arrange
		const jobs = reusableWorkflow(results(), "failure");

		// Act
		const collect = () => promotionContract.collect(jobs);

		// Assert
		assert.throws(collect, /validate did not succeed/);
	});

	it("identifies a skipped job inside a successful reusable workflow", () => {
		// Arrange
		const checks = results();
		checks.lint.result = "skipped";
		const jobs = reusableWorkflow(checks);

		// Act
		const collect = () => promotionContract.collect(jobs);

		// Assert
		assert.throws(collect, /validate\.lint did not succeed/);
	});

	for (const result of ["failure", "cancelled", "skipped", "", undefined]) {
		it(`rejects a required job with result ${JSON.stringify(result)}`, () => {
			// Arrange
			const checks = results();
			checks.lint.result = result;

			// Act
			const collect = () => promotionContract.collect(JSON.stringify(checks));

			// Assert
			assert.throws(collect, /lint did not succeed/);
		});
	}

	const { build, test } = results();
	const differentDigest = candidate("backend", `sha256:${"b".repeat(64)}`);
	const differentTags = candidate();
	differentTags.candidate.destinations.pop();
	const mismatch = /Validated images must exactly match/;
	for (const [name, jobs, error] of [
		["missing producer", { test }, /Include the candidate build/],
		["missing validator", { build }, mismatch],
		[
			"missing image evidence",
			{ build, test: results({}).test },
			/validated-images must not be empty/,
		],
		[
			"different validated digest",
			{ build, test: results({ backend: differentDigest }).test },
			mismatch,
		],
		[
			"conflicting validators",
			{ build, test, chart: results({ backend: differentDigest }).test },
			/Conflicting validated-images for backend/,
		],
		[
			"different destinations",
			{ build, test: results({ backend: differentTags }).test },
			mismatch,
		],
		[
			"self-validation",
			{
				build: {
					result: "success",
					outputs: { ...build.outputs, ...test.outputs },
				},
			},
			/separate jobs/,
		],
		[
			"extra validation",
			{
				build,
				test: results({ backend: candidate(), extra: candidate() }).test,
			},
			mismatch,
		],
	]) {
		it(`rejects ${name}`, () => {
			// Arrange
			const input = JSON.stringify(jobs);

			// Act
			const collect = () => promotionContract.collect(input);

			// Assert
			assert.throws(collect, error);
		});
	}

	for (const value of [null, [], {}, "not JSON"]) {
		it(`rejects invalid checks ${JSON.stringify(value)}`, () => {
			// Arrange
			const input = typeof value === "string" ? value : JSON.stringify(value);

			// Act
			const collect = () => promotionContract.collect(input);

			// Assert
			assert.throws(
				collect,
				typeof value === "string" ? SyntaxError : /checks must/,
			);
		});
	}
});

describe("promotionContract.validate", () => {
	const options = {
		registry: "ghcr.io",
		repository: "example/application",
		context,
		runId: "20",
		attempt: "1",
		repositoryId: "10",
	};
	const image = candidate();
	const { source, run, destinations } = image.candidate;

	for (const [name, overrides, error] of [
		[
			"unauthorized registry",
			{ registry: "untrusted.example" },
			/Unauthorized registry/,
		],
		[
			"unauthorized repository",
			{ repository: "other/application/backend" },
			/Unauthorized image repository/,
		],
		[
			"missing candidate",
			{ candidate: undefined },
			/candidate must be an object/,
		],
		[
			"digest mismatch",
			{ digest: `sha256:${"b".repeat(64)}` },
			/does not match its digest/,
		],
		["invalid digest", { digest: "sha256:invalid" }, /Invalid image digest/],
		[
			"tag from another attempt",
			{ tags: [image.tags[0].replace("-20-1-", "-20-2-")] },
			/Invalid candidate tag/,
		],
	]) {
		it(`rejects ${name}`, () => {
			// Arrange
			const images = { backend: { ...image, ...overrides } };

			// Act
			const validate = () => promotionContract.validate(images, options);

			// Assert
			assert.throws(validate, error);
		});
	}

	for (const [name, overrides, error] of [
		[
			"cross-repository destination",
			{ destinations: ["ghcr.io/other/app:main"] },
			/stay in the image repository/,
		],
		["empty destinations", { destinations: [] }, /Missing destinations/],
		[
			"duplicate destinations",
			{ destinations: [...destinations, destinations[0]] },
			/Duplicate destination/,
		],
		[
			"candidate destination",
			{ destinations: [`ghcr.io/${image.repository}:candidate-other`] },
			/Invalid consumer tag/,
		],
		[
			"malformed destination",
			{ destinations: [`ghcr.io/${image.repository}:main;echo`] },
			/Invalid consumer tag/,
		],
		["stale run", { run: { ...run, id: "19" } }, /Stale candidate run/],
		["stale attempt", { run: { ...run, attempt: "2" } }, /Stale candidate run/],
		[
			"stale source",
			{ source: { ...source, revision: "b".repeat(40) } },
			/Stale candidate source/,
		],
		[
			"different source repository",
			{ source: { ...source, repository: "other/repo" } },
			/Stale candidate source/,
		],
	]) {
		it(`rejects ${name}`, () => {
			// Arrange
			const backend = candidate();
			Object.assign(backend.candidate, overrides);

			// Act
			const validate = () => promotionContract.validate({ backend }, options);

			// Assert
			assert.throws(validate, error);
		});
	}

	for (const tag of ["pr-42", "main", "v1.2.3", "1.2.3"]) {
		it(`accepts the same-repository tag ${tag}`, () => {
			// Arrange
			const backend = candidate();
			backend.candidate.destinations = [`ghcr.io/${backend.repository}:${tag}`];

			// Act
			const validated = promotionContract.validate({ backend }, options);

			// Assert
			assert.deepEqual(validated, { backend });
		});
	}
});

describe("promotionContract.rejectSuperseded", () => {
	it("ignores newer disjoint claims and older overlapping claims", () => {
		// Arrange
		const current = claim();
		const records = [
			{
				payload: claim({
					runId: "30",
					createdAt: "2026-11-12T11:00:00Z",
					destinations: { "ghcr.io/example/application/other:main": digest },
				}),
			},
			{ payload: claim({ runId: "19", createdAt: "2026-11-12T09:00:00Z" }) },
		];

		// Act
		const check = () => promotionContract.rejectSuperseded(current, records);

		// Assert
		assert.doesNotThrow(check);
	});

	it("rejects an unknown journal schema", () => {
		// Arrange
		const current = claim();
		const records = [{ payload: claim({ schema: 2 }) }];

		// Act
		const check = () => promotionContract.rejectSuperseded(current, records);

		// Assert
		assert.throws(check, /Unsupported publication journal schema/);
	});
});
