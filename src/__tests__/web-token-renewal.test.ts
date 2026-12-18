/// <reference types="bun" />

import { afterEach, describe, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
	validateWebToken,
	writeWebToken,
} from "../web-token.js";
import {
	startWebTokenRenewalSession,
	type WebTokenRenewalSession,
} from "../web-token-renewal.js";

function fakeJwt(expSeconds: number): string {
	const encode = (value: unknown) =>
		Buffer.from(JSON.stringify(value)).toString("base64url");
	return `${encode({ alg: "none" })}.${encode({ exp: expSeconds })}.sig`;
}

const futureJwt = () => fakeJwt(Math.floor(Date.now() / 1000) + 3600);
const expiredJwt = () => fakeJwt(Math.floor(Date.now() / 1000) - 3600);

let tempDir: string | undefined;
let session: WebTokenRenewalSession | undefined;

function tempTokenPath(): string {
	tempDir = mkdtempSync(join(tmpdir(), "usage-monitor-web-token-"));
	return join(tempDir, "usage-monitor-web-token.txt");
}

afterEach(() => {
	session?.close();
	session = undefined;
	if (tempDir) rmSync(tempDir, { recursive: true, force: true });
	tempDir = undefined;
});

describe("web token validation", () => {
	test("rejects non-JWT and expired tokens", () => {
		expect(() => validateWebToken("not-a-jwt")).toThrow("not a JWT");
		expect(() => validateWebToken(expiredJwt())).toThrow("expired");
	});

	test("accepts a future JWT and writes it with 0600 permissions", () => {
		const path = tempTokenPath();
		const token = futureJwt();
		const expiresAtMs = writeWebToken(token, path);
		expect(expiresAtMs).toBeGreaterThan(Date.now());
		expect(readFileSync(path, "utf8")).toBe(`${token}\n`);
		expect(statSync(path).mode & 0o777).toBe(0o600);
	});
});

describe("web token renewal session", () => {
	test("serves instructions and accepts only the secret token POST", async () => {
		const path = tempTokenPath();
		let saved = 0;
		session = startWebTokenRenewalSession({
			tokenPath: path,
			openBrowser: false,
			onSaved: () => {
				saved += 1;
			},
		});
		await session.ready;
		expect(session.port).toBeGreaterThan(0);

		const page = await fetch(session.url);
		expect(page.status).toBe(200);
		const pageText = await page.text();
		expect(pageText).toContain("chatgpt.com");
		expect(pageText).toContain(`127.0.0.1:${session.port}/token/`);

		const secret = session.url.split("/renew/")[1];
		const base = `http://127.0.0.1:${session.port}`;

		const wrongSecret = await fetch(`${base}/token/nope`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ accessToken: futureJwt() }),
		});
		expect(wrongSecret.status).toBe(404);

		const expired = await fetch(`${base}/token/${secret}`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ accessToken: expiredJwt() }),
		});
		expect(expired.status).toBe(400);
		expect(saved).toBe(0);

		const token = futureJwt();
		const ok = await fetch(`${base}/token/${secret}`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ accessToken: token }),
		});
		expect(ok.status).toBe(200);
		expect(saved).toBe(1);
		expect(readFileSync(path, "utf8")).toBe(`${token}\n`);

		const renewUrl = session.url;
		session.close();
		session = undefined;
		await new Promise((resolve) => setTimeout(resolve, 50));
		await expect(fetch(renewUrl)).rejects.toThrow();
	});
});
