import type { DetailValue, ProviderDetail, StandardUsageProvider, StandardUsageWindow } from "../providers/types.js";
import { formatCurrency, formatPercent, formatReset, formatTokens } from "../layout.js";
import { getWindowSeverity } from "../severity.js";
import type { ProviderUsageView, UsageMetric, UsageTone } from "./types.js";

type ViewStatus = ProviderUsageView["status"];

export function statusView(provider: StandardUsageProvider, missingAuthSummary = "needs auth"): ProviderUsageView | undefined {
  if (provider.status === "ready" || provider.status === "partial") return undefined;

  const summary = provider.status === "missing-auth"
    ? missingAuthSummary
    : provider.errorMessage ?? provider.statusText ?? provider.status;

  return {
    id: provider.id,
    title: provider.displayName,
    status: toViewStatus(provider.status),
    summary,
    metrics: [{ key: "status", label: "status", value: summary, tone: "muted", priority: 100, compact: true }],
    fetchedAt: provider.lastGoodAt ?? provider.fetchedAt,
  };
}

export function toViewStatus(status: StandardUsageProvider["status"]): ViewStatus {
  if (status === "loading") return "partial";
  return status;
}

export function windowMetric(window: StandardUsageWindow, priority: number): UsageMetric {
  return {
    key: `window-${window.id}`,
    label: window.label,
    value: windowValue(window),
    tone: severityTone(window.severity ?? getWindowSeverity(window)),
    priority,
    compact: true,
  };
}

// One-column stacked bar in a single braille cell (quarters, bottom-up):
// limit zone = both dots (fill), time-only zone = one alternating dot (grid),
// above both levels = blank. If limit >= time the grid is covered by the fill.
const BRAILLE_ROWS = [
  { fill: 0x01 | 0x08, grid: 0x08 }, // top quarter
  { fill: 0x02 | 0x10, grid: 0x02 },
  { fill: 0x04 | 0x20, grid: 0x20 },
  { fill: 0x40 | 0x80, grid: 0x40 }, // bottom quarter
] as const;

function stackedBarGlyph(
  limitPercent: number | undefined,
  timePercent: number | undefined,
): string {
  if (
    (limitPercent === undefined || !Number.isFinite(limitPercent)) &&
    (timePercent === undefined || !Number.isFinite(timePercent))
  ) {
    return "";
  }
  let bits = 0;
  BRAILLE_ROWS.forEach((row, rowIndex) => {
    const quarter = BRAILLE_ROWS.length - 1 - rowIndex; // 0 = bottom
    const midpoint = (quarter + 0.5) * (100 / BRAILLE_ROWS.length);
    if (limitPercent !== undefined && Number.isFinite(limitPercent) && midpoint <= limitPercent) {
      bits |= row.fill;
    } else if (timePercent !== undefined && Number.isFinite(timePercent) && midpoint <= timePercent) {
      bits |= row.grid;
    }
  });
  return String.fromCodePoint(0x2800 + bits);
}

function windowPercent(window: StandardUsageWindow): number | undefined {
  if (window.percentage !== undefined) return window.percentage;
  return window.usage?.kind === "percent" ? window.usage.usedPercent : undefined;
}

function elapsedPercent(window: StandardUsageWindow, nowMs: number = Date.now()): number | undefined {
  const resetAt = window.resetAt;
  if (resetAt === undefined) return undefined;
  let startMs: number | undefined;
  if (window.period.kind === "rolling") {
    const durationMs = window.period.durationMs;
    if (!Number.isFinite(durationMs) || durationMs <= 0) return undefined;
    startMs = resetAt - durationMs;
  } else if (window.period.kind === "calendar") {
    if (window.period.unit === "day") {
      startMs = resetAt - 86_400_000;
    } else if (window.period.unit === "week") {
      startMs = resetAt - 7 * 86_400_000;
    } else if (window.period.unit === "month" || window.period.unit === "billing") {
      const start = new Date(resetAt);
      start.setUTCMonth(start.getUTCMonth() - 1);
      startMs = start.getTime();
    } else {
      return undefined;
    }
  } else {
    return undefined;
  }
  const durationMs = resetAt - startMs;
  if (!Number.isFinite(durationMs) || durationMs <= 0) return undefined;
  const elapsed = ((nowMs - startMs) / durationMs) * 100;
  return Math.min(100, Math.max(0, elapsed));
}

export function windowValue(window: StandardUsageWindow): string {
  const mainBase = formatCanonicalUsage(window) || formatPercent(window.percentage) || formatMoneyWindow(window) || formatUsedLimit(window) || window.budgetLabel || "n/a";
  const percent = windowPercent(window);
  const paddedMain =
    percent !== undefined && window.usage?.kind === "percent"
      ? mainBase.padStart(4)
      : mainBase;
  const glyph = stackedBarGlyph(percent, elapsedPercent(window));
  const reset = window.resetLabel ?? formatReset(window.resetAt);
  const suffix =
    reset !== undefined && reset.length > 0
      ? glyph
        ? `${glyph} ${reset}`
        : reset
      : undefined;
  const main = suffix === undefined && glyph ? `${paddedMain} ${glyph}` : paddedMain;
  return [main, suffix]
    .filter((part): part is string => part !== undefined && part.length > 0)
    .join(" · ");
}

export function providerDetailsToMetrics(details: readonly ProviderDetail[] | undefined): UsageMetric[] {
  return (details ?? []).map((detail, index) => ({
    key: detail.visibility === "debug" ? `debug-${detail.key}` : detail.key,
    label: detail.label,
    value: detailValueToString(detail.value),
    priority: detail.priority ?? 50 - index,
    ...(detail.tone ? { tone: detail.tone } : {}),
    ...(detail.visibility === "summary" ? { compact: true } : { detailOnly: true }),
  }));
}

function formatMoneyWindow(window: StandardUsageWindow): string | undefined {
  if (window.kind !== "credits" && window.kind !== "cost") return undefined;
  return formatCurrency(window.currentValue, window.unitLabel);
}

export function splitMetricValue(fullValue: string): { main: string; suffix?: string } {
  const dotIndex = fullValue.indexOf(" · ");
  if (dotIndex === -1) return { main: fullValue };

  const potentialSuffix = fullValue.slice(dotIndex + 3);
  if (
    potentialSuffix.startsWith("reset ") ||
    potentialSuffix.startsWith("expires ") ||
    /^\S (reset |expires )/.test(potentialSuffix)
  ) {
    return { main: fullValue.slice(0, dotIndex), suffix: potentialSuffix };
  }

  return { main: fullValue };
}

export function metricSummary(metrics: UsageMetric[], maxCount = 2): string | undefined {
  const parts = [...metrics]
    .filter((metric) => metric.compact === true && metric.detailOnly !== true)
    .sort((left, right) => right.priority - left.priority)
    .slice(0, maxCount)
    .map((metric) => (metric.key === "plan" ? metric.value : `${metric.label} ${metric.value.split(" · ")[0] ?? metric.value}`));
  return parts.length > 0 ? parts.join(" · ") : undefined;
}

export function stringMetric(key: string, label: string, value: unknown, priority: number, options: { compact?: boolean; tone?: UsageTone; detailOnly?: boolean } = {}): UsageMetric | undefined {
  const formatted = formatUnknown(value);
  if (formatted === undefined || formatted.length === 0) return undefined;
  return { key, label, value: formatted, priority, ...options };
}

export function numberMetric(key: string, label: string, value: unknown, currency: string | undefined, priority: number, options: { compact?: boolean; tone?: UsageTone; detailOnly?: boolean } = {}): UsageMetric | undefined {
  if (typeof value !== "number" || !Number.isFinite(value)) return undefined;
  const formatted = formatCurrency(value, currency);
  if (formatted === undefined) return undefined;
  return { key, label, value: formatted, priority, ...options };
}

export function formatUnknown(value: unknown): string | undefined {
  if (typeof value === "string") return value;
  if (typeof value === "number" && Number.isFinite(value)) return formatTokens(value);
  if (typeof value === "boolean") return value ? "yes" : "no";
  if (Array.isArray(value)) return `items[${value.length}]`;
  if (value && typeof value === "object") return `props[${Object.keys(value).length}]`;
  return undefined;
}

function formatCanonicalUsage(window: StandardUsageWindow): string | undefined {
  if (!window.usage) return undefined;
  if (window.usage.kind === "percent") return formatPercent(window.usage.usedPercent);
  return `${formatTokens(window.usage.used)}/${formatTokens(window.usage.limit)} ${window.usage.unit}`;
}

function detailValueToString(value: DetailValue): string {
  if (value.kind === "text") return value.value;
  if (value.kind === "flag") return value.value ? "yes" : "no";
  if (value.kind === "currency") return formatCurrency(value.value, value.currency) ?? String(value.value);
  const formatted = formatTokens(value.value);
  return value.unit ? `${formatted} ${value.unit}` : formatted;
}

function severityTone(severity: "normal" | "warning" | "critical" | "muted"): UsageTone {
  if (severity === "critical") return "bad";
  if (severity === "warning") return "warn";
  if (severity === "muted") return "muted";
  return "good";
}

function formatUsedLimit(window: StandardUsageWindow): string | undefined {
  if (window.used !== undefined && window.limit !== undefined) {
    return `${formatTokens(window.used)}/${formatTokens(window.limit)}${window.unitLabel ? ` ${window.unitLabel}` : ""}`;
  }
  if (window.remaining !== undefined) return `${formatTokens(window.remaining)} left`;
  if (window.currentValue !== undefined) return `${formatTokens(window.currentValue)} current`;
  return undefined;
}
