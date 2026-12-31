import { scoreCodeforces, scoreLeetCode, scoreHuggingFace } from "../platform-scoring";
import { inWorkspace } from "../workspace-scope";
import test from "node:test";
import assert from "node:assert/strict";
import { CareerDNABuilder } from "../career-dna";
import { getCareerDNA, ServerStore, saveCareerDNA, saveGitHubRepositories } from "../server-store";
import { DeterministicScoringEngine } from "../deterministic-scoring-engine";
import { SkillIntelligenceEngine } from "../skill-intelligence";
import { ResumeDNAEngine } from "../resume-dna-engine";
import { CertificateDNAEngine } from "../certificate-dna-engine";
import type { GitHubRepository, CertificateRecord } from "@/types";

function student() {
  const result = ServerStore.registerUser({
    email: "scoring-" + Math.random() + "@example.org", name: "Test Student", role: "student", password: "test-only",
  });
  if ("error" in result) assert.fail(result.error);
  return result.user.id;
}

test("empty profiles, registration defaults and named skills have no automatic marks", () => {
  const id = student();
  ServerStore.updateStudentProfile(id, { skills: ["React", "JavaScript"], bio: "Student" });
  const profile = ServerStore.getStudentProfileById(id)!;
  const report = SkillIntelligenceEngine.aggregateStudentSkills(profile);
  assert.equal(report.overview.overallProgress, 0);
  assert.ok(report.skills.every(s => s.proficiency === 0 && s.tasksCount === 0));
  const dna = CareerDNABuilder.recalculateCareerDNA(id);
  assert.equal(dna.overallScore, 0);
  assert.equal(dna.analysisConfidence, 0);
  assert.ok(Object.values(dna.dimensions).every(v => v === 0));
  assert.ok(Object.values(dna.sourceBreakdown!).every(v => v == null));
  saveCareerDNA(id, { ...dna, scoringVersion: "old", overallScore: 81 });
  assert.equal(getCareerDNA(id), null);
  assert.equal(DeterministicScoringEngine.calculateScores([], []).overallScore, 0);
});

test("profile edits change the weighted score, repeated reads do not inflate it", () => {
  const id = student();
  ServerStore.updateStudentProfile(id, { projects: [{
    id: "p", title: "Example", type: "Personal", date: "", description: "Built a parser",
    technologies: ["Python"], liveUrl: "https://example.org",
  }] });
  const dna = getCareerDNA(id)!;
  assert.equal(dna.sourceBreakdown?.projectsScore, 75);
  assert.equal(dna.sourceBreakdown?.skillsScore, 25);
  assert.equal(dna.overallScore, Math.round(75 * 0.25 + 25 * 0.20));
  assert.equal(getCareerDNA(id)?.history?.length, 1);
  assert.deepEqual(ServerStore.getStudentProfileById(id)?.skills, []);
  ServerStore.updateStudentProfile(id, { projects: [] });
  assert.equal(getCareerDNA(id), null);
});

test("GitHub uses owned original repositories and disconnect removes their points", () => {
  const id = student();
  const repo = { id: "r", githubRepositoryId: 12, userId: id, name: "parser", description: null,
    fullName: "test/parser", forksCount: 0, isFork: false, isPrivate: false, defaultBranch: "main",
    language: "Python", languages: { Python: 2000 }, topics: [], starsCount: 0, htmlUrl: "https://github.com/test/parser",
    createdAt: "2026-01-01", updatedAt: "2026-01-02", pushedAt: "2026-01-02" } as GitHubRepository;
  saveGitHubRepositories(id, [repo, { ...repo, id: "fork", isFork: true }]);
  const dna = getCareerDNA(id)!;
  assert.equal(dna.githubStats?.totalRepos, 1);
  assert.ok(dna.sourceBreakdown!.githubScore! > 0);
  assert.equal(dna.scoringWeights.githubScore, 20);
  assert.equal(dna.dimensions.problemSolving, 0);
  assert.equal(dna.history?.length, getCareerDNA(id)?.history?.length);
  saveGitHubRepositories(id, []);
  assert.equal(getCareerDNA(id), null);
});

test("unrelated text and unverified certificates earn no points or invented credentials", () => {
  const resume = ResumeDNAEngine.analyze("This document contains unrelated personal notes.");
  assert.equal(resume.score, 0);
  assert.deepEqual([...resume.skills, ...resume.education, ...resume.projects, ...resume.experience], []);
  assert.ok(ResumeDNAEngine.analyze("Built a parser in Python for 200 users.").score > 0);
  assert.equal(CertificateDNAEngine.compileCertificateDNA([
    { status: "COMPLETED", verificationStatus: "SUSPICIOUS", skills: ["Java"] } as CertificateRecord,
  ]).score, 0);
});

test("platform scores have no minimum for absent or sparse results", () => {
  assert.equal(scoreCodeforces(0, 0, 0, 0).score, 0);
  assert.equal(scoreLeetCode(0, 0, 0, 0, 0).score, 0);
  assert.equal(scoreHuggingFace(0, 0, 0, 0).score, 0);
  assert.equal(scoreCodeforces(0, 4, 0, 0).score, 1);
  assert.equal(scoreLeetCode(8, 0, 0, 0, 0).score, 1);
  assert.equal(scoreHuggingFace(1, 0, 0, 0).score, 20);
});

test("demo scoring is preserved without seeding live profiles", () => {
  const demo = inWorkspace(true, () => CareerDNABuilder.compileCareerDNA("student_01", [], [], []));
  assert.equal(demo.sourceBreakdown?.resumeScore, 81);
  assert.equal(demo.sourceBreakdown?.skillsScore, 84);
  assert.equal(ServerStore.getStudentProfileById("student_01"), null);
});
