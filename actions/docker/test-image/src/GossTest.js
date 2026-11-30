import path from "node:path";
import { Tooling } from "./Tooling.js";

export class GossTest {
	constructor(runtime, tooling) {
		this.runtime = runtime;
		this.tooling = tooling;
	}
	async prepare(command) {
		await new Tooling(this.tooling).goss(this.runtime.state, command);
	}
	async run(command) {
		const { state } = this.runtime;
		const directory = path.join(state.directory, "tools");
		await this.runtime.run(
			command,
			[
				"run",
				...state.dockerArgs,
				"--name",
				state.runnerName,
				"--label",
				this.runtime.label,
				"--platform",
				state.platform,
				"--volume",
				`${path.join(directory, "goss")}:/goss-bin:ro`,
				"--volume",
				`${state.workingDirectory}:/goss:ro`,
				"--entrypoint",
				"/goss-bin",
				state.imageId,
				"-g",
				"/goss/goss.yaml",
				"validate",
				"--format",
				"junit",
			],
			{ stdoutFile: state.junit, quiet: false },
		);
	}
}
