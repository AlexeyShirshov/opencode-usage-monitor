import { chmodSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

// Optional ChatGPT web-session access token (single line). Obtained locally
// from an authenticated chatgpt.com browser session; never provider
// credentials from OpenCode storage.
export function webTokenPath(): string {
	return (
		process.env.USAGE_MONITOR_WEB_TOKEN_PATH ??
		join(homedir(), ".config/opencode/usage-monitor-web-token.txt")
	);
}

export function readWebToken(path: string = webTokenPath()): string | undefined {
	try {
		const token = readFileSync(path, "utf8").trim();
		return token.length > 0 ? token : undefined;
	} catch {
		return undefined;
	}
}

export function validateWebToken(token: string): number {
	const parts = token.split(".");
	if (parts.length !== 3 || parts.some((part) => part.length === 0)) {
		throw new Error("web token is not a JWT");
	}
	let claims: unknown;
	try {
		claims = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
	} catch {
		throw new Error("web token payload is not valid JSON");
	}
	const exp =
		claims && typeof claims === "object"
			? (claims as Record<string, unknown>).exp
			: undefined;
	if (typeof exp !== "number" || !Number.isFinite(exp)) {
		throw new Error("web token has no expiry claim");
	}
	if (exp * 1000 <= Date.now()) {
		throw new Error("web token is expired");
	}
	return exp * 1000;
}

export function writeWebToken(
	token: string,
	path: string = webTokenPath(),
): number {
	const trimmed = token.trim();
	const expiresAtMs = validateWebToken(trimmed);
	writeFileSync(path, `${trimmed}\n`, { mode: 0o600 });
	try {
		chmodSync(path, 0o600);
	} catch {
		// Best effort: mode on creation already restricts a fresh file.
	}
	return expiresAtMs;
}
