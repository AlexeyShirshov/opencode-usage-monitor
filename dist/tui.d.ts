import { Plugin } from "@opencode/plugin/tui";
import type { JSX } from "@opentui/solid";
import type { ResolvedUsageConfigV2 } from "./config-types.js";
import type { ProviderId, RefreshGuard, StandardUsageProvider, UsageMonitorConfig } from "./providers/types.js";
import { type ProviderRuntimeState, type RefreshCoordinator } from "./refresh.js";
import { type V2CredentialClient, type V2OpenCodeCredentialReader } from "./auth-v2.js";
import type { CredentialSourceReaders } from "./credentials.js";
import type { TextTheme } from "./views/types.js";
type RuntimeConfig = Readonly<{
    config?: ResolvedUsageConfigV2;
    render: Required<UsageMonitorConfig>;
    providers: Record<ProviderId, StandardUsageProvider>;
    fingerprint: string;
}>;
export declare function createRefreshGuard(): RefreshGuard;
export declare function renderUsagePanel(config: Required<UsageMonitorConfig>, providers: Record<ProviderId, StandardUsageProvider>, collapsed: boolean, collapsedProviderIds: ReadonlySet<ProviderId>, expandedDetailIds: ReadonlySet<ProviderId>, onToggleCollapsed: () => void, onToggleProvider: (id: ProviderId) => void, onToggleDetails: (id: ProviderId) => void, theme: TextTheme, onRenewWebToken?: () => void, webTokenRenewalPending?: boolean, canImportWebTokenFromClipboard?: boolean, onImportWebTokenFromClipboard?: () => void): JSX.Element;
export declare function toggleProviderCollapse(current: ReadonlySet<ProviderId>, clicked: ProviderId): Set<ProviderId>;
export declare const toggleExpandedProviderId: typeof toggleProviderCollapse;
export declare function runtimeStatesToProviders(states: readonly ProviderRuntimeState[], previous: Record<ProviderId, StandardUsageProvider>): Record<ProviderId, StandardUsageProvider>;
type ResolvedThemeLike = {
    text: {
        base: unknown;
        muted: unknown;
        feedback: {
            warning: {
                base: unknown;
            };
            error: {
                base: unknown;
            };
            success?: {
                base: unknown;
            };
        };
    };
    background: {
        base: unknown;
    };
    border: {
        base: unknown;
    };
};
export type UsagePanelAccessors = Readonly<{
    getConfig: () => Required<UsageMonitorConfig>;
    getProviders: () => Record<ProviderId, StandardUsageProvider>;
    getCollapsed: () => boolean;
    getCollapsedProviderIds: () => ReadonlySet<ProviderId>;
    getExpandedDetailIds: () => ReadonlySet<ProviderId>;
    onToggleCollapsed: () => void;
    onToggleProvider: (id: ProviderId) => void;
    onToggleDetails: (id: ProviderId) => void;
    getWebTokenRenewalPending?: () => boolean;
    canImportWebTokenFromClipboard?: boolean;
    onImportWebTokenFromClipboard?: () => void;
    onRenewWebToken?: () => void;
    getTheme: () => ResolvedThemeLike;
}>;
export type UsagePanelRenderInput = Readonly<{
    config: Required<UsageMonitorConfig>;
    providers: Record<ProviderId, StandardUsageProvider>;
    collapsed: boolean;
    collapsedProviderIds: ReadonlySet<ProviderId>;
    expandedDetailIds: ReadonlySet<ProviderId>;
    onToggleCollapsed: () => void;
    onToggleProvider: (id: ProviderId) => void;
    onToggleDetails: (id: ProviderId) => void;
    theme: TextTheme;
    onRenewWebToken?: () => void;
    webTokenRenewalPending?: boolean;
    canImportWebTokenFromClipboard?: boolean;
    onImportWebTokenFromClipboard?: () => void;
}>;
export interface UsagePanelMountAdapter<Node> {
    createContainer(): Node;
    insert(container: Node, accessor: () => unknown): void;
    render(input: UsagePanelRenderInput): unknown;
    renderError(message: string, theme: TextTheme): unknown;
}
export declare function mountUsagePanel<Node = JSX.Element>(accessors: UsagePanelAccessors, adapter?: UsagePanelMountAdapter<Node>): Node;
type ConfigWatcher = Readonly<{
    close(): void;
}>;
type ReloadTrigger = (() => void) & Readonly<{
    cancel(): void;
}>;
type UsageTuiDependencies = Readonly<{
    readRuntimeConfig: () => Promise<RuntimeConfig>;
    createRuntimeCoordinator: (config: ResolvedUsageConfigV2, readers: CredentialSourceReaders) => RefreshCoordinator;
    createCredentialReader: (client: V2CredentialClient) => V2OpenCodeCredentialReader;
    watchConfig: (callback: () => void) => ConfigWatcher | undefined;
    createReloadTrigger: (callback: () => void) => ReloadTrigger;
    mountPanel: (accessors: UsagePanelAccessors) => JSX.Element;
}>;
export declare function createUsageTuiDefinition(overrides?: Partial<UsageTuiDependencies>): Plugin.Definition;
declare const plugin: Plugin.Definition;
export default plugin;
//# sourceMappingURL=tui.d.ts.map