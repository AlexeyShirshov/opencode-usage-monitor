import { type CacheV2ReadResult, type CacheV2Target } from "./provider-cache.js";
import type { ResolvedProviderConfigV2, ResolvedRefreshConfigV2 } from "./config-types.js";
import { type CredentialResolution } from "./credentials.js";
import type { CacheScopeMetadata, CredentialLease } from "./providers/contracts.js";
import type { StandardUsageProvider } from "./providers/types.js";
export type ProviderRuntimeStatus = "loading" | "ready" | "partial" | "refreshing" | "stale" | "needs_auth" | "forbidden" | "unsupported" | "config_error" | "error";
export interface ProviderRuntimeState {
    readonly id: string;
    readonly generation: number;
    readonly requestSequence: number;
    readonly status: ProviderRuntimeStatus;
    readonly snapshot?: StandardUsageProvider;
    readonly lastAttemptAt?: number;
    readonly lastSuccessAt?: number;
    readonly nextDueAt?: number;
    readonly credentialEpoch: number;
    readonly message?: string;
}
export interface MonotonicClock {
    now(): number;
}
export interface OneShotTimers {
    setTimeout(callback: () => void, delayMs: number): unknown;
    clearTimeout(handle: unknown): void;
}
export interface RefreshCache {
    read(target: CacheV2Target): CacheV2ReadResult;
    write(target: CacheV2Target, snapshot: StandardUsageProvider): unknown;
    dispose(): void;
}
export type SelectedResolvedProvider = ResolvedProviderConfigV2;
export type ResolvedCacheScope = Readonly<{
    scope: CacheScopeMetadata | null;
    persistentIdentity: string | null;
}>;
export type ProviderContextState = Readonly<{
    selection: SelectedResolvedProvider;
    credentialEpoch: number;
    accountScope?: string;
    scope?: CacheScopeMetadata | null;
    scopeKey?: string;
}>;
export declare const CONFIG_ERROR_MESSAGE = "Provider configuration is invalid";
export declare const CREDENTIAL_MESSAGES: Readonly<{
    missing: "Credential is required";
    config: "Credential configuration is invalid";
    source: "Credential source is unavailable";
    superseded: "Credential resolution was superseded";
}>;
export declare function createInitialStates(providers: readonly SelectedResolvedProvider[], generation: number): ReadonlyMap<string, ProviderRuntimeState>;
export declare function createInitialContexts(providers: readonly SelectedResolvedProvider[]): ReadonlyMap<string, ProviderContextState>;
export declare function reconfigureStates(providers: readonly SelectedResolvedProvider[], previousProviders: readonly SelectedResolvedProvider[], previousStates: ReadonlyMap<string, ProviderRuntimeState>, generation: number, policy: ResolvedRefreshConfigV2, now: number): ReadonlyMap<string, ProviderRuntimeState>;
export declare function reconfigureContexts(providers: readonly SelectedResolvedProvider[], previousProviders: readonly SelectedResolvedProvider[], previous: ReadonlyMap<string, ProviderContextState>): ReadonlyMap<string, ProviderContextState>;
export declare function deriveScope(provider: SelectedResolvedProvider & {
    readonly ok: true;
}, lease: CredentialLease): Readonly<{
    ok: true;
    value: ResolvedCacheScope;
}> | Readonly<{
    ok: false;
}>;
export declare function safeCacheRead(cache: RefreshCache, target: CacheV2Target): CacheV2ReadResult;
export declare function safeCacheWrite(cache: RefreshCache, target: CacheV2Target, snapshot: StandardUsageProvider): void;
export declare function scopeIdentity(scope: ResolvedCacheScope, accountScope: string): string;
export declare function makeTarget(providerId: string, generation: number, credentialEpoch: number, accountScope: string, scope: CacheScopeMetadata | null): CacheV2Target;
export declare function shouldRefreshImmediately(state: ProviderRuntimeState | undefined, now: number): boolean;
export declare function credentialErrorStatus(kind: Exclude<CredentialResolution, {
    ok: true;
}>["kind"]): ProviderRuntimeStatus;
export declare function automaticDue(policy: ResolvedRefreshConfigV2, completedAt: number): number | undefined;
export declare function nearestDeadline(states: readonly ProviderRuntimeState[], policy: ResolvedRefreshConfigV2, busyIds: ReadonlySet<string>): number | undefined;
export declare function isDue(state: ProviderRuntimeState | undefined, now: number): boolean;
export declare function becomesStale(state: ProviderRuntimeState, policy: ResolvedRefreshConfigV2, now: number): boolean;
export declare function freezeState(state: ProviderRuntimeState): ProviderRuntimeState;
export declare function withoutKey<K, V>(source: ReadonlyMap<K, V>, key: K): ReadonlyMap<K, V>;
export declare const DEFAULT_CLOCK: MonotonicClock;
export declare const DEFAULT_TIMERS: OneShotTimers;
//# sourceMappingURL=refresh-schedule.d.ts.map