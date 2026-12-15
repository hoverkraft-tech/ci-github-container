import assert from "node:assert/strict";
import {
	mkdirSync,
	readFileSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fixture, image, passingReport } from "../test/fixtures.js";
import { ContainerReports } from "./ContainerReports.js";
import { ContainerTest } from "./ContainerTest.js";

describe("ContainerReports", () => {
	it("registers the resolved image and maps native paths into the checked-out suite", async (t) => {
		// Arrange
		const { root, directory } = fixture(t, {
			"image.test.js": "import 'node:test';",
		});
		const suite = await ContainerTest.prepare(
			{ image, workingDirectory: directory },
			{ RUNNER_TEMP: root },
		);

		// Act and assert
		assert.throws(
			() => new ContainerReports(suite.state).reportDefinition(root),
			/Resolve the image/,
		);
		Object.assign(suite.state, { imageId: image, platform: "linux/amd64" });
		const definition = new ContainerReports(suite.state).reportDefinition(root);
		assert.equal(definition.project, "suite with spaces");
		assert.deepEqual(definition.subject, {
			kind: "image",
			name: image,
			digest: image,
			engine: "testcontainers-node",
			platform: "linux/amd64",
		});
		assert.deepEqual(definition.reports, [
			{ kind: "test", pattern: "junit.xml" },
		]);
		assert.deepEqual(definition["path-mapping"], {
			"/workspace/image": "suite with spaces",
		});
		assert.deepEqual(
			new ContainerReports(suite.state).reportDefinition(
				root,
				'{"/custom":"src"}',
			)["path-mapping"],
			{ "/custom": "src" },
		);
	});

	it("retains engine evidence when required extra reports are absent or stale, without duplicating it", async (t) => {
		// Arrange
		const { root, directory } = fixture(t, {
			"goss.yaml": "command: {}",
			"extra.xml": passingReport,
		});
		const suite = await ContainerTest.prepare(
			{ image, workingDirectory: directory, reportFile: "extra.xml" },
			{ RUNNER_TEMP: root },
		);
		const staged = path.join(root, "staged");
		mkdirSync(staged);
		writeFileSync(suite.state.junit, passingReport);

		// Act and assert
		await assert.rejects(
			new ContainerReports(suite.state).stageReports(staged),
			/Stale/,
		);
		assert.equal(
			readFileSync(path.join(staged, "junit.xml"), "utf8"),
			passingReport,
		);
		rmSync(path.join(directory, "extra.xml"));
		await assert.rejects(
			new ContainerReports(suite.state).stageReports(staged),
			/No current/,
		);
		const current = passingReport.replace("ready", "extra check");
		writeFileSync(path.join(directory, "extra.xml"), current);
		suite.state.reportFile += `;${suite.state.junit}`;
		await new ContainerReports(suite.state).stageReports(staged);
		assert.equal(
			readFileSync(path.join(staged, "additional", "0.xml"), "utf8"),
			current,
		);
		assert.throws(
			() => readFileSync(path.join(staged, "additional", "1.xml")),
			{
				code: "ENOENT",
			},
		);
		rmSync(suite.state.junit);
		symlinkSync(path.join(directory, "extra.xml"), suite.state.junit);
		await assert.rejects(
			new ContainerReports(suite.state).stageReports(staged),
			/without symlinks/,
		);
	});

	it("diagnostic reports never turn a failed invocation into promotion evidence", async (t) => {
		// Arrange
		const { root, directory } = fixture(t, { "goss.yaml": "command: {}" });
		const suite = await ContainerTest.prepare(
			{ image, workingDirectory: directory },
			{ RUNNER_TEMP: root },
		);
		const { state } = suite;
		writeFileSync(state.junit, passingReport);

		// Act
		const files = await new ContainerReports(suite.state).reportFiles();

		// Assert
		assert.deepEqual(files, [state.junit]);
		assert.throws(
			() => new ContainerReports(suite.state).result(files),
			/did not succeed/,
		);
		Object.assign(state, {
			succeeded: true,
			executed: true,
			imageId: image,
			platform: "linux/amd64",
			daemonPlatform: "linux/amd64",
		});
		const result = new ContainerReports(suite.state).result(files);
		assert.equal(result.image, image);
		assert.equal(result["identity-kind"], "local");
		assert.equal(result.engine, "goss");
		assert.equal(result.tests.executed, 1);
		assert.equal(result.platform, "linux/amd64");
	});
});
