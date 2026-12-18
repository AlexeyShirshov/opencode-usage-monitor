import type { CacheScopeMetadata } from "./providers/contracts.js";
import type { StandardUsageProvider } from "./providers/types.js";
export declare const CACHE_V2_SCHEMA_VERSION = 2;
export type CacheV2Target = Readonly<{
    providerId: string;
    generation: number;
    credentialEpoch: number;
    accountScope: string;
    scope: CacheScopeMetadata | null;
}>;
export type CacheV2ReadResult = Readonly<{
    status: "hit";
    snapshot: StandardUsageProvider;
    storage: "memory" | "persistent";
}> | Readonly<{
    status: "miss";
    diagnostic: "cache-miss";
}> | Readonly<{
    status: "invalid";
    diagnostic: "cache-invalid" | "cache-invalid-input";
}>;
export type CacheV2WriteResult = Readonly<{
    status: "written";
    storage: "memory" | "persistent";
}> | Readonly<{
    status: "rejected";
    diagnostic: "cache-invalid-input" | "snapshot-invalid";
}> | Readonly<{
    status: "error";
    diagnostic: "cache-write-failed";
}>;
export interface ProviderCacheV2 {
    read(target: CacheV2Target): CacheV2ReadResult;
    write(target: CacheV2Target, snapshot: StandardUsageProvider): CacheV2WriteResult;
    dispose(): void;
}
export type ProviderCacheV2Options = Readonly<{
    baseDir?: string;
}>;
export type ValidatedCacheScope = Readonly<{
    scope: CacheScopeMetadata;
    canonical: string;
    identity: string;
}>;
export declare function createProviderCacheV2(options?: ProviderCacheV2Options): ProviderCacheV2;
export declare function validateCacheScope(providerId: string, value: unknown): ValidatedCacheScope | null;
//# sourceMappingURL=provider-cache.d.ts.map