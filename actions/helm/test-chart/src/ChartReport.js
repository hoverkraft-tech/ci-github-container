import fs from "node:fs";
import path from "node:path";

/** Installations are checks. Only executed Helm test hooks count as tests. */
export class ChartReport {
	constructor(directory) {
		this.directory = directory;
		this.events = path.join(directory, "events");
	}

	environment(actionPath, helm, namespace) {
		return {
			PATH: [
				path.join(actionPath, "bin"),
				path.dirname(process.execPath),
				process.env.PATH,
			].join(path.delimiter),
			HELM_EXECUTABLE: helm,
			TEST_NAMESPACE: namespace,
			CHART_EVENTS: this.events,
		};
	}

	prepare(variant) {
		const installations = [];
		const tests = [];
		const events = fs.existsSync(this.events)
			? fs.readFileSync(this.events, "utf8")
			: "";
		for (const line of events.split("\n").filter(Boolean)) {
			const { scenario, installed, hooks } = JSON.parse(line);
			if (scenario) {
				installations.push({ scenario, installed });
				continue;
			}
			const installation = installations.at(-1);
			installation.hooks = hooks.length;
			for (const hook of hooks)
				tests.push(ChartReport.test(installation.scenario, hook));
		}
		if (tests.length) this.writeTests(tests);
		return {
			name: "Helm install and test",
			variant,
			subject: { kind: "chart", name: variant.chart, installations },
			reports: [{ kind: "test", optional: !tests.length }],
		};
	}

	static test(scenario, { name, run }) {
		const start = Date.parse(run.started_at);
		const stop = Date.parse(run.completed_at);
		return {
			name,
			suite: [scenario],
			status: run.phase === "Succeeded" ? "passed" : "failed",
			start,
			stop,
			duration: stop - start,
		};
	}

	writeTests(tests) {
		const passed = tests.filter((test) => test.status === "passed").length;
		const summary = {
			tests: tests.length,
			passed,
			failed: tests.length - passed,
			skipped: 0,
			pending: 0,
			other: 0,
			start: Math.min(...tests.map((test) => test.start)),
			stop: Math.max(...tests.map((test) => test.stop)),
		};
		const report = {
			reportFormat: "CTRF",
			specVersion: "0.3.0",
			results: { tool: { name: "Helm" }, summary, tests },
		};
		fs.writeFileSync(
			path.join(this.directory, "helm.json"),
			JSON.stringify(report),
		);
	}
}
