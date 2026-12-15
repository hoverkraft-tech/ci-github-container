import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fixture, image } from "../test/fixtures.js";
import { ContainerTest } from "./ContainerTest.js";

describe("ContainerTest", () => {
	it("validates inputs before allocating state and assigns independent invocation identities", async (t) => {
		// Arrange
		const { root, directory } = fixture(t, {
			"image.test.js": "import 'node:test';",
		});
		const inputs = { image, workingDirectory: directory };
		const environment = {
			RUNNER_TEMP: root,
			GITHUB_JOB: "outer-test",
			GITHUB_RUN_ID: "123",
			GITHUB_RUN_ATTEMPT: "2",
		};
		for (const overrides of [
			{ timeout: "0" },
			{ timeout: "1.5" },
			{ timeout: "3601" },
			{ platform: "windows/amd64" },
		])
			await assert.rejects(
				ContainerTest.prepare({ ...inputs, ...overrides }, environment),
			);
		const first = await ContainerTest.prepare(inputs, environment);

		// Act
		const second = await ContainerTest.prepare(inputs, environment);

		// Assert
		assert.notEqual(first.state.id, second.state.id);
		assert.notEqual(first.state.directory, second.state.directory);
		assert.equal(first.state.attempt, "2");
		assert.equal(
			ContainerTest.load(path.join(first.state.directory, "state.json")).state
				.image,
			image,
		);
		await first.finish();
		assert.equal(
			readFileSync(path.join(directory, "image.test.js"), "utf8"),
			"import 'node:test';",
		);
	});
});
