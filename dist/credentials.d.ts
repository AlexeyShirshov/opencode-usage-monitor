import { type OpenCodeCredential } from "./auth.js";
import type { CredentialReferenceV2 } from "./config-types.js";
import type { CredentialLease, NonSecretAccountMetadataReader, ProviderRegistration, ValidationResult } from "./providers/contracts.js";
type MaybePromise<T> = T | Promise<T>;
export interface OpenCodeCredentialSourceReader {
    readOpenCodeEntry(entry: string): MaybePromise<string | OpenCodeCredential | undefined>;
}
export interface EnvironmentCredentialSourceReader {
    readEnv(name: string): MaybePromise<string | undefined>;
}
export type CredentialSourceReaders = OpenCodeCredentialSourceReader & EnvironmentCredentialSourceReader;
export type CredentialResolution = Readonly<{
    ok: true;
    lease: CredentialLease;
    accountScope: string;
}> | Readonly<{
    ok: false;
    kind: "missing" | "config" | "source" | "superseded";
    message: string;
    epoch: number;
}>;
export interface CredentialResolver {
    resolve(registration: ProviderRegistration, reference?: CredentialReferenceV2): Promise<CredentialResolution>;
    dispose(): void;
}
export declare function createCredentialResolver(readers?: CredentialSourceReaders): CredentialResolver;
export declare function createNonSecretAccountMetadataReader(metadata: Readonly<Record<string, unknown>>, allowedKeys: readonly string[]): ValidationResult<NonSecretAccountMetadataReader>;
export {};
//# sourceMappingURL=credentials.d.ts.map