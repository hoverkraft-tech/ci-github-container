import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
	candidate,
	claim,
	context,
	digest,
	extraDestination,
	raw,
} from "../test/fixtures.js";
import { createPromotion } from "../test/promotion-fixture.js";
import { ImagePromotion } from "./ImagePromotion.js";

describe("ImagePromotion", () => {
	for (const buildWorkflow of [
		undefined,
		"",
		42,
		"https://github.com/builders/automation/.github/workflows/build.yml",
		"builders/automation/.github/workflows/build.yml@main",
		"builders/.*/.github/workflows/build.yml",
		"builders/automation/.github/workflows/../build.yml",
		"builders/automation/.github/workflows/build.yml\n",
	]) {
		it(`rejects invalid workflow ${JSON.stringify(buildWorkflow)}`, () => {
			// Arrange
			const options = { buildWorkflow };

			// Act
			const create = () => new ImagePromotion(options);

			// Assert
			assert.throws(create, /build-workflow must/);
		});
	}
});

describe("ImagePromotion.promote", () => {
	it("publishes the original digest and returns only consumer metadata", async () => {
		// Arrange
		const { state, promotion } = createPromotion();
		const backend = candidate();

		// Act
		const output = await promotion.promote({ backend });

		// Assert
		assert.deepEqual(state.writes, backend.candidate.destinations);
		assert.equal(output.backend.digest, digest);
		assert.deepEqual(output.backend.tags, ["main", "latest"]);
		assert.equal(output.backend.candidate, undefined);
		assert.deepEqual(
			output.backend.images,
			state.writes.map((ref) => `${ref}@${digest}`),
		);
		assert.deepEqual(state.statuses, ["in_progress", "success"]);
		assert(
			state.commands.some((command) =>
				command.includes("--prefer-index=false"),
			),
		);
	});

	for (const copyTo of ["", extraDestination]) {
		it(`can repeat the same promotion ${copyTo ? "with" : "without"} a copy`, async () => {
			// Arrange
			const { state, promotion } = createPromotion({ copyTo });
			const images = { backend: candidate() };
			const first = await promotion.promote(images);

			// Act
			const second = await promotion.promote(images);

			// Assert
			assert.deepEqual(second, first);
			assert.equal(state.records.length, 2);
			assert.deepEqual(state.statuses, [
				"in_progress",
				"success",
				"in_progress",
				"success",
			]);
		});
	}

	describe("candidate verification", () => {
		for (const buildWorkflow of [
			"builders/automation/.github/workflows/docker-build-images.yml",
			"Other-Org/container.ci/.github/workflows/docker-build-images.yml",
			"builders/automation/.github/workflows/build-images.yml",
			"Other-Org/container.ci/.github/workflows/build.v2.yaml",
		]) {
			it(`verifies the source revision and signer ${buildWorkflow}`, async () => {
				// Arrange
				const { state, promotion } = createPromotion({ buildWorkflow });

				// Act
				await promotion.promote({ backend: candidate() });

				// Assert
				const command = state.commands.find(([name]) => name === "gh");
				assert.equal(
					command[command.indexOf("--signer-workflow") + 1],
					buildWorkflow,
				);
				assert.equal(
					command[command.indexOf("--repo") + 1],
					"example/application",
				);
				assert.equal(
					command[command.indexOf("--source-digest") + 1],
					context.sha,
				);
			});
		}

		const otherDigest = `sha256:${"b".repeat(64)}`;
		for (const [name, overrides, error] of [
			[
				"missing signature verification",
				{ verifiedImages: undefined },
				/Missing signature verification/,
			],
			["unverified candidate", { verifiedImages: [] }, /must cover exactly/],
			[
				"different verified digest",
				{
					verifiedImages: [
						`ghcr.io/example/application/backend@${otherDigest}`,
					],
				},
				/must cover exactly/,
			],
			[
				"missing provenance",
				{ badProvenance: true },
				/Provenance verification failed/,
			],
			[
				"provenance from another attempt",
				{ provenanceAttempt: 2 },
				/No provenance/,
			],
			[
				"rewritten manifest bytes",
				{ manifest: `${raw} ` },
				/change manifest bytes/,
			],
			[
				"changed candidate tag",
				{ badDigest: otherDigest },
				/Candidate tag changed/,
			],
			["changed source", { source: "b".repeat(40) }, /Source ref has changed/],
			[
				"cancelled run",
				{
					run: { status: "completed", conclusion: "cancelled", run_attempt: 1 },
				},
				/no longer running/,
			],
			[
				"superseded attempt",
				{ run: { status: "in_progress", conclusion: null, run_attempt: 2 } },
				/run attempt has changed/,
			],
		]) {
			it(`rejects ${name} before claiming or writing tags`, async () => {
				// Arrange
				const { state, promotion } = createPromotion(overrides);

				// Act
				const publication = promotion.promote({ backend: candidate() });

				// Assert
				await assert.rejects(publication, error);
				assert.deepEqual(state.writes, []);
				assert.deepEqual(state.records, []);
			});
		}

		it("checks every image before publishing any destination", async () => {
			// Arrange
			const images = { backend: candidate(), frontend: candidate("frontend") };
			const { state, promotion } = createPromotion({
				verifiedImages: Object.keys(images).map(
					(name) => `ghcr.io/example/application/${name}@${digest}`,
				),
			});

			// Act
			const publication = promotion.promote(images);

			// Assert
			await assert.rejects(publication, /No provenance/);
			assert.deepEqual(state.writes, []);
			assert.deepEqual(state.records, []);
		});
	});

	describe("live source", () => {
		const head = { sha: "b".repeat(40) };
		for (const [name, repository, current, error] of [
			["fork", "fork/application", {}, /Fork promotion/],
			[
				"closed PR",
				"example/application",
				{ state: "closed", head },
				/no longer open/,
			],
			[
				"updated PR",
				"example/application",
				{ state: "open", head: { sha: "c".repeat(40) } },
				/source has changed/,
			],
		]) {
			it(`rejects ${name} before writing tags`, async () => {
				// Arrange
				const { state, promotion } = createPromotion({ pullRequest: current });
				promotion.context.eventName = "pull_request";
				promotion.context.ref = "refs/pull/1/merge";
				promotion.context.payload.pull_request = {
					number: 1,
					head: { ...head, repo: { full_name: repository } },
				};

				// Act
				const publication = promotion.promote({ backend: candidate() });

				// Assert
				await assert.rejects(publication, error);
				assert.deepEqual(state.writes, []);
			});
		}

		for (const [eventName, ref] of [
			["push", "refs/tags/v1.2.3"],
			["workflow_dispatch", "refs/heads/main"],
			["schedule", "refs/heads/main"],
		]) {
			it(`checks the source for ${eventName} on ${ref}`, async () => {
				// Arrange
				const { state, promotion } = createPromotion();
				promotion.context.eventName = eventName;
				promotion.context.ref = ref;

				// Act
				await promotion.promote({ backend: candidate() });

				// Assert
				assert.equal(state.statuses.at(-1), "success");
			});
		}

		it("accepts a current run still reported as queued", async () => {
			// Arrange
			const { state, promotion } = createPromotion();
			state.run.status = "queued";

			// Act
			await promotion.promote({ backend: candidate() });

			// Assert
			assert.equal(state.statuses.at(-1), "success");
		});
	});

	describe("publication journal", () => {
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
			it(`rejects claims from a ${name} before registry writes`, async () => {
				// Arrange
				const { state, promotion } = createPromotion({
					records: [{ payload: previous }],
				});

				// Act
				const publication = promotion.promote({ backend: candidate() });

				// Assert
				await assert.rejects(publication, /newer|Conflicting publication/);
				assert.deepEqual(state.writes, []);
				assert.equal(state.records.length, 1);
			});
		}

		for (const [name, overrides, error] of [
			[
				"partial tag failure",
				{ failDestination: candidate().candidate.destinations[1] },
				/Registry write failed/,
			],
			[
				"cancellation after one tag",
				{ cancelAfterWrite: true },
				/no longer running/,
			],
		]) {
			it(`stops writing and retains the claim after ${name}`, async () => {
				// Arrange
				const { state, promotion } = createPromotion(overrides);
				const backend = candidate();

				// Act
				const publication = promotion.promote({ backend });

				// Assert
				await assert.rejects(publication, error);
				assert.deepEqual(state.writes, [backend.candidate.destinations[0]]);
				assert.deepEqual(state.statuses, ["in_progress", "failure"]);
				assert.equal(state.records.length, 1);
			});
		}

		it("can finish an interrupted identical claim", async () => {
			// Arrange
			const { state, promotion } = createPromotion({
				records: [{ payload: claim() }],
			});
			const backend = candidate();

			// Act
			await promotion.promote({ backend });

			// Assert
			assert.deepEqual(state.writes, backend.candidate.destinations);
			assert.equal(state.statuses.at(-1), "success");
		});

		it("prevents writes when the journal cannot be read", async () => {
			// Arrange
			const { state, promotion, github } = createPromotion();
			github.paginate = async () => {
				throw new Error("GitHub unavailable");
			};

			// Act
			const publication = promotion.promote({ backend: candidate() });

			// Assert
			await assert.rejects(publication, /GitHub unavailable/);
			assert.deepEqual(state.writes, []);
		});

		it("withholds the result when GitHub cannot record success", async () => {
			// Arrange
			const { state, promotion, github } = createPromotion();
			const backend = candidate();
			github.rest.repos.createDeploymentStatus = async ({ state }) => {
				if (state === "success") throw new Error("GitHub unavailable");
			};

			// Act
			const publication = promotion.promote({ backend });

			// Assert
			await assert.rejects(publication, /GitHub unavailable/);
			assert.deepEqual(state.writes, backend.candidate.destinations);
			assert.equal(state.records.length, 1);
		});

		it("preserves the registry error when GitHub cannot record failure", async () => {
			// Arrange
			const backend = candidate();
			const { state, promotion, github } = createPromotion({
				failDestination: backend.candidate.destinations[0],
			});
			github.rest.repos.createDeploymentStatus = async ({ state }) => {
				if (state === "failure") throw new Error("GitHub unavailable");
			};

			// Act
			const publication = promotion.promote({ backend });

			// Assert
			await assert.rejects(publication, /Registry write failed/);
			assert.match(state.warnings[0], /retain the existing publication claim/);
		});
	});

	describe("additional destinations", () => {
		it("claims all tags together and returns copied images separately", async () => {
			// Arrange
			const { state, promotion } = createPromotion({
				copyTo: extraDestination,
			});
			const backend = candidate();

			// Act
			const output = await promotion.promote({ backend });

			// Assert
			assert.deepEqual(state.writes, [
				...backend.candidate.destinations,
				extraDestination,
			]);
			assert.deepEqual(state.records[0].payload.destinations, {
				...claim().destinations,
				[extraDestination]: digest,
			});
			assert.deepEqual(
				output.backend.images,
				backend.candidate.destinations.map((ref) => `${ref}@${digest}`),
			);
			assert.deepEqual(promotion.additionalImages, {
				backend: [`${extraDestination}@${digest}`],
			});
		});

		it("copies the image before its evidence and verifies the destination digest and signer", async () => {
			// Arrange
			const { state, promotion } = createPromotion({
				copyTo: extraDestination,
			});
			const target = `docker.io/example/backend@${digest}`;

			// Act
			await promotion.promote({ backend: candidate() });

			// Assert
			const [image, evidence] = state.commands.filter(
				([command]) => command === "regctl",
			);
			assert.equal(image.at(-1), target);
			assert(
				!image.includes("--referrers") && !image.includes("--digest-tags"),
			);
			assert.equal(evidence.at(-1), target);
			assert(
				evidence.includes("--referrers") && evidence.includes("--digest-tags"),
			);
			const verification = state.commands.find(
				([command]) => command === "cosign",
			);
			assert.equal(verification.at(-1), target);
			const identity =
				verification[verification.indexOf("--certificate-identity-regexp") + 1];
			const signer = new RegExp(identity);
			assert.match(`https://github.com/${state.buildWorkflow}@main`, signer);
			assert.doesNotMatch(
				"https://github.com/other/workflow/.github/workflows/build.yml@main",
				signer,
			);
			const provenance = state.commands.findLast(
				([command]) => command === "gh",
			);
			assert.equal(provenance[3], `oci://${target}`);
		});

		it("adds a tag to the source repository without copying", async () => {
			// Arrange
			const tag = "ghcr.io/example/application/backend:stable";
			const { state, promotion } = createPromotion({
				copyTo: JSON.stringify({ backend: [tag] }),
			});

			// Act
			await promotion.promote({ backend: candidate() });

			// Assert
			assert.deepEqual(state.copies, []);
			assert.equal(state.writes.at(-1), tag);
		});

		it("prevents every write if a newer claim overlaps only the extra tag", async () => {
			// Arrange
			const payload = claim({
				runId: "21",
				destinations: { [extraDestination]: digest },
			});
			const { state, promotion } = createPromotion({
				copyTo: extraDestination,
				records: [{ payload }],
			});

			// Act
			const publication = promotion.promote({ backend: candidate() });

			// Assert
			await assert.rejects(publication, /newer/i);
			assert.deepEqual(state.writes, []);
			assert.deepEqual(state.copies, []);
		});

		for (const [name, override, error] of [
			["copy failure", { failCopy: true }, /Registry copy failed/],
			[
				"attachment failure",
				{ failAttachments: true },
				/Attachment copy failed/,
			],
			[
				"invalid copied signature",
				{ badDestinationSignature: true },
				/Signature verification failed/,
			],
			[
				"invalid copied provenance",
				{ badDestinationProvenance: true },
				/Provenance verification failed/,
			],
			[
				"cancellation during copy",
				{ cancelAfterCopy: true },
				/no longer running/,
			],
			[
				"extra tag write failure",
				{ failDestination: extraDestination },
				/Registry write failed/,
			],
		]) {
			it(`retains the claim and withholds the extra tag on ${name}`, async () => {
				// Arrange
				const { state, promotion } = createPromotion({
					copyTo: extraDestination,
					...override,
				});
				const backend = candidate();

				// Act
				const publication = promotion.promote({ backend });

				// Assert
				await assert.rejects(publication, error);
				assert.equal(state.records.length, 1);
				assert.equal(
					state.records[0].payload.destinations[extraDestination],
					digest,
				);
				assert.deepEqual(state.writes, backend.candidate.destinations);
				assert.equal(promotion.additionalImages, undefined);
				assert.deepEqual(state.statuses, ["in_progress", "failure"]);
			});

			it(`can retry after ${name}`, async () => {
				// Arrange
				const { state, promotion } = createPromotion({
					copyTo: extraDestination,
					...override,
				});
				const images = { backend: candidate() };
				const failure = await promotion.promote(images).catch((cause) => cause);
				const retry = createPromotion({
					copyTo: extraDestination,
					records: state.records,
				});

				// Act
				await retry.promotion.promote(images);

				// Assert
				assert.match(failure.message, error);
				assert.equal(retry.state.statuses.at(-1), "success");
				assert.deepEqual(retry.promotion.additionalImages, {
					backend: [`${extraDestination}@${digest}`],
				});
			});
		}
	});
});
