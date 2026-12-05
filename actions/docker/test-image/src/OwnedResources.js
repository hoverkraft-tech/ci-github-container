import path from "node:path";
import { Command } from "./Command.js";

/** Remove only resources bearing this invocation's ownership/session label. */
export class OwnedResources {
	constructor(runtime) {
		this.runtime = runtime;
	}
	async remove() {
		const { state } = this.runtime;
		if (!state.socket) return;
		const command = new Command({ timeout: 45_000 });
		for (const label of [
			this.runtime.label,
			`org.testcontainers.session-id=${state.id}`,
		]) {
			const found = async (kind) =>
				(
					await this.runtime.run(command, [
						kind,
						"ls",
						...(kind === "container" ? ["--all"] : []),
						"--quiet",
						"--filter",
						`label=${label}`,
					])
				).stdout
					.trim()
					.split("\n")
					.filter(Boolean);
			for (const id of await found("container")) {
				await this.runtime.run(command, ["logs", id], {
					log: path.join(state.directory, "diagnostics", `${id}.log`),
					allowFailure: true,
				});
				const removed = await this.runtime.run(
					command,
					["container", "rm", "--force", "--volumes", id],
					{ allowFailure: true },
				);
				if (removed.code !== 0 && (await found("container")).includes(id))
					throw new Error(`Could not remove owned container ${id}`);
			}
			for (const kind of ["network", "volume"]) {
				const ids = await found(kind);
				if (ids.length) {
					await this.runtime.run(command, [kind, "rm", ...ids], {
						allowFailure: true,
					});
					if ((await found(kind)).length)
						throw new Error(`Could not remove owned ${kind} resources.`);
				}
			}
		}
	}
}
