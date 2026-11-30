import { appendFileSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { Command } from "./Command.js";
import { Configuration } from "./Configuration.js";
import { DockerRuntime } from "./DockerRuntime.js";
import { GossTest } from "./GossTest.js";
import { OwnedResources } from "./OwnedResources.js";
import { TestcontainersTest } from "./TestcontainersTest.js";

export class ContainerTest {
	constructor(state) {
		this.state = state;
		this.runtime = new DockerRuntime(state);
	}
	static async prepare(inputs, environment) {
		const test = new ContainerTest(
			await new Configuration(inputs, environment).prepare(),
		);
		test.save();
		return test;
	}

	static load(file) {
		const state = JSON.parse(readFileSync(file, "utf8"));
		if (
			!/^[a-f0-9-]{36}$/.test(state.id) ||
			path.join(state.directory, "state.json") !== path.resolve(file)
		)
			throw new Error("Invalid container test state.");
		return new ContainerTest(state);
	}

	save() {
		const { state } = this;
		writeFileSync(
			path.join(state.directory, "state.json"),
			JSON.stringify(state),
			{ mode: 0o600 },
		);
	}

	async resolve(command) {
		await this.runtime.resolve(command);
		this.save();
	}
	async run(tooling) {
		const { state } = this;
		const abort = new AbortController();
		const cancel = () => abort.abort();
		process.once("SIGTERM", cancel);
		process.once("SIGINT", cancel);
		let failure;
		try {
			const setup = new Command({ signal: abort.signal, timeout: 180_000 });
			if (!state.imageId) await this.resolve(setup);
			const engine =
				state.engine === "testcontainers-node"
					? new TestcontainersTest(this.runtime, tooling)
					: new GossTest(this.runtime, tooling);
			await engine.prepare(setup);
			const execute = new Command({
				signal: abort.signal,
				timeout: state.timeout * 1000,
			});
			await engine.run(execute);
			state.executed = true;
		} catch (error) {
			failure = error;
			appendFileSync(state.log, `\n${error.message}\n`);
		} finally {
			try {
				await new OwnedResources(this.runtime).remove();
			} catch (error) {
				failure = failure
					? new AggregateError(
							[failure, error],
							`${failure.message} Cleanup also failed: ${error.message}`,
						)
					: error;
			}
			process.removeListener("SIGTERM", cancel);
			process.removeListener("SIGINT", cancel);
			state.succeeded = !failure;
			this.save();
		}
		if (failure) throw failure;
		return state;
	}

	async finish() {
		const { state } = this;
		await new OwnedResources(this.runtime).remove();
		rmSync(path.join(state.directory, "tools"), {
			recursive: true,
			force: true,
		});
	}
}
