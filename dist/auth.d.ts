import type { AuthEntry, AuthState } from "./providers/types.js";
export type OpenCodeCredential = Readonly<{
    secret: string;
    metadata: Readonly<Record<string, string>>;
}>;
export type AuthTextResult = Readonly<{
    exists: false;
}> | Readonly<{
    exists: true;
    text: string;
}>;
export type AuthFileReadOptions = Readonly<{
    candidates?: readonly string[];
    readText?: (path: string) => Promise<AuthTextResult>;
}>;
export type AuthPathOptions = Readonly<{
    home?: string;
    platform?: NodeJS.Platform;
    env?: Readonly<Record<string, string | undefined>>;
}>;
export declare function extractToken(entry: AuthEntry | undefined): string | undefined;
export declare function findOpenCodeAuthPaths(options?: AuthPathOptions): readonly string[];
export declare function readAuthFile(options?: AuthFileReadOptions): Promise<AuthState>;
export declare function parseAuthJson(text: string, path: string): AuthState;
export declare function readOpenCodeEntry(entry: string, options?: AuthFileReadOptions): Promise<OpenCodeCredential | undefined>;
export declare function discoverOpenAICredential(auth: Record<string, unknown>, _env?: Record<string, string | undefined>): {
    token: string;
    accountId: string;
    expires: number;
} | {
    message: string;
};
export declare function discoverDeepseekCredential(auth: Record<string, unknown>, env?: Record<string, string | undefined>): {
    token: string;
} | {
    message: string;
};
type ZaiBaseUrl = "https://api.z.ai" | "https://open.bigmodel.cn";
interface ZaiCredentialSuccess {
    token: string;
    baseUrl: ZaiBaseUrl;
}
type ZaiCredential = ZaiCredentialSuccess | {
    message: string;
};
export declare function discoverZaiCredential(auth: Record<string, unknown>, env?: Record<string, string | undefined>): ZaiCredential;
export {};
//# sourceMappingURL=auth.d.ts.map