import { spawn, spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";

import { validateWebToken, writeWebToken } from "./web-token.js";

export type WebTokenRenewalOptions = Readonly<{
	onSaved?: () => void;
	onClose?: () => void;
	timeoutMs?: number;
	tokenPath?: string;
	openBrowser?: ((url: string) => void) | false;
}>;

export type WebTokenRenewalSession = {
	port: number;
	url: string;
	ready: Promise<void>;
	close(): void;
	/** Re-run the browser opener for `url` (e.g. the first auto-open was missed). */
	reopenBrowser(): void;
};

// Inactivity window, refreshed on every request: the user may need minutes
// to switch to chatgpt.com, run the snippet, and come back.
const DEFAULT_TIMEOUT_MS = 15 * 60 * 1000;
const MAX_BODY_BYTES = 16 * 1024;

export function startWebTokenRenewalSession(
	options: WebTokenRenewalOptions = {},
): WebTokenRenewalSession {
	const secret = randomUUID();
	let closed = false;
	let saved = false;

	const session: WebTokenRenewalSession = {
		port: 0,
		url: "",
		ready: Promise.resolve(),
		close: () => closeServer(),
		reopenBrowser: () => {
			if (!closed && session.url) invokeOpener(session.url);
		},
	};

	const server = createServer((req, res) => {
		armTimer();
		res.setHeader("Access-Control-Allow-Origin", "*");
		res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
		res.setHeader("Access-Control-Allow-Headers", "Content-Type");

		if (req.method === "OPTIONS") {
			res.writeHead(204);
			res.end();
			return;
		}

		if (req.method === "GET" && req.url === `/renew/${secret}`) {
			const snippet = renewSnippet();
			const bookmarklet = `javascript:${encodeURIComponent(snippet)}`;
			res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
			res.end(renewalPage(snippet, bookmarklet, secret));
			return;
		}

		if (req.method === "POST" && req.url === `/token/${secret}`) {
			const chunks: Buffer[] = [];
			let size = 0;
			req.on("data", (chunk: Buffer) => {
				size += chunk.length;
				if (size > MAX_BODY_BYTES) {
					req.destroy();
					return;
				}
				chunks.push(chunk);
			});
			req.on("end", () => {
				try {
					const body = JSON.parse(Buffer.concat(chunks).toString("utf8")) as {
						accessToken?: unknown;
					};
					if (typeof body.accessToken !== "string") {
						throw new Error("accessToken is required");
					}
					const expiresAtMs = writeWebToken(body.accessToken, options.tokenPath);
					saved = true;
					res.writeHead(200, { "Content-Type": "application/json" });
					res.end(
						JSON.stringify({
							ok: true,
							expiresAt: new Date(expiresAtMs).toISOString(),
						}),
					);
					options.onSaved?.();
					setTimeout(() => closeServer(), 50);
				} catch (error: unknown) {
					const message =
						error instanceof Error ? error.message : "invalid token payload";
					res.writeHead(400, { "Content-Type": "application/json" });
					res.end(JSON.stringify({ ok: false, error: message }));
				}
			});
			return;
		}

		res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
		res.end("not found");
	});

	let timer: ReturnType<typeof setTimeout> | undefined;

	function armTimer(): void {
		if (closed) return;
		if (timer) clearTimeout(timer);
		timer = setTimeout(() => closeServer(), options.timeoutMs ?? DEFAULT_TIMEOUT_MS);
		if (typeof timer.unref === "function") timer.unref();
	}
	armTimer();

	function invokeOpener(url: string): void {
		if (options.openBrowser === false) return;
		try {
			(options.openBrowser ?? openDefaultBrowser)(url);
		} catch {
			// A failed opener must not break the renewal listener; clicking
			// the pending panel line re-runs the opener for this session.
		}
	}

	function closeServer(): void {
		if (closed) return;
		closed = true;
		if (timer) clearTimeout(timer);
		server.close(() => undefined);
		options.onClose?.();
	}

	session.ready = new Promise<void>((resolve, reject) => {
		server.once("error", reject);
		server.listen(0, "127.0.0.1", () => {
			server.removeAllListeners("error");
			const address = server.address();
			if (!address || typeof address === "string") {
				reject(new Error("renewal server has no TCP address"));
				return;
			}
			session.port = address.port;
			session.url = `http://127.0.0.1:${address.port}/renew/${secret}`;
			if (options.openBrowser !== false) {
				invokeOpener(session.url);
			}
			resolve();
		});
	});

	return session;
}

// The snippet runs on chatgpt.com, whose Content Security Policy
// (connect-src) blocks fetch() to 127.0.0.1 outright, so it must not POST
// to the renewal server directly. Instead it copies the session token to
// the clipboard; the user pastes it into the renewal page, which POSTs it
// to itself (same origin, no CSP restriction on this served page).
function renewSnippet(): string {
	return [
		"(async () => {",
		"  const s = await (await fetch('/api/auth/session')).json();",
		"  if (!s.accessToken) {",
		"    alert('usage-monitor: no accessToken in session - make sure you are logged in to chatgpt.com.');",
		"    return;",
		"  }",
		"  try {",
		"    // DevTools console copy() bypasses the page-focus requirement that",
		"    // makes navigator.clipboard fail with 'Document is not focused'.",
		"    if (typeof copy === 'function') {",
		"      copy(s.accessToken);",
		"    } else {",
		"      await navigator.clipboard.writeText(s.accessToken);",
		"    }",
		"    alert('usage-monitor web token copied to clipboard. Paste it into the renewal page and click Save token.');",
		"  } catch {",
		"    const ta = document.createElement('textarea');",
		"    ta.value = s.accessToken;",
		"    document.body.appendChild(ta);",
		"    ta.focus();",
		"    ta.select();",
		"    const copied = document.execCommand('copy');",
		"    ta.remove();",
		"    if (copied) {",
		"      alert('usage-monitor web token copied to clipboard. Paste it into the renewal page and click Save token.');",
		"    } else {",
		"      prompt('usage-monitor: clipboard copy failed. Copy this web token, then paste it into the renewal page:', s.accessToken);",
		"    }",
		"  }",
		"})();",
	].join("\n");
}

function renewalPage(snippet: string, bookmarklet: string, secret: string): string {
	return [
		"<!doctype html><html><head><meta charset=\"utf-8\">",
		"<title>Usage Monitor - renew OpenAI web token</title></head><body>",
		"<h1>Renew OpenAI web token</h1>",
		"<p>1. <a href=\"https://chatgpt.com/\" target=\"_blank\" rel=\"noreferrer\">Open chatgpt.com</a> while logged in.</p>",
		"<p>2. On that page, open DevTools Console, type <code>allow pasting</code> if asked, and paste the snippet below. It copies your session token to the clipboard. (chatgpt.com blocks pages from calling 127.0.0.1 directly under its Content Security Policy, so the token travels via the clipboard instead of a network request from chatgpt.com.)</p>",
		`<pre>${escapeHtml(snippet)}</pre>`,
		`<p>Or drag this bookmarklet to your bookmarks bar and click it on chatgpt.com: <a href="${escapeHtml(bookmarklet)}">Renew usage-monitor token</a></p>`,
		"<p>3. Paste the copied token into the box below and click Save token. It is sent only to this local page (127.0.0.1), saved to <code>~/.config/opencode/usage-monitor-web-token.txt</code>, and this server then shuts down.</p>",
		`<p><textarea id="token" rows="3" cols="80" autofocus placeholder="Paste the copied web token here"></textarea></p>`,
		`<p><button id="save" type="button">Save token</button></p>`,
		`<p id="status"></p>`,
		`<script>
document.getElementById('save').addEventListener('click', async () => {
  const status = document.getElementById('status');
  const token = document.getElementById('token').value.trim();
  if (!token) {
    status.textContent = 'Paste the copied web token first.';
    return;
  }
  try {
    const r = await fetch(${JSON.stringify(`/token/${secret}`)}, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accessToken: token }),
    });
    const data = await r.json().catch(() => ({}));
    status.textContent = r.ok
      ? 'Saved' + (data.expiresAt ? ' (expires ' + data.expiresAt + ')' : '') + '. You can close this tab.'
      : 'Failed: ' + (data.error || r.status);
  } catch (error) {
    status.textContent = 'Failed: ' + error;
  }
});
</script>`,
		"</body></html>",
	].join("\n");
}

function escapeHtml(value: string): string {
	return value
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;");
}

function openDefaultBrowser(url: string): void {
	const candidates: Array<readonly [string, readonly string[]]> =
		process.platform === "darwin"
			? [["open", [url]]]
			: process.platform === "win32"
				? [["cmd", ["/c", "start", "", url]]]
				: [
						["xdg-open", [url]],
						["wslview", [url]],
						["explorer.exe", [url]],
					];
	const [first, ...rest] = candidates as [
		readonly [string, readonly string[]],
		...(readonly [string, readonly string[]])[],
	];
	const trySpawn = (index: number): void => {
		const candidate = index === 0 ? first : rest[index - 1];
		if (!candidate) return;
		const child = spawn(candidate[0], [...candidate[1]], {
			detached: true,
			stdio: "ignore",
		});
		child.on("error", () => trySpawn(index + 1));
		child.unref();
	};
	trySpawn(0);
}

export type ImportClipboardOptions = Readonly<{
	tokenPath?: string;
	readClipboard?: () => string;
}>;

/** True on native Windows and under WSL (Windows interop available). */
export function windowsClipboardAvailable(release: string = readOsRelease()): boolean {
	return process.platform === "win32" || /microsoft/i.test(release);
}

function readOsRelease(): string {
	try {
		return readFileSync("/proc/sys/kernel/osrelease", "utf8");
	} catch {
		return "";
	}
}

function defaultReadWindowsClipboard(): string {
	const exe =
		process.platform === "win32"
			? "powershell.exe"
			: "/mnt/c/Windows/System32/WindowsPowerShell/v1.0/powershell.exe";
	const result = spawnSync(exe, ["-NoProfile", "-Command", "Get-Clipboard -Raw"], {
		encoding: "utf8",
		timeout: 15_000,
	});
	if (result.error) throw result.error;
	return result.stdout ?? "";
}

/**
 * Import a web token previously copied to the Windows clipboard (e.g. by
 * the console snippet on chatgpt.com). This transport needs no browser
 * connection to the local renewal server, so it also works when a system
 * proxy or browser quirk keeps the browser from reaching loopback.
 * Returns the token expiry in ms; throws on invalid/empty clipboard.
 */
export function importWebTokenFromClipboard(
	options: ImportClipboardOptions = {},
): number {
	const raw = (options.readClipboard ?? defaultReadWindowsClipboard)();
	const token = raw.trim();
	if (!token) throw new Error("clipboard is empty");
	return writeWebToken(token, options.tokenPath);
}

export { validateWebToken };
