import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

export const image = `sha256:${"a".repeat(64)}`;
export const passingReport =
	'<testsuites><testsuite name="image"><testcase name="ready"/></testsuite></testsuites>';

export function fixture(t, files = {}) {
	const root = mkdtempSync(path.join(tmpdir(), "test-image-"));
	t.after(() => rmSync(root, { recursive: true, force: true }));
	const directory = path.join(root, "suite with spaces");
	mkdirSync(directory);
	for (const [file, content] of Object.entries(files))
		writeFileSync(path.join(directory, file), content);
	return { root, directory };
}
