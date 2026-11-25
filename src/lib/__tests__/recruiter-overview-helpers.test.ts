import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  formatWorkspaceHeaderDate,
  getApplicationEligibilityMeta,
  getApplicationStatusMeta,
  getDriveStageSteps,
  getInterviewRoundMeta,
} from "../../components/recruiter/recruiter-overview-helpers";
import type {
  CandidateInterviewRecord,
  RecruitmentApplication,
  RecruitmentDrive,
} from "@/types";

function makeDrive(overrides: Partial<RecruitmentDrive> = {}): RecruitmentDrive {
  return {
    id: "drive-1",
    title: "Software Development Engineer 2026",
    position: "SDE I",
    description: "Build scalable systems",
    companyId: "comp-1",
    company: "TechNova",
    companyLogo: "",
    department: "Core Engineering",
    employmentType: "FULL_TIME",
    workMode: "HYBRID",
    location: "San Francisco, CA",
    openingsCount: 12,
    salaryStipend: "$145,000 - $175,000 / yr",
    startDate: "2026-11-01",
    endDate: "2026-12-01",
    status: "APPLICATIONS_OPEN",
    eligibilityCriteria: {
      degrees: ["B.Tech"],
      branches: ["CSE"],
      minCgpa: 7.5,
      maxBacklogs: 0,
      requiredSkills: ["TypeScript"],
    },
    stages: [],
    stageWeights: {
      assessmentWeight: 60,
      interviewWeight: 40,
    },
    applicantsCount: 7,
    eligibleCount: 3,
    shortlistedCount: 3,
    interviewsCount: 2,
    selectedCount: 1,
    createdAt: "2026-11-01T10:00:00Z",
    updatedAt: "2026-11-01T10:00:00Z",
    ...overrides,
  };
}

function makeInterview(
  overrides: Partial<CandidateInterviewRecord> = {}
): CandidateInterviewRecord {
  return {
    id: "int-1",
    driveId: "drive-1",
    applicationId: "app-1",
    studentId: "stu-1",
    candidateName: "Aman Kumar",
    candidateAvatar: "",
    candidateUniversity: "IIT Delhi",
    driveTitle: "Frontend Intern",
    stageId: "stage-3",
    roundType: "HR",
    roundName: "HR Round",
    type: "ONLINE",
    date: "2026-11-13",
    time: "02:00 PM",
    duration: "45 mins",
    interviewerName: "Sarah Chen",
    status: "SCHEDULED",
    createdAt: "2026-11-10T10:00:00Z",
    ...overrides,
  };
}

function makeApplication(
  overrides: Partial<RecruitmentApplication> = {}
): RecruitmentApplication {
  return {
    id: "app-1",
    driveId: "drive-1",
    driveTitle: "Software Engineer 2026",
    company: "TechNova",
    studentId: "stu-1",
    studentName: "Alex Rivera",
    studentEmail: "alex@example.com",
    studentAvatar: "",
    university: "Stanford University",
    degree: "B.S. in Computer Science",
    branch: "CSE",
    graduationYear: 2026,
    cgpa: "9.1",
    backlogs: 0,
    skills: ["TypeScript", "React"],
    appliedAt: "2026-11-10T10:00:00Z",
    updatedAt: "2026-11-10T10:01:00Z",
    status: "SELECTED",
    currentStageId: "stage-3",
    currentStageName: "Technical Assessment",
    currentStageType: "ASSESSMENT",
    eligibility: {
      status: "ELIGIBLE",
      score: 100,
      criteria: [],
      passedCount: 1,
      totalCount: 1,
      missingFields: [],
      evaluatedAt: "2026-11-10T10:01:00Z",
    },
    ...overrides,
  };
}

describe("getDriveStageSteps", () => {
  it("marks evaluation as current when SELECTION_IN_PROGRESS", () => {
    const steps = getDriveStageSteps(makeDrive({ status: "SELECTION_IN_PROGRESS" }));
    assert.deepEqual(
      steps.map((s) => `${s.key}:${s.state}`),
      [
        "created:completed",
        "screening:completed",
        "evaluation:current",
        "selection:upcoming",
      ]
    );
  });

  it("marks evaluation as current when APPLICATIONS_OPEN has eligible & shortlisted candidates", () => {
    const steps = getDriveStageSteps(
      makeDrive({ status: "APPLICATIONS_OPEN", eligibleCount: 3, shortlistedCount: 2 })
    );
    assert.deepEqual(
      steps.map((s) => `${s.key}:${s.state}`),
      [
        "created:completed",
        "screening:completed",
        "evaluation:current",
        "selection:upcoming",
      ]
    );
  });

  it("marks screening as current when SCREENING or APPLICATIONS_OPEN with 0 shortlisted", () => {
    const screeningSteps = getDriveStageSteps(makeDrive({ status: "SCREENING" }));
    const openNoShortlistSteps = getDriveStageSteps(
      makeDrive({ status: "APPLICATIONS_OPEN", eligibleCount: 3, shortlistedCount: 0 })
    );
    const expected = [
      "created:completed",
      "screening:current",
      "evaluation:upcoming",
      "selection:upcoming",
    ];
    assert.deepEqual(
      screeningSteps.map((s) => `${s.key}:${s.state}`),
      expected
    );
    assert.deepEqual(
      openNoShortlistSteps.map((s) => `${s.key}:${s.state}`),
      expected
    );
  });

  it("marks all stages completed for RESULTS_PUBLISHED/CLOSED and created current for DRAFT", () => {
    const completed = getDriveStageSteps(makeDrive({ status: "RESULTS_PUBLISHED" }));
    assert.equal(
      completed.every((s) => s.state === "completed"),
      true
    );

    const draft = getDriveStageSteps(makeDrive({ status: "DRAFT" }));
    assert.deepEqual(
      draft.map((s) => `${s.key}:${s.state}`),
      [
        "created:current",
        "screening:upcoming",
        "evaluation:upcoming",
        "selection:upcoming",
      ]
    );
  });
});

describe("getInterviewRoundMeta", () => {
  it("classifies FINAL, TECHNICAL/CODING, and HR rounds cleanly", () => {
    assert.deepEqual(
      getInterviewRoundMeta(makeInterview({ roundType: "FINAL", roundName: "Final Round" })),
      { label: "Final Round", tone: "critical" }
    );
    assert.deepEqual(
      getInterviewRoundMeta(
        makeInterview({ roundType: "TECHNICAL", roundName: "Technical Round" })
      ),
      { label: "Technical Round", tone: "technical" }
    );
    assert.deepEqual(
      getInterviewRoundMeta(makeInterview({ roundType: "CODING", roundName: "" })),
      { label: "Coding Round", tone: "technical" }
    );
    assert.deepEqual(
      getInterviewRoundMeta(makeInterview({ roundType: "HR", roundName: "HR Round" })),
      { label: "HR Round", tone: "default" }
    );
  });
});

describe("getApplicationEligibilityMeta", () => {
  it("maps ELIGIBLE scores, manual review, failed, and pending states", () => {
    assert.deepEqual(
      getApplicationEligibilityMeta(
        makeApplication({
          eligibility: {
            status: "ELIGIBLE",
            score: 92.4,
            criteria: [],
            passedCount: 4,
            totalCount: 4,
            missingFields: [],
            evaluatedAt: "",
          },
        })
      ),
      { label: "92% Eligible", tone: "positive" }
    );
    assert.deepEqual(
      getApplicationEligibilityMeta(
        makeApplication({
          eligibility: {
            status: "REQUIRES_MANUAL_REVIEW",
            score: 70,
            criteria: [],
            passedCount: 3,
            totalCount: 4,
            missingFields: ["cgpa"],
            evaluatedAt: "",
          },
        })
      ),
      { label: "Review Needed", tone: "warning" }
    );
    assert.deepEqual(
      getApplicationEligibilityMeta(
        makeApplication({
          eligibility: {
            status: "NOT_ELIGIBLE",
            score: 40,
            criteria: [],
            passedCount: 1,
            totalCount: 4,
            missingFields: [],
            evaluatedAt: "",
          },
        })
      ),
      { label: "Failed", tone: "failed" }
    );
  });
});

describe("getApplicationStatusMeta", () => {
  it("formats application statuses with restrained semantic tones", () => {
    assert.deepEqual(getApplicationStatusMeta(makeApplication({ status: "SELECTED" })), {
      label: "SELECTED",
      tone: "positive",
    });
    assert.deepEqual(
      getApplicationStatusMeta(makeApplication({ status: "ELIGIBILITY_FAILED" })),
      { label: "ELIGIBILITY FAILED", tone: "failed" }
    );
    assert.deepEqual(
      getApplicationStatusMeta(makeApplication({ status: "IN_SELECTION" })),
      { label: "IN PROGRESS", tone: "active" }
    );
    assert.deepEqual(
      getApplicationStatusMeta(makeApplication({ status: "SHORTLISTED" })),
      { label: "SHORTLISTED", tone: "active" }
    );
  });
});

describe("formatWorkspaceHeaderDate", () => {
  it("formats weekday, short month, and day", () => {
    const formatted = formatWorkspaceHeaderDate(new Date("2026-11-12T12:00:00Z"));
    assert.match(formatted, /^[A-Z][a-z]{2}, [A-Z][a-z]{2} \d{1,2}$/);
  });
});
