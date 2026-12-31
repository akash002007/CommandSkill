import { ServerStore } from "../server-store";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it, before, after, afterEach } from "node:test";
import { NextRequest } from "next/server";
import { signAccessToken } from "../auth-jwt";
import { flushAllDiskPersistsSync } from "../disk-persist";
import {
  StoreUnavailableError,
  setRecruitmentStoreFaultForTests,
  queryRecruiterInternships,
  queryRecruiterStudents,
} from "../recruitment-store";
import {
  GET as getInternshipsRoute,
  POST as postInternshipsRoute,
  PATCH as patchInternshipsRoute,
} from "../../app/api/recruiter/internships/route";
import {
  GET as getStudentsRoute,
  PATCH as patchStudentsRoute,
} from "../../app/api/recruiter/students/route";
import { GET as getApplicationsRoute } from "../../app/api/recruiter/applications/route";
import { GET as getCareerDnaRoute } from "../../app/api/student/career-dna/route";

const DATA_DIR = path.join(process.cwd(), ".data");
const RECRUITMENT_DB_FILE = path.join(DATA_DIR, "recruitment-store-db.json");

let dbExistedBefore = false;
let dbSnapshotBefore: Buffer | null = null;

before(() => {
  dbExistedBefore = fs.existsSync(RECRUITMENT_DB_FILE);
  if (dbExistedBefore) {
    dbSnapshotBefore = fs.readFileSync(RECRUITMENT_DB_FILE);
  }
});

afterEach(() => {
  setRecruitmentStoreFaultForTests(null);
});

after(() => {
  setRecruitmentStoreFaultForTests(null);
  flushAllDiskPersistsSync();
  if (dbExistedBefore && dbSnapshotBefore) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(RECRUITMENT_DB_FILE, dbSnapshotBefore);
  } else if (!dbExistedBefore && fs.existsSync(RECRUITMENT_DB_FILE)) {
    fs.rmSync(RECRUITMENT_DB_FILE, { force: true });
  }
});

async function makeToken(overrides: {
  userId?: string;
  email?: string;
  role?: any;
  name?: string;
  company_id?: string;
  expiresIn?: string;
}) {
  return signAccessToken(
    {
      userId: overrides.userId || "recruiter_01",
      email: overrides.email || "barun@stripe.com",
      role: overrides.role || "RECRUITER",
      name: overrides.name || "Barun",
      company_id: overrides.company_id,
    },
    overrides.expiresIn || "1h"
  );
}

describe("Recruiter Internships & Students API Routes", () => {
  it("returns 200 with real internships & students for valid RECRUITER and COMPANY_ADMIN JWTs", async () => {
    const recruiterToken = await makeToken({
      userId: "recruiter_01",
      role: "RECRUITER",
      company_id: "comp_stripe",
    });
    const registered = ServerStore.registerUser({
      name: "Live Candidate", email: "live@example.org", role: "student", password: "test-only",
    });
    if ("error" in registered) assert.fail(registered.error);
    const companyAdminToken = await makeToken({
      userId: "recruiter_admin_01",
      role: "COMPANY_ADMIN",
      company_id: "comp_stripe",
    });

    const resInt = await getInternshipsRoute(
      new NextRequest("http://localhost:3000/api/recruiter/internships", {
        headers: { Authorization: `Bearer ${recruiterToken}` },
      })
    );
    assert.equal(resInt.status, 200);
    const dataInt = await resInt.json();
    assert.equal(dataInt.success, true);
    assert.ok(Array.isArray(dataInt.internships) && dataInt.internships.length > 0);
    assert.ok(typeof dataInt.totalCount === "number");

    const resStu = await getStudentsRoute(
      new NextRequest("http://localhost:3000/api/recruiter/students", {
        headers: { Authorization: `Bearer ${companyAdminToken}` },
      })
    );
    assert.equal(resStu.status, 200);
    const dataStu = await resStu.json();
    assert.equal(dataStu.success, true);
    assert.ok(Array.isArray(dataStu.students) && dataStu.students.length > 0);
    assert.ok(dataStu.students.some((student: { id: string }) => student.id === registered.user.id));
    assert.ok(!dataStu.students.some((student: { id: string }) => student.id === "cand_1"));
    assert.ok(Array.isArray(dataStu.facets?.skills));
    assert.ok(Array.isArray(dataStu.facets?.universities));
  });

  it("rejects unauthorized, expired, and malformed tokens with 401 (never 500 or dev fallback)", async () => {
    const expiredToken = await makeToken({
      userId: "recruiter_01",
      role: "RECRUITER",
      company_id: "comp_stripe",
      expiresIn: "-10s",
    });

    for (const badHeader of [undefined, "Bearer invalid.jwt.token", `Bearer ${expiredToken}`]) {
      const headers: Record<string, string> = badHeader ? { Authorization: badHeader } : {};

      // Only force 401 on unauthenticated in production OR whenever an explicit bad token is sent
      const resInt = await getInternshipsRoute(
        new NextRequest("http://localhost:3000/api/recruiter/internships", { headers })
      );
      const resStu = await getStudentsRoute(
        new NextRequest("http://localhost:3000/api/recruiter/students", { headers })
      );

      if (badHeader) {
        assert.equal(resInt.status, 401);
        assert.equal(resStu.status, 401);
      } else {
        // Without headers in non-dev/test env (NODE_ENV=test), step 6 dev fallback does NOT trigger -> 401
        assert.equal(resInt.status, 401);
        assert.equal(resStu.status, 401);
      }
    }
  });

  it("forbids non-recruiter roles (STUDENT) and unbound recruiters with 403", async () => {
    const studentToken = await makeToken({
      userId: "student_01",
      role: "STUDENT",
    });
    const unboundRecruiterToken = await makeToken({
      userId: "recruiter_unbound",
      role: "RECRUITER",
      company_id: undefined,
    });

    const resIntStudent = await getInternshipsRoute(
      new NextRequest("http://localhost:3000/api/recruiter/internships", {
        headers: { Authorization: `Bearer ${studentToken}` },
      })
    );
    assert.equal(resIntStudent.status, 403);

    const resStuStudent = await getStudentsRoute(
      new NextRequest("http://localhost:3000/api/recruiter/students", {
        headers: { Authorization: `Bearer ${studentToken}` },
      })
    );
    assert.equal(resStuStudent.status, 403);

    const resUnbound = await getInternshipsRoute(
      new NextRequest("http://localhost:3000/api/recruiter/internships", {
        headers: { Authorization: `Bearer ${unboundRecruiterToken}` },
      })
    );
    assert.equal(resUnbound.status, 403);
  });

  it("enforces company ownership isolation for internships (POST/GET/PATCH) and shortlists", async () => {
    // Both companies and the candidate must be in the same live workspace.
    const candidate = ServerStore.registerUser({
      name: "Test Candidate", email: "candidate@example.org", role: "student", password: "test-only",
    });
    if ("error" in candidate) assert.fail(candidate.error);
    const stripeToken = await makeToken({
      userId: "recruiter_stripe_test",
      role: "RECRUITER",
      company_id: "comp_stripe",
    });
    const openaiToken = await makeToken({
      userId: "recruiter_openai",
      role: "RECRUITER",
      company_id: "comp_openai",
    });

    // OpenAI creates a listing
    const createRes = await postInternshipsRoute(
      new NextRequest("http://localhost:3000/api/recruiter/internships", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${openaiToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: "OpenAI Isolated Research Intern",
          department: "AI Research",
          location: "San Francisco, CA",
          stipend: "$10,000/mo",
        }),
      })
    );
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    const openaiListingId = created.internship.id;

    // Stripe must NOT see OpenAI's listing
    const stripeListRes = await getInternshipsRoute(
      new NextRequest("http://localhost:3000/api/recruiter/internships", {
        headers: { Authorization: `Bearer ${stripeToken}` },
      })
    );
    const stripeList = await stripeListRes.json();
    assert.equal(
      stripeList.internships.some((item: any) => item.id === openaiListingId),
      false
    );

    // Stripe must receive 403 when trying to PATCH OpenAI's listing
    const crossPatchRes = await patchInternshipsRoute(
      new NextRequest("http://localhost:3000/api/recruiter/internships", {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${stripeToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id: openaiListingId, status: "Paused" }),
      })
    );
    assert.equal(crossPatchRes.status, 403);

    // Per-company shortlist isolation on /api/recruiter/students
    const toggleRes = await patchStudentsRoute(
      new NextRequest("http://localhost:3000/api/recruiter/students", {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${openaiToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ studentId: candidate.user.id }),
      })
    );
    assert.equal(toggleRes.status, 200);
    const toggleJson = await toggleRes.json();
    assert.equal(toggleJson.isShortlisted, true);
    assert.equal(toggleJson.shortlistedCount, 1);

    const openaiShortlistedRes = await getStudentsRoute(
      new NextRequest("http://localhost:3000/api/recruiter/students?tab=shortlisted", {
        headers: { Authorization: `Bearer ${openaiToken}` },
      })
    );
    const openaiShortlisted = await openaiShortlistedRes.json();
    assert.equal(openaiShortlisted.students.length, 1);
    assert.equal(openaiShortlisted.students[0].id, candidate.user.id);
  });

  it("handles empty datasets, missing/null optional fields, and 1,200+ record scalability cleanly", () => {
    // Empty dataset
    const emptyInt = queryRecruiterInternships({ companyId: "comp_stripe", _overrideItems: [] });
    assert.equal(emptyInt.internships.length, 0);
    assert.equal(emptyInt.totalPages, 1);

    const emptyStu = queryRecruiterStudents({ companyId: "comp_stripe", _overrideStudents: [] });
    assert.equal(emptyStu.students.length, 0);
    assert.equal(emptyStu.totalPages, 1);

    // Malformed / missing / null optional fields must normalize safely without crashes
    const messyStu = queryRecruiterStudents({
      companyId: "comp_stripe",
      _overrideStudents: [
        {
          id: "messy_1",
          name: null,
          skills: null,
          cgpa: null,
          bio: undefined,
          graduationYear: null,
          projects: null,
          careerDNA: {
            overallScore: 88,
            topSkills: [{ name: "Go", score: 92 }, null],
            verified: true,
          },
        },
      ],
    });
    assert.equal(messyStu.students.length, 1);
    assert.deepEqual(messyStu.students[0].skills, []);
    assert.deepEqual(messyStu.students[0].projects, []);
    assert.equal(messyStu.students[0].careerDNA?.score, 88);
    assert.deepEqual(messyStu.students[0].careerDNA?.topSkills, ["Go"]);

    // Large dataset: 1,200 internships + 1,200 students should paginate fast (< 250ms)
    const bigInternships = Array.from({ length: 1200 }, (_, i) => ({
      id: `big_int_${i}`,
      title: `Backend Engineer Intern #${i}`,
      department: "Engineering",
      location: "Remote",
      workType: "Remote" as const,
      internshipType: "Summer 2026",
      openingsCount: 2,
      status: (i % 2 === 0 ? "Active" : "Paused") as "Active" | "Paused",
      requiredSkills: ["TypeScript", "Node.js"],
      degreeRequirements: "B.Tech",
      branchRequirements: "CS",
      minCgpa: "3.0",
      gradYearRequirements: [2026],
      companyId: "comp_stripe",
      applicationsCount: i,
      shortlistedCount: 0,
      viewsCount: i * 10,
      postedDate: "2026-03-01",
      stipend: "$50/hr",
      duration: "12 Weeks",
      deadline: "Apr 2026",
      description: "Build distributed APIs.",
      responsibilities: [] as string[],
    }));
    const bigStudents = Array.from({ length: 1200 }, (_, i) => ({
      id: `big_stu_${i}`,
      name: `Candidate ${i}`,
      university: i % 3 === 0 ? "MIT" : "Stanford University",
      degree: "B.S. CS",
      graduationYear: 2026,
      cgpa: "3.9 / 4.0",
      skills: ["TypeScript", "React", "PostgreSQL"],
      bio: "Systems builder.",
      careerDNA: { score: 60 + (i % 40) },
    }));

    const t0 = performance.now();
    const resBigInt = queryRecruiterInternships({
      companyId: "comp_stripe",
      status: "Active",
      page: 2,
      pageSize: 20,
      _overrideItems: bigInternships,
    });
    const resBigStu = queryRecruiterStudents({
      companyId: "comp_stripe",
      sortBy: "dna_high",
      page: 3,
      pageSize: 25,
      _overrideStudents: bigStudents,
    });
    const elapsed = performance.now() - t0;

    assert.equal(resBigInt.totalCount, 600);
    assert.equal(resBigInt.internships.length, 20);
    assert.equal(resBigInt.totalPages, 30);

    assert.equal(resBigStu.totalCount, 1200);
    assert.equal(resBigStu.students.length, 25);
    assert.equal(resBigStu.totalPages, 48);
    assert.ok(elapsed < 350, `Expected large dataset query < 350ms, took ${elapsed.toFixed(1)}ms`);
  });

  it("propagates simulated DB/store outage as HTTP 503 and recovers cleanly to HTTP 200", async () => {
    const token = await makeToken({
      userId: "recruiter_01",
      role: "RECRUITER",
      company_id: "comp_stripe",
    });

    setRecruitmentStoreFaultForTests(new StoreUnavailableError("Simulated Postgres timeout"));

    const intDown = await getInternshipsRoute(
      new NextRequest("http://localhost:3000/api/recruiter/internships", {
        headers: { Authorization: `Bearer ${token}` },
      })
    );
    const stuDown = await getStudentsRoute(
      new NextRequest("http://localhost:3000/api/recruiter/students", {
        headers: { Authorization: `Bearer ${token}` },
      })
    );
    const appsDown = await getApplicationsRoute(
      new NextRequest("http://localhost:3000/api/recruiter/applications?countsOnly=1", {
        headers: { Authorization: `Bearer ${token}` },
      })
    );

    assert.equal(intDown.status, 503);
    assert.equal(stuDown.status, 503);
    assert.equal(appsDown.status, 503);

    // Clear simulated failure -> immediate clean recovery
    setRecruitmentStoreFaultForTests(null);

    const intUp = await getInternshipsRoute(
      new NextRequest("http://localhost:3000/api/recruiter/internships", {
        headers: { Authorization: `Bearer ${token}` },
      })
    );
    const stuUp = await getStudentsRoute(
      new NextRequest("http://localhost:3000/api/recruiter/students", {
        headers: { Authorization: `Bearer ${token}` },
      })
    );
    const appsUp = await getApplicationsRoute(
      new NextRequest("http://localhost:3000/api/recruiter/applications?countsOnly=1", {
        headers: { Authorization: `Bearer ${token}` },
      })
    );

    assert.equal(intUp.status, 200);
    assert.equal(stuUp.status, 200);
    assert.equal(appsUp.status, 200);
    const appsUpJson = await appsUp.json();
    assert.equal(typeof appsUpJson.pendingReviewCount, "number");
  });

  it("enforces case-insensitive Career DNA authorization and blocks unauthenticated ?userId= spoofing", async () => {
    const recruiterToken = await makeToken({
      userId: "recruiter_01",
      role: "RECRUITER",
      company_id: "comp_stripe",
    });
    const studentToken = await makeToken({
      userId: "student_01",
      role: "STUDENT",
    });
    const otherStudentToken = await makeToken({
      userId: "student_other_99",
      role: "STUDENT",
    });

    const unauthRes = await getCareerDnaRoute(
      new NextRequest("http://localhost:3000/api/student/career-dna?userId=student_01")
    );
    assert.equal(unauthRes.status, 401);

    const recruiterRes = await getCareerDnaRoute(
      new NextRequest("http://localhost:3000/api/student/career-dna?userId=student_01", {
        headers: { Authorization: `Bearer ${recruiterToken}` },
      })
    );
    assert.equal(recruiterRes.status, 200);

    const ownerRes = await getCareerDnaRoute(
      new NextRequest("http://localhost:3000/api/student/career-dna?userId=student_01", {
        headers: { Authorization: `Bearer ${studentToken}` },
      })
    );
    assert.equal(ownerRes.status, 200);

    const crossStudentRes = await getCareerDnaRoute(
      new NextRequest("http://localhost:3000/api/student/career-dna?userId=student_01", {
        headers: { Authorization: `Bearer ${otherStudentToken}` },
      })
    );
    assert.equal(crossStudentRes.status, 403);
  });
});
