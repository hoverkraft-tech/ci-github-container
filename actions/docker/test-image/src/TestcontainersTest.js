import { writeFileSync } from "node:fs";
import path from "node:path";

export class TestcontainersTest {
	constructor(runtime, tooling) {
		this.runtime = runtime;
		this.tooling = tooling;
	}
	async prepare(command) {
		for (const image of [this.tooling.nodeRunner, this.tooling.reaper])
			await this.runtime.run(command, [
				"pull",
				"--platform",
				this.runtime.state.daemonPlatform,
				image,
			]);
	}
	async run(command) {
		const { state } = this.runtime;
		const tooling = this.tooling;
		const bootstrap = path.join(state.directory, "tools", "session.mjs");
		// Use the runner's public Testcontainers API. Each worker gets an exclusive
		// resource session, even when upstream reuses another invocation's Ryuk.
		writeFileSync(
			bootstrap,
			`import { createRequire } from 'node:module';
const require = createRequire('/workspace/package.json');
const { getContainerRuntimeClient, getReaper } = require('testcontainers');
const reaper = await getReaper(await getContainerRuntimeClient());
reaper.addSession(process.env.CI_CONTAINER_TEST_SESSION);
reaper.sessionId = process.env.CI_CONTAINER_TEST_SESSION;
`,
			{ mode: 0o600 },
		);
		const args = [
			"run",
			"--name",
			state.runnerName,
			"--label",
			this.runtime.label,
			"--network",
			"host",
			"--user",
			"0:0",
			"--volume",
			`${state.socket}:/var/run/docker.sock`,
			"--volume",
			`${state.workingDirectory}:/workspace/image`,
			"--volume",
			`${path.join(state.directory, "reports")}:/reports`,
			"--volume",
			`${bootstrap}:/ci/session.mjs:ro`,
		];
		const environment = {
			CI: "true",
			NODE_OPTIONS: "--import=/ci/session.mjs",
			CI_CONTAINER_TEST_SESSION: state.id,
			TESTED_IMAGE_REF: state.imageId,
			TESTED_IMAGE_SOURCE: state.image,
			TESTED_IMAGE_PLATFORM: state.platform,
			TEST_JUNIT_REPORT_PATH: "/reports/junit.xml",
			HOST_UID: String(process.getuid()),
			HOST_GID: String(process.getgid()),
			RYUK_CONTAINER_IMAGE: tooling.reaper,
			DOCKER_HOST: "unix:///var/run/docker.sock",
			TESTCONTAINERS_HOST_OVERRIDE: "127.0.0.1",
			TESTCONTAINERS_DOCKER_SOCKET_OVERRIDE: "/var/run/docker.sock",
		};
		for (const [name, value] of Object.entries(environment))
			args.push("--env", `${name}=${value}`);
		args.push(
			tooling.nodeRunner,
			`--test-timeout=${state.timeout * 1000}`,
			...state.tests.map((file) => `/workspace/image/${file}`),
		);
		await this.runtime.run(command, args, { quiet: false });
	}
}
