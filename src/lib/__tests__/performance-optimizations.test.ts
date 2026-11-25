import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it, afterEach } from "node:test";
import { scheduleDiskPersist, flushAllDiskPersistsSync } from "../disk-persist";
import { isSupabaseConfigured, getAuthenticatedUser } from "../supabase/server";
import { signAccessToken } from "../auth-jwt";
import { getApplications, getRecruitmentDrives } from "../recruitment-store";

describe("scheduleDiskPersist coalescing & sync flush", () => {
  const tempDirs: string[] = [];

  afterEach(() => {
    for (const dir of tempDirs) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
    tempDirs.length = 0;
  });

  it("coalesces rapid consecutive writes and writes compact JSON asynchronously", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cmdskill-persist-"));
    tempDirs.push(dir);
    const targetFile = path.join(dir, "store.json");

    let latestVersion = 0;
    let payloadReads = 0;
    for (let i = 1; i <= 10; i++) {
      latestVersion = i;
      scheduleDiskPersist(
        "test-coalesce",
        targetFile,
        () => {
          payloadReads += 1;
          return { version: latestVersion, items: [1, 2, 3] };
        },
        15,
        100
      );
    }

    await new Promise((r) => setTimeout(r, 80));

    assert.equal(fs.existsSync(targetFile), true);
    const raw = fs.readFileSync(targetFile, "utf-8");
    // Compact JSON must not contain formatted newlines
    assert.equal(raw.includes("\n"), false);
    assert.deepEqual(JSON.parse(raw), { version: 10, items: [1, 2, 3] });
    // Coalesced into a single serialization pass instead of 10
    assert.equal(payloadReads, 1);
  });

  it("flushes pending timers synchronously via flushAllDiskPersistsSync", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cmdskill-flush-"));
    tempDirs.push(dir);
    const targetFile = path.join(dir, "flush.json");

    scheduleDiskPersist(
      "test-flush",
      targetFile,
      () => ({ flushed: true }),
      5000,
      10000
    );

    assert.equal(fs.existsSync(targetFile), false);
    flushAllDiskPersistsSync();
    assert.equal(fs.existsSync(targetFile), true);
    assert.deepEqual(JSON.parse(fs.readFileSync(targetFile, "utf-8")), { flushed: true });
  });
});

describe("Supabase configuration guard & local JWT auth fast-path", () => {
  const origUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const origKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  afterEach(() => {
    if (origUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    else process.env.NEXT_PUBLIC_SUPABASE_URL = origUrl;
    if (origKey === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    else process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = origKey;
  });

  it("treats empty or placeholder Supabase env vars as unconfigured", () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    assert.equal(isSupabaseConfigured(), false);

    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://placeholder-project.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "placeholder-anon-key";
    assert.equal(isSupabaseConfigured(), false);

    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://real-project.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "real-anon-key-123";
    assert.equal(isSupabaseConfigured(), true);
  });

  it("authenticates signed local Bearer JWT via fast-path without remote network calls", async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    const token = await signAccessToken({
      userId: "usr_perf_test_1",
      email: "perf@commandskill.test",
      role: "RECRUITER",
      name: "Perf Recruiter",
      company_id: "comp_perf",
    });

    const req = new Request("http://localhost:3000/api/recruiter/drives", {
      headers: { Authorization: `Bearer ${token}` },
    });

    const start = performance.now();
    const res = await getAuthenticatedUser(req, ["RECRUITER"]);
    const elapsedMs = performance.now() - start;

    assert.equal(res.status, 200);
    assert.equal(res.error, null);
    assert.equal(res.user?.id, "usr_perf_test_1");
    assert.equal(res.user?.role, "RECRUITER");
    assert.equal(res.user?.company_id, "comp_perf");
    assert.ok(elapsedMs < 150, `Expected sub-150ms fast-path auth, got ${elapsedMs.toFixed(1)}ms`);
  });

  it("enforces RBAC role checks cleanly on fast-path JWT", async () => {
    const token = await signAccessToken({
      userId: "usr_stu_test_1",
      email: "student@commandskill.test",
      role: "STUDENT",
      name: "Student Tester",
    });

    const req = new Request("http://localhost:3000/api/recruiter/drives", {
      headers: { Authorization: `Bearer ${token}` },
    });

    const res = await getAuthenticatedUser(req, ["RECRUITER"]);
    assert.equal(res.status, 403);
    assert.equal(res.user, null);
  });
});

describe("getRecruitmentDrives single-pass count aggregation", () => {
  it("matches exact application stage counts per drive", () => {
    const drives = getRecruitmentDrives();
    const apps = getApplications();

    for (const drive of drives) {
      const driveApps = apps.filter((a) => a.driveId === drive.id);
      const expectedEligible = driveApps.filter((a) => a.eligibility?.status === "ELIGIBLE").length;
      const expectedShortlisted = driveApps.filter((a) =>
        ["SHORTLISTED", "IN_SELECTION", "SELECTED"].includes(a.status)
      ).length;
      const expectedSelected = driveApps.filter((a) => a.status === "SELECTED").length;

      assert.equal(drive.applicantsCount, driveApps.length);
      assert.equal(drive.eligibleCount, expectedEligible);
      assert.equal(drive.shortlistedCount, expectedShortlisted);
      assert.equal(drive.selectedCount, expectedSelected);
    }
  });
});

