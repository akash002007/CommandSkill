import { isDemoWorkspace } from "./workspace-scope";
import { SkillIntelligenceEngine } from "./skill-intelligence";
import { ProjectIntelligenceEngine } from "./project-intelligence";
import { getActiveResumeRecord } from "./server-store";
import {
  CareerDNA,
  CareerDNASnapshot,
  GitHubRepository,
  Project,
  SkillEvidence,
} from "@/types";
import {
  saveCareerDNA,
  getStoredCareerDNA,
  getGitHubConnection,
  getGitHubRepositories,
  getCodeforcesConnection,
  getCodeforcesDNA,
  getLeetCodeConnection,
  getLeetCodeDNA,
  getCertificateDNA,
  getHuggingFaceConnection,
  getHuggingFaceDNA,
  ServerStore,
} from "@/lib/server-store";
import { EvidenceEngine } from "@/lib/evidence-engine";
import { DeterministicScoringEngine } from "@/lib/deterministic-scoring-engine";
import { CareerDNAAIInterpreter } from "@/lib/career-dna-ai-interpreter";

export class CareerDNABuilder {
  /**
   * Incrementally compiles student's Career DNA by synthesizing extracted GitHub evidence
   * through the deterministic scoring engine and AI evidence interpreter.
   */
  static compileCareerDNA(
    userId: string,
    projects: Project[],
    skillEvidences: SkillEvidence[],
    repositories: GitHubRepository[]
  ): CareerDNA {
    const demo = isDemoWorkspace();
    const stored = getStoredCareerDNA(userId);
    const existingDNA = demo || stored?.scoringVersion === "evidence-v1" ? stored : null;
    const profile = ServerStore.getStudentProfileById(userId);
    if (!demo) {
      // Workers may send a previous snapshot. Rebuild from current, owned sources.
      repositories = repositories.filter(r => r.userId === userId && !r.isFork &&
        (r.language || Object.values(r.languages || {}).some(bytes => bytes > 0)));
      skillEvidences = SkillIntelligenceEngine.extractSkillEvidences(userId, repositories);
      const manual = (Array.isArray(profile?.projects) ? profile.projects : []).filter(p => p?.title?.trim() && !p.id?.startsWith("project_gh_"));
      const imported = ProjectIntelligenceEngine.extractProjects(repositories).map(p => {
        const repo = repositories.find(r => p.id === "project_gh_" + r.githubRepositoryId);
        return { ...p, description: repo?.description || "", technologies: p.technologies.filter(t => t !== "Software Development") };
      });
      projects = [...new Map([...manual, ...imported].map(p => [p.githubUrl || p.id || p.title, p])).values()];
    }
    const now = new Date().toISOString();

    // 1. Extract Normalized Evidence Objects (Physical Evidence Engine)
    const normalizedEvidences = demo ? EvidenceEngine.extractEvidence(repositories) :
      repositories.flatMap(repo => {
        const languages = Object.entries(repo.languages || {}).filter(([, bytes]) => bytes > 0);
        const total = languages.reduce((n, [, bytes]) => n + bytes, 0);
        return languages.map(([skill, bytes]) => ({
          id: "language_" + repo.id + "_" + skill, type: "SKILL" as const, skill,
          repositoryId: repo.id, repositoryName: repo.name, source: "REPOSITORY_LANG" as const,
          reason: skill + " accounts for " + bytes.toLocaleString() + " bytes in " + repo.name + ".",
          confidence: bytes / total, weight: bytes / total, detectedAt: repo.updatedAt,
        }));
      });

    // 2. Calculate Deterministic Numerical Scores & Confidence (Deterministic Scoring Engine)
    const {
      overallScore,
      analysisConfidence,
      dimensions,
      scoringWeights,
      scoringVersion,
      analysisVersion,
    } = DeterministicScoringEngine.calculateScores(repositories, normalizedEvidences, demo);

    // 3. Generate Natural Language Explanations & Career Directions (AI Evidence Interpreter)
    const {
      summary,
      dimensionExplanations,
      potentialCareerDirections,
      skillGaps,
    } = !demo ? {
      summary: "",
      dimensionExplanations: {
        technicalDepth: "Repositories with measured language usage",
        technicalBreadth: "Distinct languages across original repositories",
        projectComplexity: "Architecture and integration indicators in repository metadata",
        engineeringQuality: "README availability and testing indicators",
        projectCompleteness: "Description, README and programming language coverage",
        problemSolving: "Algorithm and problem-solving indicators in repository metadata",
        consistency: "Distinct months represented by latest pushes",
      },
      potentialCareerDirections: [] as string[], skillGaps: [] as string[],
    } : CareerDNAAIInterpreter.interpret(
      dimensions,
      overallScore,
      normalizedEvidences,
      projects,
      repositories
    );

    // 4. Merge Skill Evidences incrementally
    const mergedSkillMap = new Map<string, SkillEvidence>();
    if (demo && existingDNA?.skillEvidences) {
      for (const ev of existingDNA.skillEvidences) {
        mergedSkillMap.set(ev.skill, ev);
      }
    }
    for (const newEv of skillEvidences) {
      mergedSkillMap.set(newEv.skill, newEv);
    }
    const allSkillEvidences = Array.from(mergedSkillMap.values()).sort(
      (a, b) => b.confidence - a.confidence
    );

    // 5. Top Skills
    const skillReport = !demo && profile ? SkillIntelligenceEngine.aggregateStudentSkills(profile) : null;
    const supportedSkills = skillReport?.skills.filter(skill => skill.verificationTier !== "self-reported") || [];
    const topSkills = !demo ? supportedSkills.slice(0, 10).map(skill => ({
      name: skill.name, score: skill.proficiency, evidenceCount: skill.evidenceCount,
    })) : allSkillEvidences.slice(0, 10).map((ev) => ({
      name: ev.skill,
      score: ev.confidence,
      evidenceCount: repositories.filter(
        (r) =>
          r.language === ev.skill ||
          (r.topics && r.topics.includes(ev.skill.toLowerCase()))
      ).length || 1,
    }));

    // 6. GitHub & Codeforces Stats
    let totalStars = 0;
    let topRepoName = "";
    let maxStars = -1;
    const languageCounts: Record<string, number> = {};

    for (const repo of repositories) {
      totalStars += repo.starsCount || 0;
      if (repo.starsCount > maxStars) {
        maxStars = repo.starsCount;
        topRepoName = repo.name;
      }
      if (repo.language) {
        languageCounts[repo.language] = (languageCounts[repo.language] || 0) + 1;
      }
    }

    const primaryLanguages = Object.entries(languageCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([lang]) => lang)
      .slice(0, 5);

    const cfConn = getCodeforcesConnection(userId);
    const cfDNA = getCodeforcesDNA(userId);
    const lcConn = getLeetCodeConnection(userId);
    const lcDNA = getLeetCodeDNA(userId);
    const certDNA = getCertificateDNA(userId);
    const hfConn = getHuggingFaceConnection(userId);
    const hfDNA = getHuggingFaceDNA(userId);

    const isCfVerified = Boolean(cfConn && cfConn.status === "VERIFIED");
    const isLcVerified = Boolean(lcConn && lcConn.status === "VERIFIED");

    const codeforcesStats = isCfVerified && cfConn
      ? {
          handle: cfConn.handle,
          rating: cfConn.rating,
          maxRating: cfConn.maxRating,
          rank: cfConn.rank,
          solvedProblemsCount: cfConn.solvedProblemsCount,
          contestsCount: cfConn.contestsCount,
          lastSyncAt: cfConn.lastSyncedAt || (demo ? now : ""),
        }
      : null;

    const leetcodeStats = isLcVerified && lcConn
      ? {
          leetcodeId: lcConn.leetcodeId,
          totalProblemsSolved: lcConn.totalProblemsSolved,
          easySolved: lcConn.easySolved,
          mediumSolved: lcConn.mediumSolved,
          hardSolved: lcConn.hardSolved,
          contestRating: lcConn.contestRating,
          ranking: lcConn.ranking,
          lastSyncAt: lcConn.lastSyncedAt || (demo ? now : ""),
        }
      : null;

    const certificateStats = certDNA && certDNA.totalCertificates > 0
      ? {
          totalCertificates: certDNA.totalCertificates,
          verifiedCertificates: certDNA.verifiedCount,
          topSkills: certDNA.topVerifiedSkills.map((s: { name: string; certificateCount: number }) => s.name),
          lastAnalysisAt: demo ? now : existingDNA?.certificateStats?.lastAnalysisAt || now,
        }
      : null;

    const isHfConnected = Boolean(hfConn && (hfConn.syncStatus === "SYNCED" || hfConn.syncStatus === "CONNECTED"));

    const huggingfaceStats = isHfConnected && hfConn
      ? {
          username: hfConn.username,
          modelsCount: hfConn.modelsCount,
          datasetsCount: hfConn.datasetsCount,
          spacesCount: hfConn.spacesCount,
          totalLikes: hfConn.totalLikes,
          lastSyncAt: hfConn.lastSyncedAt || (demo ? now : ""),
        }
      : null;

    // 7. Source Statuses & Availability-Aware Breakdown Scores
    const ghConn = getGitHubConnection(userId);
    const hasGithub = !demo ? repositories.length > 0 : Boolean(repositories.length > 0 || (ghConn && (ghConn.syncStatus === "SYNCED" || Boolean(ghConn.syncCompletedAt))));
    const isGhSyncing = Boolean(ghConn && ghConn.syncStatus === "SYNCING");
    const githubScore = hasGithub ? overallScore : null;

    const hasProjects = projects.length > 0;
    const hasCodeforces = Boolean(isCfVerified && cfConn && cfConn.syncStatus === "SYNCED");
    const hasLeetCode = Boolean(isLcVerified && lcConn && lcConn.syncStatus === "SYNCED");
    const hasCertificates = Boolean(certDNA && certDNA.totalCertificates > 0);
    const hasHuggingFace = Boolean(isHfConnected && hfConn && (demo || hfConn.syncStatus === "SYNCED"));

    const sourceStatuses: NonNullable<CareerDNA["sourceStatuses"]> = {
      resume: "ANALYZED" as const,
      github: hasGithub ? ("ANALYZED" as const) : isGhSyncing ? ("PROCESSING" as const) : ("NOT_CONNECTED" as const),
      codeforces: hasCodeforces ? ("ANALYZED" as const) : ("NOT_CONNECTED" as const),
      leetcode: hasLeetCode ? ("ANALYZED" as const) : ("NOT_CONNECTED" as const),
      huggingface: hasHuggingFace ? ("ANALYZED" as const) : ("NOT_CONNECTED" as const),
      certificates: hasCertificates ? ("ANALYZED" as const) : ("NOT_CONNECTED" as const),
      projects: hasProjects ? ("ANALYZED" as const) : ("NOT_CONNECTED" as const),
      skills: "ANALYZED" as const,
      experience: "ANALYZED" as const,
      education: "ANALYZED" as const,
      certifications: hasCertificates ? ("ANALYZED" as const) : ("NOT_CONNECTED" as const),
    };

    // Check verified document credentials (only non-expired VERIFIED and AUTO_VERIFIED count)
    const userDocs = ServerStore.getDocumentsByUserId(userId);
    const verifiedDocs = userDocs.filter(
      (d) =>
        (d.verificationStatus === "VERIFIED" || d.verificationStatus === "AUTO_VERIFIED") &&
        d.expiryStatus !== "EXPIRED" &&
        (!d.expiresAt || new Date(d.expiresAt).getTime() > Date.now())
    );
    const hasVerifiedDegree = verifiedDocs.some(
      (d) => d.documentType === "DEGREE_CERTIFICATE" || d.documentType === "MARKSHEET"
    );
    const hasVerifiedInternship = verifiedDocs.some(
      (d) => d.documentType === "INTERNSHIP_CERTIFICATE"
    );

    const resume = demo ? null : getActiveResumeRecord(userId);
    const resumeScore = demo ? 81 : resume?.status === "COMPLETED" ? resume.resumeScore : null;
    const coverage = (checks: boolean[]) => Math.round(100 * checks.filter(Boolean).length / checks.length);
    const projectScores = projects.map(p => coverage([
      Boolean(p.description?.trim()), Boolean(p.technologies?.some(t => t?.trim())),
      Boolean(p.githubUrl?.trim() || p.documentUrl?.trim()), Boolean(p.liveUrl?.trim()),
    ]));
    const projectsScore = demo ? (hasProjects ? Math.round(85 * 1.02) : 80) :
      hasProjects ? Math.round(projectScores.reduce((a,b) => a + b, 0) / projects.length) : null;
    const skillsScore = demo ? 84 : supportedSkills.length ? skillReport!.overview.overallProgress : null;
    // Experience currently has a single verifiable criterion: a valid internship credential.
    const experienceScore = demo ? (hasVerifiedInternship ? 88 : 76) : hasVerifiedInternship ? 100 : null;
    const education = profile?.onboardingCompleted ? profile : undefined;
    const academic = [
      Boolean(education?.university?.trim() && education.university !== "University" && education.university !== education.email?.split("@")[1]),
      Boolean(education?.degree?.trim() && !/^Undergraduate( Studies)?$/i.test(education.degree)),
      Boolean(education?.specialization?.trim() && education.specialization !== "General"),
      Boolean(education?.graduationYear && education.graduationYear > 0 && education.specialization && education.specialization !== "General"),
      hasVerifiedDegree,
    ];
    const educationScore = demo ? (hasVerifiedDegree ? 92 : 82) : academic.some(Boolean) ? coverage(academic) : null;
    if (!demo) {
      const status = (score: number | null) => score === null ? "NOT_CONNECTED" as const : "ANALYZED" as const;
      sourceStatuses.resume = status(resumeScore);
      sourceStatuses.skills = status(skillsScore);
      sourceStatuses.education = status(educationScore);
      sourceStatuses.experience = status(experienceScore);
    }

    const sourceBreakdown = {
      resumeScore,
      githubScore,
      codeforcesScore: hasCodeforces && cfDNA ? cfDNA.score : null,
      leetcodeScore: hasLeetCode && lcDNA ? lcDNA.score : null,
      huggingfaceScore: hasHuggingFace && hfDNA ? hfDNA.score : null,
      certificatesScore: hasCertificates && certDNA ? certDNA.score : null,
      projectsScore,
      skillsScore,
      experienceScore,
      educationScore,
    };

    // Calculate composite overall Career DNA score incorporating GitHub evidence alongside other sources:
    // Resume + GitHub + Projects + Skills + Experience + Education -> Career DNA
    // Keep the existing matrix. Missing categories contribute no points; only
    // GitHub has an alternate matrix. Confidence reports weighted coverage.
    const weights: Record<string, number> = githubScore === null
      ? { resumeScore: 25, projectsScore: 25, skillsScore: 20, experienceScore: 15, educationScore: 15 }
      : { resumeScore: 20, githubScore: 20, projectsScore: 20, skillsScore: 15, experienceScore: 15, educationScore: 10 };
    let points = 0;
    let covered = 0;
    for (const [name, weight] of Object.entries(weights)) {
      const score = sourceBreakdown[name as keyof typeof sourceBreakdown];
      if (score != null && Number.isFinite(score)) {
        points += Math.max(0, Math.min(score, 100)) * weight;
        covered += weight;
      }
    }
    const compositeOverallScore = Math.round(points / 100);
    const confidence = demo ? analysisConfidence : covered;

    // 8. Next Best Actions
    const nextBestActions = !demo ? [] : [
      {
        id: "act_testing",
        priority: "HIGH" as const,
        title: "Add Automated Testing",
        reason: "Your repositories show limited automated unit testing evidence.",
        action: "Add Jest, PyTest, or Playwright tests to your main repository to demonstrate production engineering quality.",
        source: "GitHub & Project Intelligence",
      },
      {
        id: "act_cicd",
        priority: "MEDIUM" as const,
        title: "Add Cloud Deployment & CI/CD",
        reason: "No GitHub Actions workflow or cloud deployment configuration was detected.",
        action: "Add a .github/workflows/ci.yml file or link a deployed Vercel/AWS production URL.",
        source: "Architecture Assessment",
      },
      {
        id: "act_quantify",
        priority: "MEDIUM" as const,
        title: "Quantify Project Achievements",
        reason: "Resume project entries lack quantifiable performance metrics.",
        action: "Add percentage improvements, user counts, or latency gains to your project descriptions.",
        source: "Resume DNA",
      },
    ];

    // 9. Historical Snapshot Progression Tracking
    const newSnapshot: CareerDNASnapshot = {
      snapshotId: `snap_${Date.now()}`,
      overallScore: compositeOverallScore,
      analysisConfidence: confidence,
      dimensions,
      capturedAt: now,
    };

    const existingHistory = existingDNA?.history || [];
    const updatedHistory = [...existingHistory, newSnapshot].slice(-10); // Keep last 10 snapshots

    const newDNA: CareerDNA = {
      id: `dna_${userId}`,
      userId,
      overallScore: compositeOverallScore,
      analysisConfidence: confidence,
      dimensions,
      dimensionExplanations,
      evidences: normalizedEvidences,
      topSkills,
      verifiedSkillsCount: skillReport?.overview.verifiedSkillsCount,
      skillEvidences: allSkillEvidences,
      featuredProjects: projects.slice(0, 6),
      summary: demo ? summary : covered
        ? "Evidence covers " + covered + "% of the evaluation matrix. Missing sources contribute no points."
        : "No scoreable evidence yet.",
      potentialCareerDirections,
      skillGaps,
      scoringVersion,
      analysisVersion,
      scoringWeights: demo ? scoringWeights : weights,
      sourceStatuses,
      sourceBreakdown,
      nextBestActions,
      githubStats: !demo && !hasGithub ? null : {
        totalRepos: repositories.length,
        primaryLanguages,
        topRepoName: topRepoName || (repositories[0] ? repositories[0].name : "N/A"),
        totalStars,
        lastSyncAt: demo ? now : ghConn?.syncCompletedAt || repositories[0]?.updatedAt || "",
      },
      codeforcesStats,
      leetcodeStats,
      huggingfaceStats,
      certificateStats,
      history: updatedHistory,
      updatedAt: now,
    };

    if (!demo && !covered && !existingDNA) return newDNA;
    if (!demo && existingDNA) {
      const comparable = ({ updatedAt, history, evidences, ...rest }: CareerDNA) =>
        JSON.stringify([rest, evidences.map(({ detectedAt, ...ev }) => ev)]);
      if (comparable(existingDNA) === comparable(newDNA)) return existingDNA;
    }
    saveCareerDNA(userId, newDNA);
    return newDNA;
  }

  /**
   * Recalculates and compiles fresh Career DNA for a student based on current GitHub repositories,
   * resume evidence, documents, and platform connections.
   */
  static recalculateCareerDNA(userId: string): CareerDNA {
    const repositories = getGitHubRepositories(userId);
    const { ProjectIntelligenceEngine } = require("@/lib/project-intelligence");
    const { SkillIntelligenceEngine } = require("@/lib/skill-intelligence");
    if (!isDemoWorkspace()) return this.compileCareerDNA(userId, [], [], repositories);
    const projects = ProjectIntelligenceEngine.extractProjects(repositories);
    const skillEvidences = SkillIntelligenceEngine.extractSkillEvidences(userId, repositories);
    return this.compileCareerDNA(userId, projects, skillEvidences, repositories);
  }
}
