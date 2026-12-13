import { App } from "obsidian";

function randomId(length: number): string {
	const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
	let result = "";
	for (let i = 0; i < length; i++) {
		result += alphabet[Math.floor(Math.random() * alphabet.length)];
	}
	return result;
}

/**
 * Device id is stored through Obsidian's local storage API, which is scoped to
 * this device and never synced, so two devices can never write the same event
 * shard.
 */
export function resolveDeviceId(app: App, vaultName: string): string {
	const key = `focus-time:device-id:${vaultName}`;
	let existing: unknown = null;
	try {
		existing = app.loadLocalStorage(key);
	} catch {
		// A value written by 1.x (plain string under the same key) may not be
		// readable through this API; fall through so it gets overwritten.
		existing = null;
	}

	if (typeof existing === "string" && /^[a-z0-9]{4,12}$/.test(existing)) {
		return existing;
	}

	const id = randomId(6);
	try {
		app.saveLocalStorage(key, id);
	} catch {
		// Storage unavailable: keep the id for this session only.
	}
	return id;
}
