import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { ChartReport } from "./ChartReport.js";

function fixture(t) {
	const root = fs.mkdtempSync(path.join(os.tmpdir(), "helm-report-"));
	t.after(() => fs.rmSync(root, { recursive: true, force: true }));
	const helm = path.join(root, "helm");
	fs.writeFileSync(
		helm,
		`#!/bin/sh
case "$1" in
  status) printf '%s' "$RELEASE" ;;
  test) exit "$TEST_STATUS" ;;
esac
`,
		{ mode: 0o700 },
	);
	const report = new ChartReport(root);
	const env = report.environment(
		path.resolve(import.meta.dirname, ".."),
		helm,
		"testing",
	);
	return {
		report,
		run(args, hooks = [], status = 0) {
			const result = spawnSync("helm", args, {
				env: {
					...env,
					TEST_STATUS: String(status),
					RELEASE: JSON.stringify({ hooks, config: "private" }),
				},
			});
			assert.equal(result.status, status, result.stderr.toString());
		},
	};
}

describe("ChartReport", () => {
	it("records an installation without counting an unexecuted hook as a test", (t) => {
		// Arrange
		const { report, run } = fixture(t);
		run(["install", "example", "chart", "--values", "overlay.yaml"]);

		// Act
		run(
			["test", "example"],
			[
				{ kind: "Pod", events: ["test"], last_run: {} },
				{ kind: "Job", events: ["test"], last_run: { phase: "Running" } },
			],
		);
		const result = report.prepare({ chart: "example" });

		// Assert
		assert.deepEqual(result.subject.installations, [
			{ scenario: "defaults", installed: true, hooks: 0 },
		]);
		assert.deepEqual(result.reports, [{ kind: "test", optional: true }]);
		assert.equal(
			fs.existsSync(path.join(report.directory, "helm.json")),
			false,
		);
	});

	it("retains completed hooks by scenario, preserves the failing exit code and omits release values", (t) => {
		// Arrange
		const { report, run } = fixture(t);
		const hook = {
			name: "connection",
			events: ["test"],
			last_run: {
				phase: "Succeeded",
				started_at: "2026-01-01T10:00:00Z",
				completed_at: "2026-01-01T10:00:01Z",
			},
		};

		// Act
		for (const scenario of ["base", "ingress"]) {
			run([
				"install",
				"example",
				"chart",
				"--values",
				`chart/ci/${scenario}-values.yaml`,
			]);
			const failed = scenario === "ingress";
			if (failed) hook.last_run.phase = "Failed";
			run(
				["test", "example"],
				[
					{ ...hook, kind: "NetworkPolicy" },
					{ ...hook, kind: failed ? "Job" : "Pod" },
					{ ...hook, kind: "Job", events: ["post-install"] },
				],
				failed ? 7 : 0,
			);
		}
		report.prepare({ chart: "example" });

		// Assert
		const { results } = JSON.parse(
			fs.readFileSync(path.join(report.directory, "helm.json")),
		);
		assert.equal(results.summary.passed, 1);
		assert.equal(results.summary.failed, 1);
		assert.deepEqual(
			results.tests.map((test) => [test.suite[0], test.status, test.duration]),
			[
				["base-values.yaml", "passed", 1000],
				["ingress-values.yaml", "failed", 1000],
			],
		);
		assert.doesNotMatch(fs.readFileSync(report.events, "utf8"), /private/);
	});
});
