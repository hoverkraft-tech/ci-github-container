import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Tooling } from "./Tooling.js";

describe("Tooling", () => {
	it("rejects a tool whose bytes do not match the published checksum", () => {
		assert.throws(
			() =>
				Tooling.verify(Buffer.from("wrong"), `${"a".repeat(64)}  goss`, "goss"),
			/SHA-256 verification failed/,
		);
	});
});
