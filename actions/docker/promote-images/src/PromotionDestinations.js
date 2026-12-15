import assert from "node:assert/strict";
import { promotionContract } from "./contract.js";

function parseObject(raw, name) {
	let value;
	try {
		value = JSON.parse(raw);
	} catch {
		throw new Error(`${name} must be a JSON object`);
	}
	assert(
		value && typeof value === "object" && !Array.isArray(value),
		`${name} must be a JSON object`,
	);
	return value;
}

function copyTargets(images, value) {
	if (!value) return {};
	if (value.trimStart().startsWith("{")) return parseObject(value, "copy-to");
	const names = Object.keys(images);
	assert.equal(
		names.length,
		1,
		"With multiple images, copy-to must map each image name to its target",
	);
	return { [names[0]]: value };
}

class PromotionDestinations {
	constructor(images, copyTo = "") {
		this.images = images;
		this.additional = copyTargets(images, copyTo);
		this.claim = promotionContract.destinations(images);
		this.registries = new Set();
		this.requiresCopy = false;
		const pattern =
			/^(?<registry>[a-z0-9]+(?:[.-][a-z0-9]+)*(?::[0-9]+)?)\/(?<repository>[a-z0-9]+(?:(?:[._]|__|-+)[a-z0-9]+)*(?:\/[a-z0-9]+(?:(?:[._]|__|-+)[a-z0-9]+)*)*):(?<tag>[\w][\w.-]{0,127})$/;
		for (const [name, targets] of Object.entries(this.additional)) {
			assert(
				Object.hasOwn(images, name),
				"copy-to must identify a validated image",
			);
			const destinations = typeof targets === "string" ? [targets] : targets;
			assert(
				Array.isArray(destinations) && destinations.length > 0,
				"copy-to requires a tagged reference or a nonempty list for each image",
			);
			this.additional[name] = destinations;
			const image = images[name];
			for (const destination of destinations) {
				assert(
					typeof destination === "string" && destination === destination.trim(),
					"Destination references must be strings without surrounding whitespace",
				);
				const match = destination.match(pattern);
				assert(
					match,
					"copy-to requires a tagged image such as docker.io/example/app:1.2.3",
				);
				const { registry, repository, tag } = match.groups;
				assert(
					registry.includes(".") ||
						registry.includes(":") ||
						registry === "localhost",
					"copy-to requires an explicit registry",
				);
				assert(
					!tag.startsWith("candidate-"),
					"copy-to cannot overwrite candidate tags",
				);
				assert(
					!Object.hasOwn(this.claim, destination),
					"Duplicate publication destination",
				);
				this.claim[destination] = image.digest;
				if (registry !== image.registry) this.registries.add(registry);
				if (
					`${registry}/${repository}` !==
					`${image.registry}/${image.repository}`
				)
					this.requiresCopy = true;
			}
		}
	}

	authentication({ registry, username, password, credentials = "{}" }) {
		const extra = parseObject(credentials, "destination-credentials");
		for (const name of Object.keys(extra))
			assert(
				this.registries.has(name),
				"Credentials must identify a configured destination registry",
			);
		const registries = { push: registry };
		const usernames = { push: username };
		const passwords = { push: password };
		for (const name of this.registries) {
			const credential = extra[name];
			assert(
				credential &&
					typeof credential === "object" &&
					!Array.isArray(credential),
				"Explicit credentials are required for every additional registry",
			);
			assert(
				Object.keys(credential).every((key) =>
					["username", "password"].includes(key),
				),
				"Unknown destination credential field",
			);
			assert(
				typeof credential.username === "string" &&
					credential.username.trim() &&
					typeof credential.password === "string" &&
					credential.password.trim(),
				"Destination credentials require a username and password",
			);
			// Docker setup accepts named registry roles. Each destination gets its own
			// credentials; the source token must never become a fallback for another host.
			const role = `pull:${name}`;
			registries[role] = name;
			usernames[role] = credential.username;
			passwords[role] = credential.password;
		}
		return { registries, usernames, passwords };
	}

	references() {
		return Object.fromEntries(
			Object.entries(this.additional).map(([name, destinations]) => [
				name,
				destinations.map(
					(destination) => `${destination}@${this.images[name].digest}`,
				),
			]),
		);
	}
}

export { PromotionDestinations };
