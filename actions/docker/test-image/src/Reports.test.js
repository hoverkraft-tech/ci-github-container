import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fixture, passingReport } from "../test/fixtures.js";
import { Reports } from "./Reports.js";

test("requires fresh files for every explicit report selection and preserves originals", async (t) => {
	const { directory } = fixture(t, {
		"junit.xml": passingReport,
		"old.xml": passingReport,
	});
	const file = path.join(directory, "junit.xml");
	const baseline = { [file]: Reports.fingerprint(file) };
	assert.throws(() => Reports.validate([file], baseline), /Stale/);
	await assert.rejects(
		Reports.select(directory, "junit.xml;missing.xml"),
		/No current/,
	);
	assert.deepEqual(await Reports.select(directory, "*.xml\n!old.xml"), [file]);
	assert.equal(readFileSync(file, "utf8"), passingReport);
	writeFileSync(file, passingReport.replace("ready", "current run"));
	assert.deepEqual(Reports.validate([file], baseline), {
		executed: 1,
		skipped: 0,
		failed: 0,
	});
});

test("rejects malformed, non-JUnit, empty, skipped-only and failed validation results", (t) => {
	const { directory } = fixture(t);
	const file = path.join(directory, "junit.xml");
	const invalid = [
		"<testsuite>",
		"<coverage/>",
		'<!DOCTYPE testsuite [<!ENTITY x "bad">]><testsuite/>',
		"<testsuite/>",
		'<testsuite><testcase name="skip"><skipped/></testcase></testsuite>',
		'<testsuite><testcase name="fail"><failure>broken</failure></testcase></testsuite>',
		'<testsuite errors="1"><testcase name="ok"/></testsuite>',
	];
	for (const content of invalid) {
		writeFileSync(file, content);
		assert.throws(() => Reports.validate([file]));
	}
	writeFileSync(
		file,
		'<testsuites failures="1"><testsuite failures="1"><testcase><failure>broken</failure></testcase></testsuite></testsuites>',
	);
	assert.deepEqual(new Reports(file).inspect(), {
		executed: 1,
		skipped: 0,
		failed: 1,
	});
	writeFileSync(
		file,
		'<testsuites><testsuite><testsuite><testcase name="ok"/><testcase name="skip"><skipped/></testcase></testsuite></testsuite></testsuites>',
	);
	assert.deepEqual(Reports.validate([file]), {
		executed: 1,
		skipped: 1,
		failed: 0,
	});
});
