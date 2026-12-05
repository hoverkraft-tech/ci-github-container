import {
	copyFileSync,
	existsSync,
	lstatSync,
	mkdirSync,
	realpathSync,
} from "node:fs";
import path from "node:path";
import { Reports } from "./Reports.js";

export class ContainerReports {
	constructor(state) {
		this.state = state;
	}
	reportDefinition(workspace, mapping) {
		const { state } = this;
		if (!state.imageId || !state.platform)
			throw new Error("Resolve the image before registering its test reports.");
		const project =
			path
				.relative(realpathSync(workspace), state.workingDirectory)
				.split(path.sep)
				.join("/") || ".";
		return {
			name: "Container image tests",
			project,
			variant: {
				engine: state.engine,
				platform: state.platform,
			},
			subject: {
				kind: "image",
				name: state.image,
				digest: state.imageId,
				engine: state.engine,
				platform: state.platform,
			},
			reports: [
				{ kind: "test", pattern: "junit.xml" },
				...(state.reportFile
					? [{ kind: "test", pattern: "additional/*.xml", optional: true }]
					: []),
			],
			"path-mapping": mapping
				? JSON.parse(mapping)
				: state.engine === "testcontainers-node"
					? { "/workspace/image": project }
					: {},
		};
	}

	async stageReports(directory) {
		const copy = (source, destination) => {
			if (!lstatSync(source).isFile())
				throw new Error(
					"Native reports must be regular files without symlinks.",
				);
			Reports.fingerprint(source);
			copyFileSync(source, destination);
		};
		// Keep the engine's evidence even if an additional required report is missing.
		if (existsSync(this.state.junit))
			copy(this.state.junit, path.join(directory, "junit.xml"));
		const files = await this.reportFiles();
		const additional = files.filter(
			(file) => path.resolve(file) !== path.resolve(this.state.junit),
		);
		if (additional.length) mkdirSync(path.join(directory, "additional"));
		for (const [index, file] of additional.entries())
			copy(file, path.join(directory, "additional", `${index}.xml`));
		return files;
	}

	async reportFiles() {
		const { state } = this;
		const files = state.reportFile
			? await Reports.select(state.workingDirectory, state.reportFile)
			: [state.junit];
		for (const file of files) {
			if (!existsSync(file))
				throw new Error(`Missing native test report: ${file}`);
			if (state.baseline[file] === Reports.fingerprint(file))
				throw new Error(`Stale report from before this invocation: ${file}`);
			new Reports(file).inspect();
		}
		return files;
	}

	result(files) {
		const { state } = this;
		if (!state.succeeded || !state.executed)
			throw new Error("Container tests did not succeed.");
		Reports.validate([state.junit]);
		const counts = Reports.validate(files, state.baseline);
		return {
			image: state.image,
			"identity-kind": state.identityKind,
			"image-id": state.imageId,
			engine: state.engine,
			suite: state.workingDirectory,
			platform: state.platform,
			"daemon-platform": state.daemonPlatform,
			run: state.run,
			attempt: state.attempt,
			tests: counts,
			reports: files,
			logs: path.join(state.directory, "diagnostics"),
		};
	}
}
