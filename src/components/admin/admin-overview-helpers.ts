import type {
  AdminOverviewMetrics,
  AuditLogEntry,
  VerificationRequest,
} from "@/types";

export interface SpotlightItemMeta {
  request: VerificationRequest;
  isOverdue: boolean;
  submittedLabel: string;
}

export type AuditSeverityTone = "critical" | "warning" | "positive" | "info";

export interface AuditSeverityMeta {
  label: string;
  tone: AuditSeverityTone;
}

const ACTIONABLE_STATUSES = new Set([
  "Pending",
  "Under Review",
  "Needs Information",
]);

const OVERDUE_THRESHOLD_MS = 48 * 60 * 60 * 1000;

export function formatAdminHeaderDate(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(date);
}

export function formatAdminDate(value?: string): string {
  if (!value) return "—";
  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) {
    return value;
  }
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(parsed));
}

export function formatAuditTimestamp(value?: string): string {
  if (!value) return "—";
  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) {
    return value;
  }
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(parsed));
}

export function isVerificationOverdue(
  req: Pick<VerificationRequest, "submittedAt" | "status">,
  referenceDate: Date = new Date()
): boolean {
  if (!ACTIONABLE_STATUSES.has(req.status)) return false;
  const submittedMs = Date.parse(req.submittedAt || "");
  if (Number.isNaN(submittedMs)) return false;
  return referenceDate.getTime() - submittedMs >= OVERDUE_THRESHOLD_MS;
}

export function selectPendingVerificationSpotlight(
  requests: VerificationRequest[],
  referenceDate: Date = new Date(),
  limit = 5
): SpotlightItemMeta[] {
  const actionable = requests.filter((req) => ACTIONABLE_STATUSES.has(req.status));

  const riskRank: Record<VerificationRequest["riskLevel"], number> = {
    High: 3,
    Medium: 2,
    Low: 1,
  };
  const priorityRank: Record<VerificationRequest["priority"], number> = {
    "Review Required": 3,
    "High Priority": 2,
    Normal: 1,
  };

  const sorted = [...actionable].sort((a, b) => {
    const riskDiff = (riskRank[b.riskLevel] || 0) - (riskRank[a.riskLevel] || 0);
    if (riskDiff !== 0) return riskDiff;

    const aOverdue = isVerificationOverdue(a, referenceDate) ? 1 : 0;
    const bOverdue = isVerificationOverdue(b, referenceDate) ? 1 : 0;
    if (bOverdue !== aOverdue) return bOverdue - aOverdue;

    const priDiff = (priorityRank[b.priority] || 0) - (priorityRank[a.priority] || 0);
    if (priDiff !== 0) return priDiff;

    const aTime = Date.parse(a.submittedAt || "") || 0;
    const bTime = Date.parse(b.submittedAt || "") || 0;
    return bTime - aTime;
  });

  return sorted.slice(0, limit).map((request) => ({
    request,
    isOverdue: isVerificationOverdue(request, referenceDate),
    submittedLabel: formatAdminDate(request.submittedAt),
  }));
}

export function selectRecentAuditEvents(
  logs: AuditLogEntry[],
  limit = 3
): AuditLogEntry[] {
  if (!Array.isArray(logs) || logs.length === 0 || limit <= 0) return [];
  return [...logs]
    .sort((a, b) => {
      const aTime = Date.parse(a.timestamp || "");
      const bTime = Date.parse(b.timestamp || "");
      const aValid = !Number.isNaN(aTime);
      const bValid = !Number.isNaN(bTime);
      if (aValid && bValid) return bTime - aTime;
      if (aValid) return -1;
      if (bValid) return 1;
      return 0;
    })
    .slice(0, limit);
}

export function formatAuditActionLabel(action?: string): string {
  if (!action) return "Platform Event";
  if (!action.includes("_")) return action;
  return action
    .split("_")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

export function classifyAuditSeverity(entry: AuditLogEntry): AuditSeverityMeta {
  const primary = `${entry.action || ""} ${entry.newStatus || ""}`.toUpperCase();
  const fallback = `${entry.details || ""}`.toUpperCase();

  for (const text of [primary, fallback]) {
    if (
      text.includes("REJECT") ||
      text.includes("SUSPEND") ||
      text.includes("RESTRICT") ||
      text.includes("BAN") ||
      text.includes("REVOKE") ||
      text.includes("HIGH_RISK") ||
      text.includes("FLAGGED") ||
      text.includes("FAILED")
    ) {
      return { label: "Critical", tone: "critical" };
    }
  }

  for (const text of [primary, fallback]) {
    if (
      text.includes("APPROV") ||
      text.includes("VERIFIED") ||
      text.includes("RESOLV") ||
      text.includes("ACTIVAT")
    ) {
      if (
        !text.includes("MANUAL") &&
        !text.includes("REQUEST") &&
        !text.includes("PENDING")
      ) {
        return { label: "Verified", tone: "positive" };
      }
    }

    if (
      text.includes("MANUAL") ||
      text.includes("NEEDS_INFO") ||
      text.includes("NEEDS INFO") ||
      text.includes("REQUEST_INFO") ||
      text.includes("REQUESTED") ||
      text.includes("REVIEW") ||
      text.includes("OVERRIDE") ||
      text.includes("WARNING") ||
      text.includes("PENDING")
    ) {
      return { label: "Attention", tone: "warning" };
    }
  }

  return { label: "Info", tone: "info" };
}

export function getSystemHealthSummary(
  metrics: AdminOverviewMetrics | null,
  error: string | null
): {
  label: string;
  tone: "healthy" | "warning" | "degraded";
  detail: string;
} {
  if (error) {
    return {
      label: "Telemetry Degraded",
      tone: "degraded",
      detail: "One or more admin endpoints returned an error",
    };
  }
  if (!metrics) {
    return {
      label: "Syncing",
      tone: "healthy",
      detail: "Connecting to platform services",
    };
  }
  if ((metrics.suspiciousAttempts || 0) > 0 || (metrics.pendingReports || 0) > 0) {
    return {
      label: "Operational • Alerts Active",
      tone: "warning",
      detail: `${metrics.suspiciousAttempts || 0} high-risk checks • ${metrics.pendingReports || 0} open reports`,
    };
  }
  return {
    label: "100% Operational",
    tone: "healthy",
    detail: "Live DB & verification services healthy",
  };
}
