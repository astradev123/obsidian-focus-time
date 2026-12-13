/**
 * The plugin runs inside Obsidian's renderer, where `window` always exists.
 * The unit tests run in plain Node, so give them a `window` to talk to.
 */
const globalScope = globalThis as unknown as {window?: unknown};

if (typeof globalScope.window === "undefined") {
	globalScope.window = globalThis;
}

export {};
