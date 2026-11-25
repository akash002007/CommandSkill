import type {
  CandidateInterviewRecord,
  RecruitmentApplication,
  RecruitmentDrive,
} from "@/types";

export type DriveStageStepState = "completed" | "current" | "upcoming";

export interface DriveStageStep {
  key: "created" | "screening" | "evaluation" | "selection";
  label: string;
  state: DriveStageStepState;
}

export function getDriveStageSteps(drive: RecruitmentDrive): DriveStageStep[] {
  const status = (drive.status || "").toUpperCase();

  if (status === "RESULTS_PUBLISHED" || status === "CLOSED") {
    return [
      { key: "created", label: "Created", state: "completed" },
      { key: "screening", label: "Screening", state: "completed" },
      { key: "evaluation", label: "Evaluation", state: "completed" },
      { key: "selection", label: "Selection", state: "completed" },
    ];
  }

  if (status === "SELECTION_IN_PROGRESS" || status === "APPLICATIONS_CLOSED") {
    return [
      { key: "created", label: "Created", state: "completed" },
      { key: "screening", label: "Screening", state: "completed" },
      { key: "evaluation", label: "Evaluation", state: "current" },
      { key: "selection", label: "Selection", state: "upcoming" },
    ];
  }

  if (status === "SCREENING") {
    return [
      { key: "created", label: "Created", state: "completed" },
      { key: "screening", label: "Screening", state: "current" },
      { key: "evaluation", label: "Evaluation", state: "upcoming" },
      { key: "selection", label: "Selection", state: "upcoming" },
    ];
  }

  if (status === "APPLICATIONS_OPEN" || status === "PUBLISHED") {
    if ((drive.shortlistedCount || 0) > 0 && (drive.eligibleCount || 0) > 0) {
      return [
        { key: "created", label: "Created", state: "completed" },
        { key: "screening", label: "Screening", state: "completed" },
        { key: "evaluation", label: "Evaluation", state: "current" },
        { key: "selection", label: "Selection", state: "upcoming" },
      ];
    }
    return [
      { key: "created", label: "Created", state: "completed" },
      { key: "screening", label: "Screening", state: "current" },
      { key: "evaluation", label: "Evaluation", state: "upcoming" },
      { key: "selection", label: "Selection", state: "upcoming" },
    ];
  }

  return [
    { key: "created", label: "Created", state: "current" },
    { key: "screening", label: "Screening", state: "upcoming" },
    { key: "evaluation", label: "Evaluation", state: "upcoming" },
    { key: "selection", label: "Selection", state: "upcoming" },
  ];
}

export function getInterviewRoundMeta(interview: CandidateInterviewRecord): {
  label: string;
  tone: "critical" | "technical" | "default";
} {
  const roundType = (interview.roundType || "").toUpperCase();
  const rawName = interview.roundName || "";
  const lower = rawName.toLowerCase();

  if (roundType === "FINAL" || lower.includes("final")) {
    return { label: rawName || "Final Round", tone: "critical" };
  }
  if (
    roundType === "TECHNICAL" ||
    roundType === "CODING" ||
    lower.includes("technical") ||
    lower.includes("coding")
  ) {
    return {
      label: rawName || `${roundType === "CODING" ? "Coding" : "Technical"} Round`,
      tone: "technical",
    };
  }
  return {
    label: rawName || (roundType ? `${roundType} Round` : "HR Round"),
    tone: "default",
  };
}

export function getApplicationEligibilityMeta(app: RecruitmentApplication): {
  label: string;
  tone: "positive" | "warning" | "failed" | "neutral";
} {
  const status = app.eligibility?.status;
  if (status === "ELIGIBLE") {
    const score =
      typeof app.eligibility?.score === "number"
        ? Math.round(app.eligibility.score)
        : 100;
    return { label: `${score}% Eligible`, tone: "positive" };
  }
  if (status === "REQUIRES_MANUAL_REVIEW") {
    return { label: "Review Needed", tone: "warning" };
  }
  if (status === "NOT_ELIGIBLE") {
    return { label: "Failed", tone: "failed" };
  }
  return { label: "Pending", tone: "neutral" };
}

export function getApplicationStatusMeta(app: RecruitmentApplication): {
  label: string;
  tone: "positive" | "active" | "failed" | "neutral";
} {
  const raw = (app.status || "SUBMITTED").toUpperCase();
  const label = raw.replace(/_/g, " ");

  if (raw === "SELECTED") {
    return { label, tone: "positive" };
  }
  if (raw === "ELIGIBILITY_FAILED" || raw === "REJECTED") {
    return { label, tone: "failed" };
  }
  if (
    raw === "IN_SELECTION" ||
    raw === "SHORTLISTED" ||
    raw === "UNDER_REVIEW" ||
    raw === "IN_PROGRESS"
  ) {
    return { label: raw === "IN_SELECTION" ? "IN PROGRESS" : label, tone: "active" };
  }
  return { label, tone: "neutral" };
}

export function formatWorkspaceHeaderDate(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(date);
}
