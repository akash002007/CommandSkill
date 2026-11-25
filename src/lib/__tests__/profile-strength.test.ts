import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  DASHBOARD_PROFILE_STRENGTH_HIDE_THRESHOLD,
  clampProfileStrength,
  getProfileStrength,
  getProfileStrengthBreakdown,
  shouldShowDashboardProfileStrengthCard,
  type ProfileStrengthInput,
} from "../profile-strength";
import { defaultStudentUser } from "../../data/mock-users";

describe("getProfileStrength", () => {
  it("returns 0 for missing, empty, or whitespace-only profiles (0%)", () => {
    assert.equal(getProfileStrength(null), 0);
    assert.equal(getProfileStrength(undefined), 0);
    assert.equal(getProfileStrength({}), 0);

    const blankProfile: ProfileStrengthInput = {
      name: "   ",
      avatar: "",
      headline: "\t\n",
      location: "  ",
      bio: " ",
      university: "",
      degree: "  ",
      branch: "",
      specialization: " ",
      cgpa: "   ",
      graduationYear: 0,
      skills: ["  ", "", null, undefined],
      resume: { fileName: "  ", url: "" },
      resumeUrl: " ",
      projects: [null, undefined],
      certifications: [null],
      socialLinks: {
        github: "  ",
        linkedin: "",
        portfolio: null,
      },
    };

    assert.equal(getProfileStrength(blankProfile), 0);
  });

  it("computes accurate rounded integer partial scores (partial)", () => {
    // Only basic identity fields (name 5 + avatar 5 + headline 5 = 15)
    assert.equal(
      getProfileStrength({
        name: "Alex Rivera",
        avatar: "https://example.com/avatar.png",
        headline: "Full-Stack Engineer",
      }),
      15
    );

    // Partial skills deduplicate case-insensitively and ignore blanks:
    // 1 unique skill -> (1/5) * 15 = 3
    assert.equal(
      getProfileStrength({
        skills: ["TypeScript", " typescript ", "  ", null],
      }),
      3
    );

    // Partial score supports flat recruiter candidate URL fields
    const recruiterCandidateShape: ProfileStrengthInput = {
      name: "Jordan Lee",
      headline: "Backend Engineer",
      university: "MIT",
      degree: "B.S.",
      branch: "Computer Science",
      cgpa: 3.9,
      graduationYear: 2027,
      skills: ["Go", "PostgreSQL", "Docker"], // 3/5 * 15 = 9
      resumeUrl: "https://cdn.example.com/jordan.pdf", // 15
      githubUrl: "https://github.com/jordanlee", // 5
    };
    // 5 (name) + 5 (headline) + 20 (academics) + 9 (skills) + 15 (resume) + 5 (links) = 59
    const partialScore = getProfileStrength(recruiterCandidateShape);
    assert.equal(partialScore, 59);
    assert.equal(Number.isInteger(partialScore), true);

    // Dropping resume from the complete defaultStudentUser reduces 100 -> 85
    const withoutResume = {
      ...defaultStudentUser,
      resume: null,
    };
    assert.equal(getProfileStrength(withoutResume), 85);

    // Partial projects scaling (1 project -> 5 points)
    assert.equal(
      getProfileStrength({
        projects: [{ id: "p1", title: "Distributed KV Store" }],
      }),
      5
    );
  });

  it("returns 100 for a complete profile and caps overflow at 100 (100%)", () => {
    assert.equal(getProfileStrength(defaultStudentUser), 100);

    const completeCustomProfile: ProfileStrengthInput = {
      name: "Priya Nair",
      avatar: "https://example.com/priya.jpg",
      headline: "ML Systems Researcher",
      location: "Bengaluru, India",
      bio: "Building reliable inference pipelines and distributed training tooling.",
      university: "IIT Madras",
      degree: "B.Tech",
      specialization: "Computer Science & AI",
      cgpa: "9.4",
      graduationYear: 2026,
      skills: ["Python", "PyTorch", "C++", "CUDA", "Kubernetes", "Rust", "Go"],
      resume: { fileName: "priya_cv.pdf", url: "/resumes/priya_cv.pdf" },
      projects: [
        { id: "p1", title: "Tensor Quantizer" },
        { id: "p2", title: "Inference Router" },
        { id: "p3", title: "Extra Project" },
      ],
      certifications: [{ id: "c1", name: "DeepLearning.AI" }],
      socialLinks: { github: "https://github.com/priyanair" },
    };

    assert.equal(getProfileStrength(completeCustomProfile), 100);

    const breakdown = getProfileStrengthBreakdown(completeCustomProfile);
    const totalWeight = breakdown.reduce((sum, criterion) => sum + criterion.weight, 0);
    assert.equal(totalWeight, 100);
    assert.equal(
      breakdown.every((criterion) => criterion.completed),
      true
    );
  });

  it("clamps scores to [0, 100] and rounds to integer", () => {
    assert.equal(clampProfileStrength(-25), 0);
    assert.equal(clampProfileStrength(0), 0);
    assert.equal(clampProfileStrength(44.4), 44);
    assert.equal(clampProfileStrength(44.5), 45);
    assert.equal(clampProfileStrength(84.6), 85);
    assert.equal(clampProfileStrength(100), 100);
    assert.equal(clampProfileStrength(142.9), 100);
    assert.equal(clampProfileStrength(Number.NaN), 0);
    assert.equal(clampProfileStrength(Number.POSITIVE_INFINITY), 0);
  });
});

describe("shouldShowDashboardProfileStrengthCard", () => {
  it("keeps loading state visible so card is never hidden prematurely before score loads", () => {
    assert.equal(DASHBOARD_PROFILE_STRENGTH_HIDE_THRESHOLD, 90);
    assert.equal(
      shouldShowDashboardProfileStrengthCard({
        strength: null,
        isLoading: true,
        hasData: false,
      }),
      true
    );
  });

  it("hides safely when profile data is missing or score is invalid after load", () => {
    assert.equal(
      shouldShowDashboardProfileStrengthCard({
        strength: null,
        isLoading: false,
        hasData: false,
      }),
      false
    );
    assert.equal(
      shouldShowDashboardProfileStrengthCard({
        strength: Number.NaN,
        isLoading: false,
        hasData: true,
      }),
      false
    );
  });

  it("shows card only below 90% and hides cleanly at 90% and above", () => {
    assert.equal(
      shouldShowDashboardProfileStrengthCard({ strength: 0, isLoading: false, hasData: true }),
      true
    );
    assert.equal(
      shouldShowDashboardProfileStrengthCard({ strength: 45, isLoading: false, hasData: true }),
      true
    );
    assert.equal(
      shouldShowDashboardProfileStrengthCard({ strength: 89, isLoading: false, hasData: true }),
      true
    );
    assert.equal(
      shouldShowDashboardProfileStrengthCard({ strength: 90, isLoading: false, hasData: true }),
      false
    );
    assert.equal(
      shouldShowDashboardProfileStrengthCard({ strength: 95, isLoading: false, hasData: true }),
      false
    );
    assert.equal(
      shouldShowDashboardProfileStrengthCard({ strength: 100, isLoading: false, hasData: true }),
      false
    );
  });
});

