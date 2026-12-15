import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ImageVerification } from "../../_internal/ImageVerification.mjs";

const digest = `sha256:${"a".repeat(64)}`;
const first = `ghcr.io/example/application/backend@${digest}`;
const second = `ghcr.io/example/application/frontend@${digest}`;
const identity =
	"https://github.com/example/application/.github/workflows/build.yml@refs/heads/main";
const issuer = "https://token.actions.githubusercontent.com";
const options = { images: first, identity, issuer };

function harness(overrides = {}, failure) {
	const commands = [];
	const verification = new ImageVerification({ ...options, ...overrides });
	const exec = {
		exec: async (command, args) => {
			commands.push([command, ...args]);
			if (failure) return failure(commands.length);
			return 0;
		},
	};
	return { commands, verify: () => verification.verify(exec) };
}

describe("ImageVerification", () => {
	for (const [format, images] of [
		["JSON", JSON.stringify([first, second])],
		["commas", `${first},${second}`],
		["newlines", `${first}\n${second}`],
		["spaces", ` ${first}  ${second} `],
	]) {
		it(`verifies every digest with exact identity and issuer (${format})`, async () => {
			// Arrange
			const { commands, verify } = harness({ images });

			// Act
			const verified = await verify();

			// Assert
			assert.deepEqual(verified, [first, second]);
			assert.deepEqual(
				commands,
				[first, second].map((image) => [
					"cosign",
					"verify",
					"--certificate-oidc-issuer",
					issuer,
					"--certificate-identity",
					identity,
					image,
				]),
			);
		});
	}

	it("supports an explicit identity regexp and custom issuer", async () => {
		// Arrange
		const regexp = "^https://gitlab\\.com/example/application/.*$";
		const { commands, verify } = harness({
			identity: "",
			identityRegexp: regexp,
			issuer: "https://gitlab.com",
		});

		// Act
		const verified = await verify();

		// Assert
		assert.deepEqual(verified, [first]);
		assert.deepEqual(commands, [
			[
				"cosign",
				"verify",
				"--certificate-oidc-issuer",
				"https://gitlab.com",
				"--certificate-identity-regexp",
				regexp,
				first,
			],
		]);
	});

	it("normalizes tags and deduplicates only identical repository digests", async () => {
		// Arrange
		const tagged = first.replace("@", ":main@");
		const { commands, verify } = harness({
			images: JSON.stringify([tagged, first, tagged, second]),
		});

		// Act
		const verified = await verify();

		// Assert
		assert.deepEqual(verified, [first, second]);
		assert.equal(commands.length, 2);
	});

	for (const repository of [
		"localhost:5000/team/image",
		"ghcr.io/team/charts/application",
		"registry.example.com/team/image__name--part",
	]) {
		it(`accepts immutable OCI references for ${repository}`, async () => {
			// Arrange
			const image = `${repository}@${digest}`;

			// Act
			const verified = await harness({ images: image }).verify();

			// Assert
			assert.deepEqual(verified, [image]);
		});
	}

	for (const [name, overrides] of [
		["empty images", { images: " " }],
		["empty list", { images: "[]" }],
		["malformed JSON", { images: "[" }],
		["non-string image", { images: JSON.stringify([42]) }],
		["non-string input", { images: [] }],
		["JSON object", { images: "{}" }],
		["mutable tag", { images: "ghcr.io/example/application:main" }],
		["missing registry", { images: `example/application@${digest}` }],
		["malformed digest", { images: "ghcr.io/example/application@sha256:bad" }],
		["option instead of reference", { images: "--insecure-ignore-tlog" }],
		["missing identity", { identity: "" }],
		["two identity policies", { identityRegexp: ".*" }],
		["empty issuer", { issuer: " " }],
	]) {
		it(`rejects ${name}`, () => {
			assert.throws(() => new ImageVerification({ ...options, ...overrides }));
		});
	}

	it("validates all references before executing Cosign", () => {
		assert.throws(() =>
			harness({ images: JSON.stringify([first, "invalid"]) }),
		);
	});

	it("passes identity text as one argument without shell interpolation", async () => {
		// Arrange
		const exact = "identity; $(do-not-run)";
		const { commands, verify } = harness({ identity: exact });

		// Act
		await verify();

		// Assert
		assert.equal(commands[0][5], exact);
	});

	it("stops and returns no verified set when a later verification fails", async () => {
		// Arrange
		const { commands, verify } = harness(
			{
				images: JSON.stringify([
					first,
					second,
					`ghcr.io/example/third@${digest}`,
				]),
			},
			(count) => {
				if (count === 2) throw new Error("Certificate identity mismatch");
				return 0;
			},
		);

		// Act and assert
		await assert.rejects(verify, /Certificate identity mismatch/);
		assert.equal(commands.length, 2);
	});

	it("rejects a nonzero verifier exit status", async () => {
		await assert.rejects(
			harness({}, () => 1).verify,
			/Signature verification failed/,
		);
	});

	it("propagates registry failures without returning verified images", async () => {
		await assert.rejects(
			harness({}, () => {
				throw new Error("Registry unavailable");
			}).verify,
			/Registry unavailable/,
		);
	});
});
