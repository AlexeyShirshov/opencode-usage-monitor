import type { CredentialEntry } from "@opencode/client";
import type { Plugin } from "@opencode/plugin/tui";
import type { OpenCodeCredential } from "./auth.js";
export type V2CredentialEntry = CredentialEntry;
export type V2CredentialClient = Readonly<{
    credential: Pick<Plugin.Context["client"]["credential"], "list">;
}>;
export interface V2OpenCodeCredentialReader {
    (entry: string): Promise<OpenCodeCredential | undefined>;
    invalidate(): void;
}
export type V2CredentialSourceOptions = Readonly<{
    client: V2CredentialClient;
    /** How long normalized credential projections stay cached. */
    ttlMs?: number;
    now?: () => number;
}>;
export declare function createV2OpenCodeCredentialReader(options: V2CredentialSourceOptions): V2OpenCodeCredentialReader;
export declare function projectV2CredentialValue(value: unknown): OpenCodeCredential | undefined;
//# sourceMappingURL=auth-v2.d.ts.map