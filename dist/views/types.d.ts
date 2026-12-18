export type UsageTone = "normal" | "muted" | "good" | "warn" | "bad";
export type UsageMetric = {
    key: string;
    label: string;
    value: string;
    tone?: UsageTone;
    priority: number;
    compact?: boolean;
    detailOnly?: boolean;
    limitTone?: "good" | "warn" | "bad";
};
export type ProviderUsageView = {
    id: string;
    title: string;
    status: "ready" | "partial" | "missing-auth" | "forbidden" | "unsupported" | "error" | "stale";
    headline?: string;
    summary?: string;
    metrics: UsageMetric[];
    details?: UsageMetric[];
    fetchedAt?: number;
    stale?: boolean;
};
export type TextTheme = {
    accent: unknown;
    background: unknown;
    borderActive: unknown;
    text: unknown;
    textMuted: unknown;
    error?: unknown;
    success?: unknown;
};
//# sourceMappingURL=types.d.ts.map