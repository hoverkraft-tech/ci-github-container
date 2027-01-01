import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { formatDocumentation } from "./index.js";

function fixture(t) {
	const directory = fs.mkdtempSync(path.join(os.tmpdir(), "helm-docs-"));
	t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
	const workingDirectory = path.join(directory, "chart with spaces");
	fs.mkdirSync(workingDirectory);
	const write = (file, data) => {
		const target = path.join(workingDirectory, file);
		fs.mkdirSync(path.dirname(target), { recursive: true });
		fs.writeFileSync(
			target,
			typeof data === "string" ? data : JSON.stringify(data),
		);
		return target;
	};
	const warnings = [];
	const errors = [];
	const options = {
		workingDirectory,
		textlintConfig: write(".textlintrc", {
			rules: { terminology: true },
			filters: { comments: true },
			plugins: { "@textlint/markdown": true },
		}),
		markdownlintConfig: write(".markdownlint.json", {
			default: true,
			"line-length": false,
		}),
		core: {
			info: () => {},
			warning: (text) => warnings.push(text),
			error: (text) => errors.push(text),
		},
	};
	write("README.md", "# Chart\n\nThis uses javascript.\n");
	return {
		options,
		write,
		warnings,
		errors,
		read: (file) => fs.readFileSync(path.join(workingDirectory, file), "utf8"),
	};
}

describe("helm/generate-docs", () => {
	it("formats default Markdown, nested docs, embedded JSON and supplied YAML without package installation", async (t) => {
		// Arrange
		const f = fixture(t);
		f.write("child/README.md", '# Child\n\n```json\n{"count":1}\n```\n');
		f.options.valuesFile = f.write("values.yaml", "replicas:   2\n");

		// Act
		await formatDocumentation(f.options);

		// Assert
		assert.match(f.read("README.md"), /JavaScript/);
		assert.match(f.read("child/README.md"), /"count": 1/);
		assert.equal(f.read("values.yaml"), "replicas: 2\n");
		assert.deepEqual(f.errors, []);
		assert.equal(
			fs.existsSync(path.join(f.options.workingDirectory, "node_modules")),
			false,
		);
	});

	it("retains terminology options, relative dictionaries and inline comment filters", async (t) => {
		// Arrange
		const f = fixture(t);
		f.write("terms.jsonc", '// Caller dictionary\n["Acme"]');
		f.write(".textlintrc", {
			rules: {
				"textlint-rule-terminology": {
					defaultTerms: false,
					terms: "./terms.jsonc",
				},
			},
			filters: { "textlint-filter-rule-comments": true },
			plugins: ["@textlint/markdown"],
		});
		f.write(
			"README.md",
			"# Chart\n\nUse acme and javascript.\n\n<!-- textlint-disable -->\nUse acme here.\n<!-- textlint-enable -->\n",
		);

		// Act
		await formatDocumentation(f.options);

		// Assert
		assert.match(f.read("README.md"), /Use Acme and javascript/);
		assert.match(f.read("README.md"), /Use acme here/);
	});

	it("honors disabled rules, ignore files and per-file Prettier configuration", async (t) => {
		// Arrange
		const f = fixture(t);
		f.write(".textlintrc", { rules: { terminology: false } });
		f.write(".prettierignore", "ignored.md\n");
		f.write(".textlintignore", "ignored.md\n");
		f.write(".markdownlint-cli2.jsonc", { ignores: ["ignored.md"] });
		f.write("ignored.md", "#ignored\n");
		f.write("node_modules/caller-package/README.md", "Use javascript.\n");
		f.write(".git/README.md", "Use javascript.\n");
		f.write(".prettierrc.json", { tabWidth: 4 });
		f.options.valuesFile = f.write("values.yaml", "parent:\n  child:  1\n");

		// Act
		await formatDocumentation(f.options);

		// Assert
		assert.match(f.read("README.md"), /javascript/);
		assert.equal(f.read("ignored.md"), "#ignored\n");
		assert.equal(
			f.read("node_modules/caller-package/README.md"),
			"Use javascript.\n",
		);
		assert.equal(f.read(".git/README.md"), "Use javascript.\n");
		assert.equal(f.read("values.yaml"), "parent:\n    child: 1\n");
	});

	it("formats hidden Markdown files and skips directories with a Markdown suffix", async (t) => {
		// Arrange
		const f = fixture(t);
		f.write(".hidden/guide.md", "# Guide\n\nUse javascript.\n");
		f.write("assets.md/image.txt", "not Markdown");

		// Act
		await formatDocumentation(f.options);

		// Assert
		assert.match(f.read(".hidden/guide.md"), /JavaScript/);
		assert.equal(f.read("assets.md/image.txt"), "not Markdown");
	});

	it("uses configured Markdown options for caller rules and leaves unfixable files untouched", async (t) => {
		// Arrange
		const f = fixture(t);
		// The punctuation before the closing ** requires CJK-friendly emphasis.
		const readme = f.write("README.md", "# Chart\n\n**重要。**です\n");
		fs.utimesSync(readme, 0, 0);
		f.write(
			"custom-rule.cjs",
			`const report = context => ({
		[context.Syntax.Strong](node) { context.report(node, new context.RuleError('custom caller policy')); }
	}); module.exports = { linter: report, fixer: report };`,
		);
		f.write(".textlintrc", {
			plugins: { "@textlint/markdown": { cjkFriendlyEmphasis: true } },
			rules: { "./custom-rule.cjs": true },
		});

		// Act and assert
		await assert.rejects(formatDocumentation(f.options), /unfixable errors/);
		assert.ok(
			f.errors.some((message) => message.includes("custom caller policy")),
		);
		assert.equal(fs.statSync(readme).mtimeMs, 0);
	});

	it("reports informational Textlint findings as notices without blocking formatting", async (t) => {
		// Arrange
		const f = fixture(t);
		const notices = [];
		f.options.core.notice = (message) => notices.push(message);
		f.write(
			"hint.cjs",
			`const hint = ({ Syntax, report, RuleError }) => ({
		[Syntax.Document](node) { report(node, new RuleError("style hint", { severity: "info" })); }
	}); module.exports = { linter: hint, fixer: hint };`,
		);
		f.write(".textlintrc", { rules: { "./hint.cjs": true } });

		// Act
		await formatDocumentation(f.options);

		// Assert
		assert.deepEqual(notices, ["style hint"]);
	});

	it("loads caller-owned Prettier plugins", async (t) => {
		// Arrange
		const f = fixture(t);
		f.write(
			"custom-prettier.cjs",
			`module.exports = {
		parsers: { custom: { parse: text => ({ text }), astFormat: 'custom', locStart: () => 0, locEnd: node => node.text.length } },
		printers: { custom: { print: () => 'custom formatting\\n' } }
	};`,
		);
		f.write(
			".prettierrc.cjs",
			"module.exports = { plugins: ['./custom-prettier.cjs'], parser: 'custom' };\n",
		);

		// Act
		await formatDocumentation(f.options);

		// Assert
		assert.equal(f.read("README.md"), "custom formatting\n");
	});

	it("keeps unfixable Markdown style findings advisory", async (t) => {
		// Arrange
		const f = fixture(t);
		f.write("README.md", "# Chart\n\n```\nexample\n```\n");

		// Act
		await formatDocumentation(f.options);

		// Assert
		assert.ok(f.warnings.some((message) => message.includes("MD040")));
	});

	for (const [label, config] of [
		["invalid config", "{broken"],
		["missing rule", { rules: { "missing-caller-rule": true } }],
	]) {
		it(`fails on ${label} before editing documentation`, async (t) => {
			// Arrange
			const f = fixture(t);
			f.write(".textlintrc", config);
			const before = f.read("README.md");

			// Act and assert
			await assert.rejects(formatDocumentation(f.options));
			assert.equal(f.read("README.md"), before);
		});
	}

	it("fails for invalid values-file YAML", async (t) => {
		// Arrange
		const f = fixture(t);
		f.options.valuesFile = f.write("values.yaml", "broken: [\n");

		// Act and assert
		await assert.rejects(formatDocumentation(f.options));
	});

	it("loads caller-owned Markdownlint configuration and custom rules", async (t) => {
		// Arrange
		const f = fixture(t);
		f.write(
			".markdownlint-cli2.cjs",
			`module.exports = {
        customRules: [{ names: ['custom-rule'], description: 'caller markdown policy', tags: ['test'],
            function: (params, onError) => onError({lineNumber: 1}) }]
    };`,
		);

		// Act
		await formatDocumentation(f.options);

		// Assert
		assert.ok(
			f.warnings.some((message) => message.includes("caller markdown policy")),
		);
	});
});
