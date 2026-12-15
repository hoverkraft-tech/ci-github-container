import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import yaml from "yaml";
import { pushChart } from "./index.js";

const action = yaml.parse(
	fs.readFileSync(new URL("../action.yml", import.meta.url), "utf8"),
);
const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;
const digest = `sha256:${"a".repeat(64)}`;
const image = "registry.example.com/charts/application:1.2.3";
const tagNotFound = `Error: failed to perform "Tag" on destination: ${digest}: not found`;
const pushOutput = `Pushed: ${image}\nDigest: ${digest}\n`;

function fixture(
	t,
	{
		visibleAfter = 0,
		pushError = tagNotFound,
		errorStream = "stderr",
		output = pushOutput,
		logoutFails = false,
	} = {},
) {
	const runnerTemp = fs.mkdtempSync(path.join(os.tmpdir(), "helm-push-test-"));
	t.after(() => fs.rmSync(runnerTemp, { recursive: true, force: true }));
	const archive = path.join(runnerTemp, "prepared.tgz");
	fs.writeFileSync(archive, "prepared chart");
	const checksum = createHash("sha256")
		.update(fs.readFileSync(archive))
		.digest("hex");
	const state = {
		commands: [],
		pushes: [],
		outputs: {},
		warnings: [],
		delays: [],
		elapsed: 0,
	};
	const core = {
		setOutput: (name, value) => {
			state.outputs[name] = value;
		},
		warning: (message) => state.warnings.push(message),
	};
	const exec = {
		exec: async (command, args) => {
			assert.equal(command, "helm");
			state.commands.push(args);
			if (args[1] === "login") {
				const config = args[args.indexOf("--registry-config") + 1];
				fs.writeFileSync(config, "test credentials");
			} else {
				assert.equal(args[1], "logout");
				if (logoutFails) throw new Error("logout unavailable");
			}
		},
		getExecOutput: async (command, args, options) => {
			assert.equal(command, "helm");
			assert.equal(args[0], "push");
			state.pushes.push({
				args,
				archive: fs.readFileSync(args[1], "utf8"),
				mtime: fs.statSync(args[1]).mtimeMs,
			});
			if (state.elapsed >= visibleAfter) {
				return { exitCode: 0, stdout: "", stderr: output };
			}
			if (!options?.ignoreReturnCode) throw new Error(pushError);
			return { exitCode: 1, stdout: "", stderr: "", [errorStream]: pushError };
		},
	};
	const run = (overrides = {}) =>
		pushChart({
			core,
			exec,
			archive,
			expectedChecksum: checksum,
			runnerTemp,
			registry: "registry.example.com",
			username: "test-user",
			password: "test-password",
			repository: "charts",
			sleep: async (delay) => {
				state.delays.push(delay);
				state.elapsed += delay;
			},
			...overrides,
		});
	return { state, run, runnerTemp, archive };
}

function assertCleanup({ state, runnerTemp }) {
	assert.equal(state.commands.filter((args) => args[1] === "logout").length, 1);
	assert.deepEqual(fs.readdirSync(runnerTemp), ["prepared.tgz"]);
}

function assertOutputs(state) {
	assert.deepEqual(state.outputs, {
		image,
		digest,
		"image-digest": `registry.example.com/charts/application@${digest}`,
	});
}

describe("helm/release-chart - push", () => {
	it("successful chart pushes return the immutable digest without waiting", async (t) => {
		// Arrange
		const f = fixture(t);

		// Act
		await f.run();

		// Assert
		assertOutputs(f.state);
		assert.equal(f.state.pushes.length, 1);
		assert.notEqual(f.state.pushes[0].args[1], f.archive);
		assert.equal(f.state.pushes[0].archive, fs.readFileSync(f.archive, "utf8"));
		assert.deepEqual(f.state.delays, []);
		assertCleanup(f);
	});

	for (const errorStream of ["stderr", "stdout"]) {
		it(`chart tag visibility failures on ${errorStream} retry the unchanged archive`, async (t) => {
			// Arrange
			const f = fixture(t, { visibleAfter: 90000, errorStream });

			// Act
			await f.run();

			// Assert
			assertOutputs(f.state);
			assert(f.state.elapsed >= 90000 && f.state.elapsed <= 180000);
			assert.equal(
				f.state.commands.filter((args) => args[0] === "package").length,
				0,
			);
			assert.equal(
				f.state.commands.filter((args) => args[1] === "login").length,
				1,
			);
			for (const push of f.state.pushes)
				assert.deepEqual(push, f.state.pushes[0]);
			assertCleanup(f);
		});
	}

	it("persistent chart tag failures stop after bounded retries and clean credentials", async (t) => {
		// Arrange
		const f = fixture(t, { visibleAfter: Infinity });

		// Act and assert
		await assert.rejects(f.run, /failed to perform "Tag" on destination/);
		assert(f.state.pushes.length > 1 && f.state.pushes.length <= 6);
		assert(f.state.elapsed <= 180000);
		assert.equal(f.state.delays.length, f.state.pushes.length - 1);
		assert.deepEqual(f.state.outputs, {});
		assertCleanup(f);
	});

	for (const pushError of [
		"unauthorized",
		"403 Forbidden",
		"chart archive not found",
	]) {
		it(`chart pushes fail immediately for ${pushError}`, async (t) => {
			// Arrange
			const f = fixture(t, { visibleAfter: Infinity, pushError });

			// Act and assert
			await assert.rejects(f.run, (error) => error.message.includes(pushError));
			assert.equal(f.state.pushes.length, 1);
			assert.deepEqual(f.state.delays, []);
			assert.deepEqual(f.state.outputs, {});
			assertCleanup(f);
		});
	}

	it("a push without an immutable digest fails without publishing outputs", async (t) => {
		// Arrange
		const f = fixture(t, { output: `Pushed: ${image}\n` });

		// Act and assert
		await assert.rejects(
			f.run,
			/did not return a chart reference and SHA-256 manifest digest/,
		);
		assert.equal(f.state.pushes.length, 1);
		assert.deepEqual(f.state.outputs, {});
		assertCleanup(f);
	});

	it("logout errors still remove temporary credentials after a successful push", async (t) => {
		// Arrange
		const f = fixture(t, { logoutFails: true });

		// Act
		await f.run();

		// Assert
		assertOutputs(f.state);
		assert(
			f.state.warnings.some((message) =>
				message.includes("logout unavailable"),
			),
		);
		assertCleanup(f);
	});

	it("a changed prepared archive fails before registry login", async (t) => {
		// Arrange
		const f = fixture(t);
		fs.appendFileSync(f.archive, "tampered");

		// Act and assert
		await assert.rejects(f.run, /checksum mismatch/);
		assert.deepEqual(f.state.commands, []);
		assert.deepEqual(f.state.outputs, {});
	});

	for (const [name, overrides, message] of [
		["missing archive", { archive: "" }, /archive.*checksum/],
		["missing checksum", { expectedChecksum: "" }, /archive.*checksum/],
		["missing file", { archive: "/missing/prepared-chart.tgz" }, /ENOENT/],
		["registry URL", { registry: "https://registry.example.com" }, /hostname/],
		["tagged namespace", { repository: "charts:latest" }, /namespace/],
		["missing credentials", { password: "" }, /username and password/],
	]) {
		it(`release rejects ${name} before registry access`, async (t) => {
			// Arrange
			const f = fixture(t);

			// Act and assert
			await assert.rejects(f.run(overrides), message);
			assert.deepEqual(f.state.commands, []);
			assert.deepEqual(f.state.outputs, {});
			assert.deepEqual(fs.readdirSync(f.runnerTemp), ["prepared.tgz"]);
		});
	}

	it("archive changes during retry cannot publish different bytes", async (t) => {
		// Arrange
		const f = fixture(t, { visibleAfter: 5000 });

		// Act and assert
		await assert.rejects(
			f.run({ sleep: async () => fs.appendFileSync(f.archive, "changed") }),
			/checksum mismatch/,
		);
		assert.equal(f.state.pushes.length, 1);
		assert.deepEqual(f.state.outputs, {});
		assertCleanup(f);
	});

	it("a reference outside the requested namespace fails without outputs", async (t) => {
		// Arrange
		const f = fixture(t, {
			output: `Pushed: registry.example.com/unrelated/application:1.2.3\nDigest: ${digest}\n`,
		});

		// Act and assert
		await assert.rejects(f.run(), /unexpected publication reference/);
		assert.deepEqual(f.state.outputs, {});
		assertCleanup(f);
	});

	for (const [env, message] of [
		[{ INPUT_SIGN: "maybe" }, /sign.*true.*false/],
		[{ INPUT_SIGN: "true" }, /id-token: write/],
	]) {
		it(`signing configuration rejects ${env.INPUT_SIGN} without credentials`, async () => {
			// Arrange
			const validate = new AsyncFunction(
				"process",
				action.runs.steps[0].with.script,
			);

			// Act and assert
			await assert.rejects(validate({ env }), message);
		});
	}
});
