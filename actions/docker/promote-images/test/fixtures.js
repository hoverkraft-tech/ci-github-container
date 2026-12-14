import { createHash } from "node:crypto";

export const raw =
	'{"schemaVersion":2,"mediaType":"application/vnd.oci.image.manifest.v1+json","config":{}}';
export const digest = `sha256:${createHash("sha256").update(raw).digest("hex")}`;
export const context = {
	repo: { owner: "example", repo: "application" },
	sha: "a".repeat(40),
	ref: "refs/heads/main",
	eventName: "push",
	payload: {},
	serverUrl: "https://github.com",
};
export const extraDestination = "docker.io/example/backend:1.2.3";

export function candidate(name = "backend", imageDigest = digest) {
	const repository = `example/application/${name}`;
	const base = `ghcr.io/${repository}`;
	const tag = "candidate-10-20-1-12345678-1234-1234-1234-123456789abc";
	return {
		name,
		registry: "ghcr.io",
		repository,
		digest: imageDigest,
		tags: [tag],
		images: [`${base}:${tag}@${imageDigest}`],
		platforms: ["linux/amd64"],
		"multi-platform": false,
		candidate: {
			destinations: [`${base}:main`, `${base}:latest`],
			source: { repository: "example/application", revision: context.sha },
			run: { id: "20", attempt: "1" },
		},
	};
}

export function claim(overrides = {}) {
	return {
		schema: 1,
		runId: "20",
		attempt: "1",
		createdAt: "2026-11-12T10:00:00Z",
		destinations: {
			"ghcr.io/example/application/backend:main": digest,
			"ghcr.io/example/application/backend:latest": digest,
		},
		...overrides,
	};
}
