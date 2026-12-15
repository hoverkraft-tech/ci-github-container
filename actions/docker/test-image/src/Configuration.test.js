import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fixture, image } from "../test/fixtures.js";
import { Configuration } from "./Configuration.js";

describe("Configuration", () => {
	it("detects native suites and requires an explicit choice for mixed suites", (t) => {
		// Arrange
		const { directory } = fixture(t, {
			"goss.yaml": "command: {}",
			"goss_wait.yaml": "command: {}",
		});

		// Act
		const engine = Configuration.engine(directory).engine;

		// Assert
		assert.equal(engine, "goss");
		writeFileSync(path.join(directory, "image.test.js"), "import 'node:test';");
		assert.throws(() => Configuration.engine(directory), /ambiguous/);
		assert.equal(
			Configuration.engine(directory, "testcontainers-node").engine,
			"testcontainers-node",
		);
		rmSync(path.join(directory, "goss.yaml"));
		assert.equal(Configuration.engine(directory).engine, "testcontainers-node");
		assert.throws(
			() => Configuration.engine(directory, "goss"),
			/Missing or empty/,
		);
	});

	it("rejects missing, empty and unsupported suites without considering dependencies", (t) => {
		// Arrange
		const { directory } = fixture(t, {
			"package.json": '{"dependencies":{"testcontainers":"*"}}',
			"goss_wait.yaml": "command: {}",
		});

		// Act and assert
		assert.throws(() => Configuration.engine(directory), /no suite/);
		writeFileSync(path.join(directory, "goss.yaml"), " \n");
		assert.throws(() => Configuration.engine(directory), /empty/);
		assert.throws(
			() => Configuration.engine(directory, "shell"),
			/Unsupported engine/,
		);
	});

	it("distinguishes registry manifests from local configuration IDs and rejects moving tags", () => {
		assert.equal(Configuration.identity(image), "local");
		for (const reference of [
			`ghcr.io/hoverkraft-tech/app@${image}`,
			`ghcr.io:5000/hoverkraft-tech/app:release-1@${image}`,
			`localhost/app@${image}`,
			`registry:5000/app@${image}`,
		])
			assert.equal(Configuration.identity(reference), "registry");
		for (const value of [
			"alpine:latest",
			"ghcr.io/team/app:1",
			`app@${image}`,
			`team/app@${image}`,
			`ghcr.io:bad/team/app@${image}`,
			"sha256:abc",
			`--platform=${image}`,
		])
			assert.throws(
				() => Configuration.identity(value),
				/registry digest or a local/,
			);
		assert.equal(Configuration.platform("linux", "x86_64"), "linux/amd64");
		assert.throws(() => Configuration.platform("windows", "amd64"), /Linux/);
	});

	it("rejects a separate readiness file rather than silently skipping its checks", async (t) => {
		// Arrange
		const { root, directory } = fixture(t, {
			"goss.yaml": "command: {}",
			"goss_wait.yaml": "port: {}",
		});
		const inputs = { image, workingDirectory: directory };
		const environment = { RUNNER_TEMP: root };

		// Act and assert
		await assert.rejects(
			new Configuration(inputs, environment).prepare(),
			/goss_wait.yaml is not executed/,
		);
	});

	it("accepts Goss security controls without allowing image, user, ownership or mount replacement", async (t) => {
		// Arrange
		const { root, directory } = fixture(t, { "goss.yaml": "command: {}" });
		const file = path.join(directory, "docker-args");
		const args = [
			"--read-only",
			"--cap-drop=ALL",
			"--security-opt=no-new-privileges",
			"--tmpfs=/certs:uid=10001,gid=10001,mode=0700",
		];
		writeFileSync(
			file,
			`# Shared with local Docker execution\r\n\r\n${args.join("\r\n")}\r\n`,
		);
		const inputs = { image, workingDirectory: directory };
		const environment = { RUNNER_TEMP: root };

		// Act
		const result = (await new Configuration(inputs, environment).prepare())
			.dockerArgs;

		// Assert
		assert.deepEqual(result, args);
		for (const arg of [
			"--entrypoint=/bin/sh",
			"--user=0",
			"--name=caller",
			"--label=io.hoverkraft.container-test=other",
			"--platform=linux/arm64",
			"--volume=/tmp:/goss",
			"--privileged",
			"--security-opt=seccomp=unconfined",
			"--tmpfs=/:rw",
			"--tmpfs=/goss:rw",
			"--tmpfs=/goss/child:rw",
			"--tmpfs=/goss-bin:rw",
			"--tmpfs=/certs/../goss:rw",
			"--tmpfs=//goss:rw",
			"--tmpfs=/certs:rw\u0000",
			"--cap-drop ALL",
			"another-image",
			"$(touch /tmp/unsafe)",
		]) {
			writeFileSync(file, arg);
			await assert.rejects(
				new Configuration(inputs, environment).prepare(),
				/Unsupported docker-args/,
			);
		}
		writeFileSync(file, args.join("\n"));
		rmSync(path.join(directory, "goss.yaml"));
		writeFileSync(path.join(directory, "image.test.js"), "import 'node:test';");
		await assert.rejects(
			new Configuration(inputs, environment).prepare(),
			/only to Goss/,
		);
	});

	it("rejects a repetitive invalid registry without blocking", () => {
		// Act
		const result = spawnSync(
			process.execPath,
			[
				"--input-type=module",
				"--eval",
				`
   import assert from 'node:assert/strict';
   import { pathToFileURL } from 'node:url';
   const { Configuration } = await import(pathToFileURL(process.argv[1]));
   assert.throws(() => Configuration.identity('-.'.repeat(50_000)), /registry digest or a local/);
  `,
				path.join(import.meta.dirname, "Configuration.js"),
			],
			{ encoding: "utf8", timeout: 5_000 },
		);

		// Assert
		assert.ifError(result.error);
		assert.equal(result.status, 0, result.stderr);
	});
});
