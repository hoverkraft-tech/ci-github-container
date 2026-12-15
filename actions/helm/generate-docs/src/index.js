export { DocumentationChanges } from "./DocumentationChanges.js";

export async function formatDocumentation(options) {
	const { DocumentationFormatter } = await import(
		"./DocumentationFormatter.js"
	);
	await new DocumentationFormatter(options).format();
}
