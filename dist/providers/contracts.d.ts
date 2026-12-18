import type { ProviderUsageView } from "../views/types.js";
import type { ProviderContext, ProviderVisibilityConfigKey, StandardUsageProvider, UsageProviderAdapter } from "./types.js";
export type ValidationIssue = Readonly<{
    path: string;
    message: string;
}>;
export type ValidationResult<T> = Readonly<{
    ok: true;
    value: T;
}> | Readonly<{
    ok: false;
    issues: readonly ValidationIssue[];
}>;
export type OfficialApiEndpoint = Readonly<{
    method: "GET" | "POST";
    path: string;
    documentationUrl?: string;
}>;
export type OfficialApiMetadata = Readonly<{
    baseUrls: readonly string[];
    documentationUrl: string;
    endpoints: readonly OfficialApiEndpoint[];
}>;
export type ProviderMetadata = Readonly<{
    id: string;
    displayName: string;
    catalogOrder: number;
    officialApi: OfficialApiMetadata;
}>;
export type CredentialSource = "env" | "opencode";
export type CredentialCandidate = Readonly<{
    source: CredentialSource;
    variant: string;
    name: string;
}>;
export type CredentialPolicy = Readonly<{
    allowedSources: readonly CredentialSource[];
    defaultCandidates: readonly CredentialCandidate[];
}>;
export type CredentialLease = Readonly<{
    secret: string;
    source: CredentialSource;
    variant: string;
    epoch: number;
    metadata?: Readonly<Record<string, string>>;
}>;
export type ProviderFetchExecutionContext = Readonly<{
    credential: CredentialLease;
    signal: AbortSignal;
    timeoutMs: number;
}>;
export type ProviderFetchContext<TOptions> = ProviderFetchExecutionContext & Readonly<{
    options: TOptions;
}>;
export interface NonSecretAccountMetadataReader {
    readAccountIdentifier(key: string): string | undefined;
}
export type CacheDataShape = Readonly<Record<string, string | number | boolean>>;
export type CacheScopeMetadata = Readonly<{
    accountId: string;
    credentialVariant: string;
    dataShape: CacheDataShape;
}>;
export type ProviderCacheMetadataContext<TOptions> = Readonly<{
    options: TOptions;
    metadata: NonSecretAccountMetadataReader;
}>;
export interface ProviderBinding {
    readonly metadata: ProviderMetadata;
    readonly credentialPolicy: CredentialPolicy;
    fetchUsage(context: ProviderFetchExecutionContext): Promise<StandardUsageProvider>;
    present(provider: StandardUsageProvider): ProviderUsageView;
    resolveCacheScopeMetadata(metadata: NonSecretAccountMetadataReader): CacheScopeMetadata | null;
}
export interface ProviderRegistration {
    readonly metadata: ProviderMetadata;
    readonly credentialPolicy: CredentialPolicy;
    parseOptions(input: unknown): ValidationResult<ProviderBinding>;
}
export interface ProviderDefinition<TOptions> {
    readonly metadata: ProviderMetadata;
    readonly credentialPolicy: CredentialPolicy;
    readonly registration: ProviderRegistration;
    parseOptions(input: unknown): ValidationResult<TOptions>;
    fetchUsage(context: ProviderFetchContext<TOptions>): Promise<StandardUsageProvider>;
    present(provider: StandardUsageProvider): ProviderUsageView;
    resolveCacheScopeMetadata(context: ProviderCacheMetadataContext<TOptions>): CacheScopeMetadata | null;
}
export type ProviderDefinitionInput<TOptions> = Omit<ProviderDefinition<TOptions>, "registration">;
export declare function defineProvider<TOptions>(input: ProviderDefinitionInput<TOptions>): ProviderDefinition<TOptions>;
export type LegacyBridgeResult = Readonly<{
    ok: true;
    options: unknown;
    fetchContext: ProviderFetchExecutionContext;
}> | Readonly<{
    ok: false;
    status: "missing-auth" | "error";
    message: string;
}>;
export interface LegacyProviderBridge {
    readonly configKey?: ProviderVisibilityConfigKey;
    isAvailable?(context: ProviderContext): boolean;
    resolve(context: ProviderContext, signal: AbortSignal): LegacyBridgeResult;
}
export declare class LegacyAdapterFacade implements UsageProviderAdapter {
    private readonly registration;
    private readonly bridge;
    constructor(registration: ProviderRegistration, bridge: LegacyProviderBridge);
    get id(): string;
    get displayName(): string;
    get configKey(): ProviderVisibilityConfigKey | undefined;
    isAvailable(context: ProviderContext): boolean;
    fetchUsage(context: ProviderContext, signal: AbortSignal): Promise<StandardUsageProvider>;
    private resolveBridge;
}
//# sourceMappingURL=contracts.d.ts.map