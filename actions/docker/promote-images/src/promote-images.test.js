import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { promotionContract } from "./contract.js";
import { PromotionDestinations } from "./destinations.js";
import { ImagePromotion } from "./promotion.js";

const raw =
	'{"schemaVersion":2,"mediaType":"application/vnd.oci.image.manifest.v1+json","config":{}}';
const digest = `sha256:${createHash("sha256").update(raw).digest("hex")}`;
const context = {
	repo: { owner: "example", repo: "application" },
	sha: "a".repeat(40),
	ref: "refs/heads/main",
	eventName: "push",
	payload: {},
	serverUrl: "https://github.com",
};
const options = {
	registry: "ghcr.io",
	repository: "example/application",
	context,
	runId: "20",
	attempt: "1",
	repositoryId: "10",
};

function candidate(name = "backend", imageDigest = digest) {
	const repository = `example/application/${name}`;
	const base = `ghcr.io/${repository}`;
	const tag = "candidate-10-20-1-12345678-1234-1234-1234-123456789abc";
	return {
		name,
		registry: "ghcr.io",
		repository,
		digest: imageDigest,
		tags: [tag],
		images: [`${base}:${tag}@${imageDigest}`],
		platforms: ["linux/amd64"],
		"multi-platform": false,
		candidate: {
			destinations: [`${base}:main`, `${base}:latest`],
			source: { repository: "example/application", revision: context.sha },
			run: { id: "20", attempt: "1" },
		},
	};
}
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
function claim(overrides = {}) {
	return {
		schema: 1,
		runId: "20",
		attempt: "1",
		createdAt: "2026-11-12T10:00:00Z",
		destinations: promotionContract.destinations({ backend: candidate() }),
		...overrides,
	};
}
function harness(overrides = {}) {
	const state = {
		writes: [],
		copies: [],
		records: [],
		statuses: [],
		commands: [],
		manifest: raw,
		buildWorkflow: "builders/automation/.github/workflows/build-images.yml",
		verifiedImages: [`ghcr.io/example/application/backend@${digest}`],
		source: context.sha,
		run: {
			status: "in_progress",
			conclusion: null,
			run_attempt: 1,
			created_at: "2026-11-12T10:00:00Z",
		},
		...overrides,
	};
	const github = {
		rest: {
			actions: { getWorkflowRun: async () => ({ data: state.run }) },
			pulls: { get: async () => ({ data: state.pullRequest }) },
			repos: {
				getCommit: async () => ({ data: { sha: state.source } }),
				listDeployments: () => {},
				createDeployment: async (request) => {
					state.records.push(request);
					return { status: 201, data: { id: state.records.length } };
				},
				createDeploymentStatus: async (request) => {
					state.statuses.push(request.state);
				},
			},
		},
		paginate: async () => state.records,
	};
	const exec = {
		exec: async (command, args) => {
			state.commands.push([command, ...args]);
			assert.equal(command, "cosign");
			return state.badDestinationSignature ? 1 : 0;
		},
		getExecOutput: async (command, args) => {
			state.commands.push([command, ...args]);
			if (command === "gh") {
				if (
					state.badProvenance ||
					(state.badDestinationProvenance && state.copies.length)
				)
					throw new Error("Provenance verification failed");
				return {
					stdout: JSON.stringify([
						{
							verificationResult: {
								statement: {
									subject: [
										{
											name: "ghcr.io/example/application/backend",
											digest: { sha256: digest.slice(7) },
										},
									],
									predicate: {
										runDetails: {
											metadata: {
												invocationId: `https://github.com/example/application/actions/runs/20/attempts/${state.provenanceAttempt || 1}`,
											},
										},
									},
								},
							},
						},
					]),
				};
			}
			if (command === "regctl") {
				assert(
					state.records.length > 0,
					"Copies must be journaled before registry writes",
				);
				if (state.failCopy) throw new Error("Registry copy failed");
				state.copies.push(args.at(-1));
				if (state.cancelAfterCopy) state.run.status = "completed";
				return { stdout: "" };
			}
			if (args.includes("--dry-run")) return { stdout: `${state.manifest}\n` };
			if (args.includes("inspect"))
				return { stdout: `Digest: ${state.badDigest || digest}\n` };
			const destination = args[args.indexOf("--tag") + 1];
			if (destination === state.failDestination)
				throw new Error("Registry write failed");
			assert(
				state.records.length > 0,
				"Publication must be journaled before writing tags",
			);
			state.writes.push(destination);
			if (state.cancelAfterWrite) state.run.status = "completed";
			return { stdout: "" };
		},
	};
	const core = { info: () => {}, warning: () => {} };
	const promotion = new ImagePromotion({
		github,
		context: structuredClone(context),
		core,
		exec,
		runId: "20",
		attempt: "1",
		verifiedImages: state.verifiedImages,
		buildWorkflow: state.buildWorkflow,
		copyTo: state.copyTo,
	});
	return { state, promotion, github };
}

for (const actionRepository of [
	"builders/automation",
	"Other-Org/container.ci",
]) {
	test(`defaults to the build workflow in ${actionRepository}`, async () => {
		const builder = promotionContract.builder("", actionRepository);
		const workflow = `${actionRepository}/.github/workflows/docker-build-images.yml`;
		assert.equal(builder.workflow, workflow);
		assert(
			new RegExp(builder.identityRegexp).test(
				`https://github.com/${workflow}@main`,
			),
		);
		assert(
			!new RegExp(builder.identityRegexp).test(
				`https://github.com/example/application/.github/workflows/docker-build-images.yml@main`,
			),
		);
		const { state, promotion } = harness({ buildWorkflow: builder.workflow });
		await promotion.promote({ backend: candidate() });
		const command = state.commands.find(([command]) => command === "gh");
		assert.equal(command[command.indexOf("--signer-workflow") + 1], workflow);
	});
}

test("an explicit builder takes precedence over action repository discovery", () => {
	const workflow = "separate/builders/.github/workflows/build.yml";
	const expected = promotionContract.builder(workflow);
	assert.deepEqual(
		promotionContract.builder(workflow, "fork/container"),
		expected,
	);
	assert.deepEqual(promotionContract.builder(workflow, ""), expected);
});

for (const actionRepository of [
	undefined,
	"",
	"owner",
	"owner/repo@main",
	"owner/repo/subdir",
]) {
	test(`requires an explicit builder with invalid action repository ${JSON.stringify(actionRepository)}`, () => {
		assert.throws(
			() => promotionContract.builder("", actionRepository),
			/build-workflow must/,
		);
	});
}

for (const workflow of [
	"builders/automation/.github/workflows/build-images.yml",
	"Other-Org/container.ci/.github/workflows/build.v2.yaml",
]) {
	test(`trusts only the configured builder ${workflow}`, async () => {
		const builder = promotionContract.builder(workflow);
		const identity = new RegExp(builder.identityRegexp);
		assert(identity.test(`https://github.com/${workflow}@refs/heads/main`));
		assert(identity.test(`https://github.com/${workflow}@${"a".repeat(40)}`));
		assert(!identity.test(`https://github.com/untrusted/${workflow}@main`));
		assert(
			!identity.test(
				`https://github.com/${workflow.replaceAll(".", "x")}@main`,
			),
		);
		assert(!identity.test(`https://github.com/${workflow}.other@main`));
		assert(!identity.test(`https://github.com/${workflow}@`));

		const { state, promotion } = harness({ buildWorkflow: workflow });
		await promotion.promote({ backend: candidate() });
		const command = state.commands.find(([command]) => command === "gh");
		assert.equal(command[command.indexOf("--signer-workflow") + 1], workflow);
		assert.equal(command[command.indexOf("--repo") + 1], "example/application");
		assert.equal(command[command.indexOf("--source-digest") + 1], context.sha);
	});
}

for (const workflow of [
	undefined,
	"",
	42,
	"https://github.com/builders/automation/.github/workflows/build.yml",
	"builders/automation/.github/workflows/build.yml@main",
	"builders/.*/.github/workflows/build.yml",
	"builders/automation/.github/workflows/../build.yml",
	"builders/automation/.github/workflows/build.yml\n",
]) {
	test(`rejects invalid builder ${JSON.stringify(workflow)}`, () => {
		assert.throws(
			() => harness({ buildWorkflow: workflow }),
			/build-workflow must/,
		);
	});
}

test("requires all candidate producers, validation jobs and other checks to succeed", () => {
	// Arrange
	const input = results();
	// Act
	const images = promotionContract.collect(JSON.stringify(input));
	// Assert
	assert.deepEqual(promotionContract.validate(images, options), {
		backend: candidate(),
	});
});

test("accepts a reusable validation workflow only when it and its checks succeed", () => {
	const checks = results();
	const validate = { result: "success", outputs: {} };
	const collect = () => {
		validate.outputs["job-results"] = JSON.stringify(checks);
		return promotionContract.collect(JSON.stringify({ validate }));
	};
	assert.deepEqual(collect(), { backend: candidate() });
	validate.result = "failure";
	assert.throws(collect, /validate did not succeed/);
	validate.result = "success";
	checks.lint.result = "skipped";
	assert.throws(collect, /validate\.lint did not succeed/);
});

for (const result of ["failure", "cancelled", "skipped", "", undefined]) {
	test(`rejects ${result || "missing"} required results`, () => {
		const input = results();
		input.lint.result = result;
		assert.throws(
			() => promotionContract.collect(JSON.stringify(input)),
			/did not succeed/,
		);
	});
}
for (const [name, mutate] of [
	[
		"missing producer",
		(input) => {
			delete input.build;
		},
	],
	[
		"missing validator",
		(input) => {
			delete input.test;
		},
	],
	[
		"missing image evidence",
		(input) => {
			input.test.outputs["validated-images"] = "{}";
		},
	],
	[
		"different validated digest",
		(input) => {
			const image = candidate();
			image.digest = `sha256:${"b".repeat(64)}`;
			input.test.outputs["validated-images"] = JSON.stringify({
				backend: image,
			});
		},
	],
	[
		"different destinations",
		(input) => {
			const image = candidate();
			image.candidate.destinations.pop();
			input.test.outputs["validated-images"] = JSON.stringify({
				backend: image,
			});
		},
	],
	[
		"build claiming its own validation",
		(input) => {
			Object.assign(input.build.outputs, input.test.outputs);
			delete input.test;
		},
	],
	[
		"extra validation",
		(input) => {
			input.test.outputs["validated-images"] = JSON.stringify({
				backend: candidate(),
				extra: candidate(),
			});
		},
	],
]) {
	test(`rejects ${name}`, () => {
		const input = results();
		mutate(input);
		assert.throws(() => promotionContract.collect(JSON.stringify(input)));
	});
}
for (const value of ["null", "[]", "{}", "not JSON"]) {
	test(`rejects invalid checks ${value}`, () =>
		assert.throws(() => promotionContract.collect(value)));
}
for (const [name, mutate] of [
	[
		"unauthorized registry",
		(image) => {
			image.registry = "untrusted.example";
		},
	],
	[
		"unauthorized repository",
		(image) => {
			image.repository = "other/application/backend";
		},
	],
	[
		"cross-repository destination",
		(image) => {
			image.candidate.destinations = ["ghcr.io/other/app:main"];
		},
	],
	[
		"empty destinations",
		(image) => {
			image.candidate.destinations = [];
		},
	],
	[
		"duplicate destinations",
		(image) => {
			image.candidate.destinations.push(image.candidate.destinations[0]);
		},
	],
	[
		"candidate destination",
		(image) => {
			image.candidate.destinations = [
				`ghcr.io/${image.repository}:candidate-other`,
			];
		},
	],
	[
		"malformed destination",
		(image) => {
			image.candidate.destinations = [`ghcr.io/${image.repository}:main;echo`];
		},
	],
	[
		"stale run",
		(image) => {
			image.candidate.run.id = "19";
		},
	],
	[
		"stale attempt",
		(image) => {
			image.candidate.run.attempt = "2";
		},
	],
	[
		"stale source",
		(image) => {
			image.candidate.source.revision = "b".repeat(40);
		},
	],
	[
		"different source repository",
		(image) => {
			image.candidate.source.repository = "other/repo";
		},
	],
	[
		"missing candidate",
		(image) => {
			delete image.candidate;
		},
	],
	[
		"digest mismatch",
		(image) => {
			image.images[0] = image.images[0].replace(
				digest,
				`sha256:${"b".repeat(64)}`,
			);
		},
	],
	[
		"tag from another attempt",
		(image) => {
			image.tags[0] = image.tags[0].replace("-20-1-", "-20-2-");
		},
	],
	[
		"invalid digest",
		(image) => {
			image.digest = "sha256:invalid";
		},
	],
]) {
	test(`rejects ${name}`, () => {
		const image = candidate();
		mutate(image);
		assert.throws(() =>
			promotionContract.validate({ backend: image }, options),
		);
	});
}
for (const tag of ["pr-42", "main", "v1.2.3", "1.2.3"]) {
	test(`accepts validated same-repository ${tag} destinations`, () => {
		const image = candidate();
		image.candidate.destinations = [`ghcr.io/${image.repository}:${tag}`];
		assert.deepEqual(promotionContract.validate({ backend: image }, options), {
			backend: image,
		});
	});
}

test("retains exact digest and returns consumer metadata only after successful publication", async () => {
	const { state, promotion } = harness();
	const output = await promotion.promote({ backend: candidate() });
	assert.deepEqual(state.writes, candidate().candidate.destinations);
	assert.equal(output.backend.digest, digest);
	assert.deepEqual(output.backend.tags, ["main", "latest"]);
	assert.equal(output.backend.candidate, undefined);
	assert(output.backend.images.every((image) => image.endsWith(`@${digest}`)));
	assert.deepEqual(state.statuses, ["in_progress", "success"]);
	assert(
		state.commands.some((command) => command.includes("--prefer-index=false")),
	);
});
for (const [name, overrides] of [
	["missing signature verification", { verifiedImages: undefined }],
	["unverified candidate", { verifiedImages: [] }],
	[
		"different verified digest",
		{
			verifiedImages: [
				`ghcr.io/example/application/backend@sha256:${"b".repeat(64)}`,
			],
		},
	],
	["missing provenance", { badProvenance: true }],
	["provenance from previous attempt", { provenanceAttempt: 2 }],
	["rewritten manifest bytes", { manifest: `${raw} ` }],
	["changed candidate tag", { badDigest: `sha256:${"b".repeat(64)}` }],
	["changed source", { source: "b".repeat(40) }],
	[
		"cancelled run",
		{ run: { status: "completed", conclusion: "cancelled", run_attempt: 1 } },
	],
	[
		"superseded attempt",
		{ run: { status: "in_progress", conclusion: null, run_attempt: 2 } },
	],
]) {
	test(`rejects ${name} before any publication claim or registry write`, async () => {
		const { state, promotion } = harness(overrides);
		await assert.rejects(promotion.promote({ backend: candidate() }));
		assert.deepEqual(state.writes, []);
		assert.deepEqual(state.records, []);
	});
}
for (const [name, previous] of [
	["newer run", claim({ runId: "21", createdAt: "2026-11-12T10:01:00Z" })],
	["later same-second run", claim({ runId: "21" })],
	["newer attempt", claim({ attempt: "2" })],
	[
		"different digest in same attempt",
		claim({
			destinations: {
				[candidate().candidate.destinations[0]]: `sha256:${"b".repeat(64)}`,
			},
		}),
	],
]) {
	test(`rejects ${name} claims before registry writes, including failed publication`, async () => {
		const { state, promotion } = harness({ records: [{ payload: previous }] });
		await assert.rejects(promotion.promote({ backend: candidate() }));
		assert.deepEqual(state.writes, []);
		assert.equal(state.records.length, 1);
	});
}
test("ignores newer claims for disjoint destinations and older overlapping claims", () => {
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
	assert.doesNotThrow(() =>
		promotionContract.rejectSuperseded(claim(), records),
	);
});
test("rejects unknown journal schemas instead of losing supersession protection", () => {
	assert.throws(() =>
		promotionContract.rejectSuperseded(claim(), [
			{ payload: claim({ schema: 2 }) },
		]),
	);
});
test("identical same-attempt promotion is idempotent", async () => {
	const { state, promotion } = harness();
	const first = await promotion.promote({ backend: candidate() });
	const second = await promotion.promote({ backend: candidate() });
	assert.deepEqual(second, first);
	assert.equal(state.records.length, 2);
	assert.deepEqual(state.statuses, [
		"in_progress",
		"success",
		"in_progress",
		"success",
	]);
});
test("partial tag failure preserves the claim, reports failure and permits identical recovery", async () => {
	const { state, promotion } = harness({
		failDestination: candidate().candidate.destinations[1],
	});
	await assert.rejects(
		promotion.promote({ backend: candidate() }),
		/Registry write failed/,
	);
	assert.deepEqual(state.writes, [candidate().candidate.destinations[0]]);
	assert.deepEqual(state.statuses, ["in_progress", "failure"]);
	assert.equal(state.records.length, 1);
});
test("a previously interrupted identical claim can complete", async () => {
	const { state, promotion } = harness({ records: [{ payload: claim() }] });
	await promotion.promote({ backend: candidate() });
	assert.deepEqual(state.writes, candidate().candidate.destinations);
	assert.equal(state.statuses.at(-1), "success");
});
test("cancellation after one tag stops remaining writes and retains the claim", async () => {
	const { state, promotion } = harness({ cancelAfterWrite: true });
	await assert.rejects(
		promotion.promote({ backend: candidate() }),
		/no longer running/,
	);
	assert.equal(state.writes.length, 1);
	assert.equal(state.records.length, 1);
	assert.deepEqual(state.statuses, ["in_progress", "failure"]);
});
test("journal API errors fail closed", async () => {
	const { state, promotion, github } = harness();
	github.paginate = async () => {
		throw new Error("GitHub unavailable");
	};
	await assert.rejects(
		promotion.promote({ backend: candidate() }),
		/GitHub unavailable/,
	);
	assert.deepEqual(state.writes, []);
});
test("failure to record final success withholds successful output", async () => {
	const { state, promotion, github } = harness();
	github.rest.repos.createDeploymentStatus = async (request) => {
		if (request.state === "success") throw new Error("GitHub unavailable");
	};
	await assert.rejects(
		promotion.promote({ backend: candidate() }),
		/GitHub unavailable/,
	);
	assert.deepEqual(state.writes, candidate().candidate.destinations);
	assert.equal(state.records.length, 1);
});
for (const [name, request, current] of [
	[
		"fork",
		{
			number: 1,
			head: { repo: { full_name: "fork/application" }, sha: "b".repeat(40) },
		},
		{},
	],
	[
		"closed PR",
		{
			number: 1,
			head: { repo: { full_name: "example/application" }, sha: "b".repeat(40) },
		},
		{ state: "closed", head: { sha: "b".repeat(40) } },
	],
	[
		"updated PR",
		{
			number: 1,
			head: { repo: { full_name: "example/application" }, sha: "b".repeat(40) },
		},
		{ state: "open", head: { sha: "c".repeat(40) } },
	],
]) {
	test(`rejects ${name} before writes`, async () => {
		const { state, promotion } = harness({ pullRequest: current });
		promotion.context.eventName = "pull_request";
		promotion.context.ref = "refs/pull/1/merge";
		promotion.context.payload.pull_request = request;
		await assert.rejects(promotion.promote({ backend: candidate() }));
		assert.deepEqual(state.writes, []);
	});
}

test("preflights every image before publishing any destination", async () => {
	const { state, promotion } = harness({
		verifiedImages: ["backend", "frontend"].map(
			(name) => `ghcr.io/example/application/${name}@${digest}`,
		),
	});
	const frontend = candidate();
	frontend.name = "frontend";
	frontend.repository = "example/application/frontend";
	frontend.images = frontend.images.map((reference) =>
		reference.replace("/backend:", "/frontend:"),
	);
	frontend.candidate.destinations = frontend.candidate.destinations.map(
		(reference) => reference.replace("/backend:", "/frontend:"),
	);
	await assert.rejects(
		promotion.promote({ backend: candidate(), frontend }),
		/No provenance/,
	);
	assert.deepEqual(state.writes, []);
	assert.deepEqual(state.records, []);
});

for (const [eventName, ref] of [
	["push", "refs/tags/v1.2.3"],
	["workflow_dispatch", "refs/heads/main"],
	["schedule", "refs/heads/main"],
]) {
	test(`validates the live source for ${eventName} ${ref}`, async () => {
		const { state, promotion } = harness();
		promotion.context.eventName = eventName;
		promotion.context.ref = ref;
		await promotion.promote({ backend: candidate() });
		assert.equal(state.statuses.at(-1), "success");
	});
}

test("accepts a current run reported as queued while its promotion job executes", async () => {
	const { state, promotion } = harness();
	state.run.status = "queued";
	await promotion.promote({ backend: candidate() });
	assert.equal(state.statuses.at(-1), "success");
});

const extraDestination = "docker.io/example/backend:1.2.3";

test("a single copy-to reference retains the original tags and shares their claim", async () => {
	const { state, promotion } = harness({ copyTo: extraDestination });
	const output = await promotion.promote({ backend: candidate() });
	assert.deepEqual(state.writes, [
		...candidate().candidate.destinations,
		extraDestination,
	]);
	assert.deepEqual(state.records[0].payload.destinations, {
		...claim().destinations,
		[extraDestination]: digest,
	});
	assert.deepEqual(
		output.backend.images,
		candidate().candidate.destinations.map((ref) => `${ref}@${digest}`),
	);
	assert.deepEqual(promotion.additionalImages, {
		backend: [`${extraDestination}@${digest}`],
	});
	const copy = state.commands.find(([command]) => command === "regctl");
	assert(copy.includes("--referrers") && copy.includes("--digest-tags"));
	const verification = state.commands.find(([command]) => command === "cosign");
	assert.equal(verification.at(-1), `docker.io/example/backend@${digest}`);
	assert.equal(
		verification[verification.indexOf("--certificate-identity-regexp") + 1],
		promotionContract.builder(state.buildWorkflow).identityRegexp,
	);
	assert.equal(
		state.commands.filter(([command]) => command === "gh").at(-1)[3],
		`oci://docker.io/example/backend@${digest}`,
	);
	assert.deepEqual(await promotion.promote({ backend: candidate() }), output);
	assert.deepEqual(state.statuses, [
		"in_progress",
		"success",
		"in_progress",
		"success",
	]);
});

test("copy-to requires an image name when more than one candidate was validated", () => {
	const frontendDigest = `sha256:${"f".repeat(64)}`;
	const images = {
		backend: candidate(),
		frontend: candidate("frontend", frontendDigest),
	};
	assert.throws(
		() => new PromotionDestinations(images, extraDestination),
		/copy-to.*image name/,
	);
	const targets = new PromotionDestinations(
		images,
		JSON.stringify({
			backend: extraDestination,
			frontend: ["docker.io/example/web:1.2.3", "docker.io/example/web:latest"],
		}),
	);
	assert.deepEqual(targets.references(), {
		backend: [`${extraDestination}@${digest}`],
		frontend: [
			`docker.io/example/web:1.2.3@${frontendDigest}`,
			`docker.io/example/web:latest@${frontendDigest}`,
		],
	});
});

test("an extra tag in the source repository needs no copy", async () => {
	const { state, promotion } = harness({
		copyTo: JSON.stringify({
			backend: ["ghcr.io/example/application/backend:stable"],
		}),
	});
	await promotion.promote({ backend: candidate() });
	assert.deepEqual(state.copies, []);
	assert.equal(
		state.writes.at(-1),
		"ghcr.io/example/application/backend:stable",
	);
});

test("a newer claim overlapping only an additional destination blocks every write", async () => {
	const { state, promotion } = harness({
		copyTo: extraDestination,
		records: [
			{
				payload: claim({
					runId: "21",
					destinations: { [extraDestination]: digest },
				}),
			},
		],
	});
	await assert.rejects(promotion.promote({ backend: candidate() }), /newer/i);
	assert.deepEqual(state.writes, []);
	assert.deepEqual(state.copies, []);
});

for (const [name, override] of [
	["copy failure", { failCopy: true }],
	["invalid copied signature", { badDestinationSignature: true }],
	["invalid copied provenance", { badDestinationProvenance: true }],
	["cancellation during copy", { cancelAfterCopy: true }],
	["extra tag write failure", { failDestination: extraDestination }],
]) {
	test(`${name} retains the claim, withholds extra output and prevents the extra tag`, async () => {
		const { state, promotion } = harness({
			copyTo: extraDestination,
			...override,
		});
		await assert.rejects(promotion.promote({ backend: candidate() }));
		assert.equal(state.records.length, 1);
		assert.equal(
			state.records[0].payload.destinations[extraDestination],
			digest,
		);
		assert.deepEqual(state.writes, candidate().candidate.destinations);
		assert.equal(promotion.additionalImages, undefined);
		assert.deepEqual(state.statuses, ["in_progress", "failure"]);
		Object.assign(state, {
			failCopy: false,
			badDestinationSignature: false,
			badDestinationProvenance: false,
			cancelAfterCopy: false,
			failDestination: undefined,
		});
		state.run.status = "in_progress";
		await promotion.promote({ backend: candidate() });
		assert.equal(state.statuses.at(-1), "success");
		assert.deepEqual(promotion.additionalImages, {
			backend: [`${extraDestination}@${digest}`],
		});
	});
}

for (const value of [
	"not JSON",
	"null",
	"[]",
	'{"unknown":["docker.io/example/backend:1.2.3"]}',
	'{"backend":[]}',
	'{"backend":[42]}',
	JSON.stringify({ backend: [extraDestination, extraDestination] }),
	JSON.stringify({ backend: [candidate().candidate.destinations[0]] }),
	...[
		"example/backend:1.2.3",
		"docker.io/example/backend",
		"docker.io/example/backend:candidate-old",
		`docker.io/example/backend@${digest}`,
		"docker.io/example/backend:bad;tag",
		" docker.io/example/backend:1.2.3",
	].map((ref) => JSON.stringify({ backend: [ref] })),
]) {
	test(`rejects invalid copy-to ${value}`, () => {
		assert.throws(
			() => new PromotionDestinations({ backend: candidate() }, value),
		);
	});
}

test("registry credentials are explicit per host and never fall back to the source token", () => {
	const destinations = new PromotionDestinations(
		{ backend: candidate() },
		extraDestination,
	);
	const source = {
		registry: "ghcr.io",
		username: "source-user",
		password: "source-token",
	};
	assert.throws(
		() => destinations.authentication(source),
		/Explicit credentials/,
	);
	for (const credentials of [
		'{"docker.io":{"username":"user"}}',
		'{"docker.io":{"username":"user","password":"","typo":"secret"}}',
		'{"unconfigured.example":{"username":"user","password":"other"}}',
		'{"docker.io":{"username":"user","password":"secret"}',
	]) {
		assert.throws(
			() => destinations.authentication({ ...source, credentials }),
			(error) => !error.message.includes("secret"),
		);
	}
	const auth = destinations.authentication({
		...source,
		credentials: JSON.stringify({
			"docker.io": { username: "dest-user", password: "dest-token" },
		}),
	});
	assert.deepEqual(auth.registries, {
		push: "ghcr.io",
		"pull:docker.io": "docker.io",
	});
	assert.deepEqual(auth.usernames, {
		push: "source-user",
		"pull:docker.io": "dest-user",
	});
	assert.deepEqual(auth.passwords, {
		push: "source-token",
		"pull:docker.io": "dest-token",
	});
	const sameRegistry = new PromotionDestinations(
		{ backend: candidate() },
		JSON.stringify({ backend: ["ghcr.io/other/backend:stable"] }),
	);
	assert.equal(sameRegistry.requiresCopy, true);
	assert.deepEqual(sameRegistry.authentication(source).passwords, {
		push: "source-token",
	});
});
