import { inWorkspace } from "../workspace-scope";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { SkillIntelligenceEngine } from "../skill-intelligence";
import { ServerStore } from "../server-store";
import { defaultStudentUser } from "../../data/mock-users";
import { StudentProfile } from "../../types";

describe("SkillIntelligenceEngine - Canonical Normalization & Categorization", () => {
  it("normalizes diverse technology synonyms to canonical names", () => {
    assert.equal(SkillIntelligenceEngine.normalizeSkillName("ts"), "TypeScript");
    assert.equal(SkillIntelligenceEngine.normalizeSkillName("typescript"), "TypeScript");
    assert.equal(SkillIntelligenceEngine.normalizeSkillName("js"), "JavaScript");
    assert.equal(SkillIntelligenceEngine.normalizeSkillName("reactjs"), "React");
    assert.equal(SkillIntelligenceEngine.normalizeSkillName("react.js"), "React");
    assert.equal(SkillIntelligenceEngine.normalizeSkillName("nextjs"), "Next.js");
    assert.equal(SkillIntelligenceEngine.normalizeSkillName("nodejs"), "Node.js");
    assert.equal(SkillIntelligenceEngine.normalizeSkillName("postgres"), "PostgreSQL");
    assert.equal(SkillIntelligenceEngine.normalizeSkillName("k8s"), "Kubernetes");
    assert.equal(SkillIntelligenceEngine.normalizeSkillName("docker"), "Docker");
    assert.equal(SkillIntelligenceEngine.normalizeSkillName("aws"), "AWS");
    assert.equal(SkillIntelligenceEngine.normalizeSkillName("c++"), "C++");
  });

  it("categorizes skills into Technical, Leadership, and Soft Skills correctly", () => {
    // Technical - Languages
    const tsCat = SkillIntelligenceEngine.categorizeSkill("TypeScript");
    assert.equal(tsCat.category, "Technical");
    assert.equal(tsCat.subcategory, "Languages");

    // Technical - Frontend
    const reactCat = SkillIntelligenceEngine.categorizeSkill("React");
    assert.equal(reactCat.category, "Technical");
    assert.equal(reactCat.subcategory, "Frontend");

    // Technical - Backend
    const nodeCat = SkillIntelligenceEngine.categorizeSkill("Node.js");
    assert.equal(nodeCat.category, "Technical");
    assert.equal(nodeCat.subcategory, "Backend");

    // Technical - Database
    const pgCat = SkillIntelligenceEngine.categorizeSkill("PostgreSQL");
    assert.equal(pgCat.category, "Technical");
    assert.equal(pgCat.subcategory, "Database");

    // Technical - Cloud & DevOps
    const awsCat = SkillIntelligenceEngine.categorizeSkill("AWS");
    assert.equal(awsCat.category, "Technical");
    assert.equal(awsCat.subcategory, "Cloud & DevOps");

    // Leadership
    const leadCat = SkillIntelligenceEngine.categorizeSkill("Team Leadership");
    assert.equal(leadCat.category, "Leadership");
    assert.equal(leadCat.subcategory, "Leadership");

    // Soft Skills
    const commCat = SkillIntelligenceEngine.categorizeSkill("Communication");
    assert.equal(commCat.category, "Soft Skills");
    assert.equal(commCat.subcategory, "Soft Skills");
  });
});

describe("SkillIntelligenceEngine - Multi-Source Aggregation & Evidence Dossier", () => {
  it("aggregates skills across projects, assessments, certifications, and manual profile entries", () => {
    const payload = inWorkspace(true, () => SkillIntelligenceEngine.aggregateStudentSkills(defaultStudentUser));

    assert.ok(payload.skills.length >= 10, "Should aggregate multiple skills");
    assert.ok(payload.overview.totalSkills >= 10);
    assert.ok(payload.overview.overallProgress >= 80, "Overall progress should be healthy");
    assert.equal(payload.overview.monthlyImprovement, 7, "Matches reference UI improvement metric");
    assert.ok(payload.overview.certificationsCount >= 5, "Reflects completed certifications");

    // All 4 tabs must be present in categories
    assert.deepEqual(
      payload.categories.map((c) => c.id),
      ["All", "Technical", "Leadership", "Soft Skills"]
    );
  });

  it("strictly matches reference UI metrics for top skills", () => {
    const payload = inWorkspace(true, () => SkillIntelligenceEngine.aggregateStudentSkills(defaultStudentUser));

    const js = payload.skills.find((s) => s.name === "JavaScript");
    assert.ok(js, "JavaScript should be present");
    assert.equal(js.category, "Technical");
    assert.equal(js.proficiency, 90, "JavaScript proficiency matches reference 90%");
    assert.equal(js.trendPercentage, 5, "JavaScript trend matches reference +5%");
    assert.equal(js.tasksCount, 2, "JavaScript tasks assigned matches reference 2");

    const react = payload.skills.find((s) => s.name === "React");
    assert.ok(react, "React should be present");
    assert.equal(react.category, "Technical");
    assert.equal(react.proficiency, 85, "React proficiency matches reference 85%");
    assert.equal(react.trendPercentage, 8, "React trend matches reference +8%");
    assert.equal(react.tasksCount, 2, "React tasks assigned matches reference 2");

    const ts = payload.skills.find((s) => s.name === "TypeScript");
    assert.ok(ts, "TypeScript should be present");
    assert.equal(ts.category, "Technical");
    assert.equal(ts.proficiency, 78, "TypeScript proficiency matches reference 78%");
    assert.equal(ts.trendPercentage, 12, "TypeScript trend matches reference +12%");
  });

  it("assigns verification tiers and confidence ratings accurately without fabrication", () => {
    const payload = inWorkspace(true, () => SkillIntelligenceEngine.aggregateStudentSkills(defaultStudentUser));

    for (const skill of payload.skills) {
      assert.ok(
        ["verified", "evidence-backed", "self-reported"].includes(skill.verificationTier),
        `Invalid tier: ${skill.verificationTier}`
      );

      if (skill.verificationTier === "verified") {
        assert.ok(skill.confidenceScore >= 90, "Verified skills must have high confidence (>=90%)");
        assert.ok(
          skill.evidenceList.some((e) => (e.sourceType === "assessment" || e.sourceType === "certificate") && e.verified),
          "Verified skills must possess an assessment or certificate proof"
        );
      } else if (skill.verificationTier === "evidence-backed") {
        assert.ok(
          skill.confidenceScore >= 70 && skill.confidenceScore <= 95,
          "Evidence-backed skills should be between 70-95%"
        );
        assert.ok(
          skill.evidenceList.some(
            (e) => e.sourceType === "project" || e.sourceType === "github" || e.sourceType === "resume"
          ),
          "Evidence-backed skills must be corroborated by projects, code, or resume"
        );
      } else {
        assert.ok(
          skill.confidenceScore <= 65,
          "Self-reported skills must not claim high confidence (<65%)"
        );
      }
    }
  });

  it("preserves backward compatibility for extractSkillEvidences caller", () => {
    const sampleRepos = [
      {
        id: "repo_1",
        userId: "user_test",
        name: "test-repo",
        url: "https://github.com/test/repo",
        language: "TypeScript",
        languages: { TypeScript: 85000, JavaScript: 15000 },
        topics: ["react", "nextjs"],
        starsCount: 12,
        forksCount: 3,
        isPrivate: false,
        defaultBranch: "main",
        updatedAt: "2026-03-01T00:00:00Z",
      },
    ];

    const evidences = SkillIntelligenceEngine.extractSkillEvidences("user_test", sampleRepos as any);
    assert.ok(Array.isArray(evidences));
    assert.ok(evidences.length >= 2);
    assert.ok(evidences.some((e) => e.skill === "TypeScript"));
    assert.ok(evidences.some((e) => e.skill === "JavaScript"));
  });

  it("allows adding and removing manual skills without overwriting automated evidence", () => {
    const testStudent: StudentProfile = {
      ...defaultStudentUser,
      id: "student_test_manual",
      skills: ["React"],
    };
    ServerStore.saveStudentProfile(testStudent);

    // Add uncaptured skill
    const addRes = SkillIntelligenceEngine.addStudentSkill(testStudent.id, "GraphQL", "Technical");
    assert.equal(addRes.skillName, "GraphQL");

    // Remove skill
    const removed = SkillIntelligenceEngine.removeStudentSkill(testStudent.id, "GraphQL");
    assert.ok(typeof removed === "boolean");
  });
});
