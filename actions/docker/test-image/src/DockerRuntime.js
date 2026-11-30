import { statSync } from "node:fs";
import { Command } from "./Command.js";
import { Configuration } from "./Configuration.js";

export class DockerRuntime {
	constructor(state) {
		this.state = state;
	}
	get label() {
		return `io.hoverkraft.container-test=${this.state.id}`;
	}
	async run(command, args, options = {}) {
		const { state } = this;
		return command.run(
			"docker",
			[...(state.socket ? ["--host", `unix://${state.socket}`] : []), ...args],
			{ log: state.log, ...options },
		);
	}

	async resolve(command = new Command({ timeout: 180_000 })) {
		const { state } = this;
		let endpoint = process.env.DOCKER_HOST;
		if (!endpoint || process.env.DOCKER_CONTEXT) {
			const context = await this.run(command, ["context", "inspect"]);
			endpoint = JSON.parse(context.stdout)[0]?.Endpoints?.docker?.Host;
		}
		if (!endpoint?.startsWith("unix://"))
			throw new Error("A local Unix Docker socket is required.");
		state.socket = endpoint.slice("unix://".length);
		if (!statSync(state.socket).isSocket())
			throw new Error("Docker endpoint is not a Unix socket.");
		const info = JSON.parse(
			(
				await this.run(command, ["info", "--format", "{{json .}}"], {
					log: undefined,
				})
			).stdout,
		);
		state.daemonPlatform = Configuration.platform(
			info.OSType,
			info.Architecture,
		);
		const expected = state.requestedPlatform || state.daemonPlatform;
		if (state.identityKind === "registry")
			await this.run(command, ["pull", "--platform", expected, state.image]);
		const image = JSON.parse(
			(
				await this.run(command, ["image", "inspect", state.image], {
					log: undefined,
				})
			).stdout,
		)[0];
		state.imageId = image.Id;
		state.platform = Configuration.platform(
			image.Os,
			image.Architecture,
			image.Variant || "",
		);
		if (
			state.platform !== expected &&
			!state.platform.startsWith(`${expected}/`)
		)
			throw new Error(
				`Image platform ${state.platform} does not match requested ${expected}.`,
			);
		if (state.identityKind === "local" && state.image !== state.imageId)
			throw new Error("Local image identity changed.");
	}
}
