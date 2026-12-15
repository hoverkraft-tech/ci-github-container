import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { candidate, digest, extraDestination } from "../test/fixtures.js";
import { PromotionDestinations } from "./PromotionDestinations.js";

describe("PromotionDestinations", () => {
	it("requires a named target when multiple images were validated", () => {
		// Arrange
		const images = { backend: candidate(), frontend: candidate("frontend") };

		// Act
		const configure = () => new PromotionDestinations(images, extraDestination);

		// Assert
		assert.throws(configure, /copy-to.*image name/);
	});

	it("associates each target with the digest of its named image", () => {
		// Arrange
		const frontendDigest = `sha256:${"f".repeat(64)}`;
		const images = {
			backend: candidate(),
			frontend: candidate("frontend", frontendDigest),
		};
		const copyTo = JSON.stringify({
			backend: extraDestination,
			frontend: ["docker.io/example/web:1.2.3", "docker.io/example/web:latest"],
		});

		// Act
		const targets = new PromotionDestinations(images, copyTo);

		// Assert
		assert.deepEqual(targets.references(), {
			backend: [`${extraDestination}@${digest}`],
			frontend: [
				`docker.io/example/web:1.2.3@${frontendDigest}`,
				`docker.io/example/web:latest@${frontendDigest}`,
			],
		});
	});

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
		it(`rejects invalid copy-to ${value}`, () => {
			// Arrange
			const images = { backend: candidate() };

			// Act
			const configure = () => new PromotionDestinations(images, value);

			// Assert
			assert.throws(
				configure,
				/copy-to|Destination references|Duplicate publication destination/,
			);
		});
	}
});

describe("PromotionDestinations.authentication", () => {
	const source = {
		registry: "ghcr.io",
		username: "source-user",
		password: "source-token",
	};

	it("requires credentials for each additional registry", () => {
		// Arrange
		const destinations = new PromotionDestinations(
			{ backend: candidate() },
			extraDestination,
		);

		// Act
		const authenticate = () => destinations.authentication(source);

		// Assert
		assert.throws(authenticate, /Explicit credentials/);
	});

	for (const [name, credentials] of [
		["missing password", '{"docker.io":{"username":"secret"}}'],
		[
			"unknown field",
			'{"docker.io":{"username":"user","password":"","typo":"secret"}}',
		],
		[
			"unconfigured host",
			'{"unconfigured.example":{"username":"user","password":"secret"}}',
		],
		["malformed JSON", '{"docker.io":{"username":"user","password":"secret"}'],
	]) {
		it(`rejects credentials with ${name} without revealing their contents`, () => {
			// Arrange
			const destinations = new PromotionDestinations(
				{ backend: candidate() },
				extraDestination,
			);
			const input = { ...source, credentials };

			// Act
			const authenticate = () => destinations.authentication(input);

			// Assert
			assert.throws(authenticate, (error) => !error.message.includes("secret"));
		});
	}

	it("uses separate credentials for the source and destination hosts", () => {
		// Arrange
		const destinations = new PromotionDestinations(
			{ backend: candidate() },
			extraDestination,
		);
		const credentials = JSON.stringify({
			"docker.io": { username: "dest-user", password: "dest-token" },
		});

		// Act
		const auth = destinations.authentication({ ...source, credentials });

		// Assert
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
	});

	it("reuses the source credentials for another repository on the same host", () => {
		// Arrange
		const destinations = new PromotionDestinations(
			{ backend: candidate() },
			JSON.stringify({ backend: ["ghcr.io/other/backend:stable"] }),
		);

		// Act
		const auth = destinations.authentication(source);

		// Assert
		assert.equal(destinations.requiresCopy, true);
		assert.deepEqual(auth.passwords, { push: "source-token" });
	});
});
