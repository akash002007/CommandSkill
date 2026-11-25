import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildCareerDNADimensions,
  buildCareerDNANextSteps,
  getCareerDNAScoreRating,
} from "../../components/career-dna/career-dna-dimensions";
import type {
  CareerDNA,
  CertificateRecord,
  DocumentRecord,
  StudentProfile,
} from "../../types";

function makeBaseStudent(overrides: Partial<StudentProfile> = {}): StudentProfile {
  return {
    id: "student_test_1",
    name: "Akash Verma",
    email: "akash@university.edu",
    role: "student",
    avatar: "",
    headline: "Software Engineer",
    university: "IIT Delhi",
    degree: "B.Tech",
    branch: "CSE",
    specialization: "Software Engineer",
    graduationYear: 2026,
    cgpa: "8.9",
    location: "Delhi, India",
    bio: "Building full-stack web apps.",
    status: "Open to Summer 2026 Internships",
    verificationStatus: "approved",
    skills: ["TypeScript", "React", "Docker"],
    resume: null,
    projects: [],
    certifications: [],
    socialLinks: {},
    stats: {
      profileViews: 0,
      searchAppearances: 0,
      applicationsCount: 0,
      interviewsCount: 0,
    },
    ...overrides,
  };
}

describe("Career DNA Dimensions Builder", () => {
  it("returns all 7 dimensions in canonical 4+3 order", () => {
    const dims = buildCareerDNADimensions({ user: makeBaseStudent() });
    assert.deepEqual(
      dims.map((d) => d.id),
      [
        "skills",
        "projects",
        "experience",
        "strengths",
        "education",
        "achievements",
        "goals",
      ]
    );
  });

  it("never fabricates scores or verified status when analysis and proof are missing", () => {
    const unverifiedStudent = makeBaseStudent({
      verificationStatus: "not_submitted",
      skills: ["Python"],
      headline: "",
      specialization: "",
      bio: "",
      status: "Not Looking",
      degree: "",
      university: "",
    });

    const dims = buildCareerDNADimensions({
      user: unverifiedStudent,
      careerDNA: null,
      certificates: [],
      documents: [],
    });

    const byId = Object.fromEntries(dims.map((d) => [d.id, d]));

    assert.equal(byId.skills.score, null);
    assert.equal(byId.skills.scoreLabel, "Not analyzed");
    assert.equal(byId.skills.verificationLevel, "self-reported");

    assert.equal(byId.projects.score, null);
    assert.equal(byId.experience.score, null);
    assert.equal(byId.strengths.score, null);
    assert.equal(byId.education.score, null);
    assert.equal(byId.education.verificationLevel, "unverified");
    assert.equal(byId.achievements.score, null);
  });

  it("distinguishes verified vs self-reported items accurately when real evidence exists", () => {
    const student = makeBaseStudent({
      skills: ["TypeScript", "React", "Rust", "GraphQL"],
      projects: [
        {
          id: "p1",
          title: "Portfolio Builder",
          description: "Self-reported personal site",
          technologies: ["Next.js"],
          date: "2025",
          type: "Personal",
        },
      ],
    });

    const careerDNA: Partial<CareerDNA> = {
      overallScore: 86,
      topSkills: [
        { name: "TypeScript", score: 94, evidenceCount: 4 },
        { name: "React", score: 90, evidenceCount: 3 },
      ],
      featuredProjects: [
        {
          id: "gh_1",
          title: "CommandSkill API",
          description: "Verified GitHub repository",
          technologies: ["TypeScript"],
          date: "2026",
          type: "Personal",
        },
      ],
      dimensions: {
        technicalDepth: 88,
        technicalBreadth: 86,
        projectComplexity: 90,
        engineeringQuality: 85,
        problemSolving: 92,
        projectCompleteness: 88,
        consistency: 84,
      },
      sourceBreakdown: {
        resumeScore: 82,
        githubScore: 88,
        codeforcesScore: null,
        leetcodeScore: null,
        huggingfaceScore: null,
        certificatesScore: 80,
        projectsScore: 90,
        skillsScore: 88,
        experienceScore: 78,
        educationScore: 85,
      },
      potentialCareerDirections: ["Software Engineer"],
    };

    const certs: CertificateRecord[] = [
      {
        id: "cert_1",
        userId: student.id,
        fileName: "aws.pdf",
        fileType: "application/pdf",
        fileSizeBytes: 1024,
        fileSize: "1 KB",
        fileUrl: "#",
        recipientName: student.name,
        certificateTitle: "AWS Cloud Practitioner",
        courseName: "AWS Cloud",
        issuerName: "Amazon Web Services",
        issueDate: "2025-01-01",
        expiryDate: null,
        certificateId: "AWS-1",
        credentialId: "AWS-1",
        verificationUrl: null,
        qrData: null,
        skills: ["AWS"],
        identityMatchStatus: "MATCH",
        issuerVerificationStatus: "VERIFIED",
        credentialVerificationStatus: "VERIFIED",
        documentIntegrityStatus: "NO_OBVIOUS_MANIPULATION",
        digitalSignatureStatus: "DIGITAL_SIGNATURE_VALID",
        verificationStatus: "VERIFIED",
        verificationConfidence: "HIGH",
        evidenceStatements: ["Verified AWS cert"],
        status: "COMPLETED",
        uploadedAt: "2025-01-01T00:00:00.000Z",
        analyzedAt: "2025-01-01T00:00:00.000Z",
      },
    ];

    const docs: DocumentRecord[] = [
      {
        id: "doc_int",
        userId: student.id,
        documentType: "INTERNSHIP_CERTIFICATE",
        fileName: "internship.pdf",
        storageKey: "docs/internship.pdf",
        mimeType: "application/pdf",
        fileSize: "100 KB",
        fileSizeBytes: 100000,
        uploadedAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
        verificationStatus: "VERIFIED",
        isSensitive: false,
        isShareableWithRecruiters: true,
      },
    ];

    const dims = buildCareerDNADimensions({
      user: student,
      careerDNA,
      certificates: certs,
      documents: docs,
    });
    const byId = Object.fromEntries(dims.map((d) => [d.id, d]));

    assert.equal(byId.skills.score, 88);
    assert.equal(byId.skills.verificationLevel, "mixed");
    assert.match(byId.skills.statusLines[0].text, /2 skills verified/);
    assert.match(byId.skills.statusLines[1].text, /2 self-reported/);

    assert.equal(byId.projects.score, 90);
    assert.equal(byId.projects.verificationLevel, "mixed");
    assert.match(byId.projects.statusLines[0].text, /2 projects added/);
    assert.match(byId.projects.statusLines[1].text, /1 verified/);

    assert.equal(byId.experience.score, 78);
    assert.equal(byId.experience.verificationLevel, "verified");

    assert.equal(byId.education.score, 85);
    assert.equal(byId.education.verificationLevel, "verified");

    assert.equal(byId.achievements.score, 80);
    assert.equal(byId.achievements.verificationLevel, "verified");
  });

  it("maps overall score thresholds accurately", () => {
    assert.equal(getCareerDNAScoreRating(null).label, "Not Analyzed");
    assert.equal(getCareerDNAScoreRating(86).label, "Career Ready");
    assert.equal(getCareerDNAScoreRating(78).label, "Strong Candidate");
    assert.equal(getCareerDNAScoreRating(64).label, "Good Progress");
    assert.equal(getCareerDNAScoreRating(45).label, "Developing");
  });

  it("produces 3 actionable next steps", () => {
    const student = makeBaseStudent();
    const dims = buildCareerDNADimensions({ user: student });
    const steps = buildCareerDNANextSteps({ user: student }, dims);
    assert.equal(steps.length, 3);
    assert.ok(steps.every((s) => s.title.length > 0 && s.subtitle.length > 0));
  });
});

