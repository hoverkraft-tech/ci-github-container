import assert from "node:assert/strict";
import { ImagePromotion } from "../src/ImagePromotion.js";
import { context, digest, raw } from "./fixtures.js";

export function createPromotion(overrides = {}) {
	const state = {
		writes: [],
		warnings: [],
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
				if (state.failAttachments && args.includes("--referrers"))
					throw new Error("Attachment copy failed");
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
	const core = {
		info: () => {},
		warning: (message) => state.warnings.push(message),
	};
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
