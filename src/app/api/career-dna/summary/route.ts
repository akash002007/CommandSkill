import { NextRequest, NextResponse } from "next/server";
import {
  getGitHubConnection,
  getCodeforcesConnection,
  getLeetCodeConnection,
  getHuggingFaceConnection,
  getCareerDNA,
  getGitHubRepositories,
  getCertificates,
  getDocumentRecordsByUserId,
} from "@/lib/server-store";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const userId = searchParams.get("userId") || "std_default_01";

  const connection = getGitHubConnection(userId);
  const cfConn = getCodeforcesConnection(userId);
  const lcConn = getLeetCodeConnection(userId);
  const hfConn = getHuggingFaceConnection(userId);
  const hasAnyConnection = Boolean(connection || cfConn || lcConn || hfConn);
  const dna = getCareerDNA(userId);
  const repos = getGitHubRepositories(userId);

  // 1. If Career DNA does not exist yet
  if (!dna) {
    if (!hasAnyConnection) {
      return NextResponse.json({
        connected: false,
        exists: false,
        message: "Connect an account or run Career DNA analysis from your Career DNA page.",
      });
    }

    return NextResponse.json({
      connected: true,
      exists: false,
      message: "Account synchronized, Career DNA generation pending.",
      lastSyncAt: connection?.syncCompletedAt || connection?.connectedAt,
    });
  }

  // 3. Compute Score Label (aligned with getCareerDNAScoreRating)
  const score = dna.overallScore;
  let scoreLabel = "Developing";
  if (score >= 85) scoreLabel = "Career Ready";
  else if (score >= 75) scoreLabel = "Strong Candidate";
  else if (score >= 60) scoreLabel = "Good Progress";
  else scoreLabel = "Developing";

  // 4. Compute Trend if history exists (at least 2 snapshots)
  let trendStr: string | null = null;
  if (dna.history && dna.history.length >= 2) {
    const latest = dna.history[dna.history.length - 1].overallScore;
    const prev = dna.history[dna.history.length - 2].overallScore;
    const diff = latest - prev;
    if (diff > 0) trendStr = `+${diff}% vs. prior snapshot`;
    else if (diff < 0) trendStr = `${diff}% vs. prior snapshot`;
  }

  // 5. Real Dimension & Verified Evidence counts
  const dimensionsCount = dna.dimensions ? Object.keys(dna.dimensions).length : 7;
  const repoEvidenceCount = Array.isArray(dna.evidences) ? dna.evidences.length : 0;
  const skillEvidenceCount = Array.isArray((dna as any).skillEvidences)
    ? (dna as any).skillEvidences.length
    : 0;
  const verifiedCertCount = getCertificates(userId).filter((c: any) => {
    const status = String(c?.verificationStatus || "").toUpperCase();
    return Boolean(c?.isVerified) || status === "VERIFIED" || status === "APPROVED";
  }).length;
  const verifiedDocCount = getDocumentRecordsByUserId(userId).filter((d: any) => {
    const vStatus = String(d?.verificationStatus || "").toUpperCase();
    const status = String(d?.status || "").toUpperCase();
    return vStatus === "VERIFIED" || vStatus === "APPROVED" || status === "VERIFIED";
  }).length;
  const projectEvidenceFallback =
    repoEvidenceCount === 0 && Array.isArray(dna.featuredProjects) ? dna.featuredProjects.length : 0;
  const evidenceCount =
    repoEvidenceCount +
    skillEvidenceCount +
    verifiedCertCount +
    verifiedDocCount +
    projectEvidenceFallback;

  // 5. Stale Data Check
  const isStale =
    Boolean(connection?.syncCompletedAt) &&
    Boolean(dna.updatedAt) &&
    new Date(connection!.syncCompletedAt!).getTime() > new Date(dna.updatedAt).getTime() + 1000;

  // 6. Map Evidence Items (Top 2-3)
  const ghHandle = connection?.githubUsername || "github";
  const evidenceItems = (dna.evidences || []).slice(0, 3).map((ev) => ({
    projectName: ev.repositoryName,
    skills: ev.skill ? [ev.skill] : ["Full Stack"],
    description: ev.reason,
    repositoryUrl: `https://github.com/${ghHandle}/${ev.repositoryName}`,
  }));

  // Fallback to featuredProjects if evidences are sparse
  if (evidenceItems.length === 0 && dna.featuredProjects) {
    dna.featuredProjects.slice(0, 3).forEach((p) => {
      evidenceItems.push({
        projectName: p.title,
        skills: p.technologies.slice(0, 3),
        description: p.description,
        repositoryUrl: p.githubUrl || `https://github.com/${ghHandle}`,
      });
    });
  }

  // 7. Map Recommendations / Next Best Actions (Top 2-3)
  const recommendations = (dna.skillGaps || []).slice(0, 3).map((gap, idx) => ({
    id: `rec_${idx}`,
    title: gap.split("(")[0].trim(),
    description: gap,
    priority: idx === 0 ? ("high" as const) : idx === 1 ? ("medium" as const) : ("low" as const),
  }));

  const primaryStrength =
    (dna.potentialCareerDirections && dna.potentialCareerDirections[0]) ||
    (dna.topSkills && dna.topSkills[0] ? `${dna.topSkills[0].name} Engineering` : "Software Development");

  return NextResponse.json({
    connected: true,
    exists: true,
    score: dna.overallScore,
    scoreLabel,
    analysisConfidence: dna.analysisConfidence || 85,
    trend: trendStr,
    dimensionsCount,
    evidenceCount,
    projectsAnalyzed: repos.length || dna.githubStats?.totalRepos || 0,
    primaryStrength,
    topSkills: (dna.topSkills || []).slice(0, 4).map((s) => s.name),
    assessment: dna.summary,
    evidence: evidenceItems,
    recommendations,
    isStale,
    lastAnalyzedAt: dna.updatedAt,
  });
}
