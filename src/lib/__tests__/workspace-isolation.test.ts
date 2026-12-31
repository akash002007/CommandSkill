import test from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { signAccessToken } from "../auth-jwt";
import { isDemoAccount } from "../demo-accounts";
import { inWorkspace } from "../workspace-scope";
import { ServerStore } from "../server-store";
import { internshipActions } from "../internship-actions";
import { GET as documents } from "../../app/api/documents/route";
import { POST as openDemo } from "../../app/api/auth/demo/route";

test("only reserved account IDs select a demo dashboard", () => {
  for (const role of ["student", "admin", "college", "recruiter"]) {
    assert.ok(isDemoAccount(role + "_01"));
    assert.equal(isDemoAccount(role + "_1234567890123"), false);
  }
});

test("parallel signed requests keep demo and live profiles and documents separate", async () => {
  const reg = ServerStore.registerUser({
    name: "Isolation test", email: "isolation-" + Date.now() + "@example.org",
    role: "student", password: "test-only",
  });
  if ("error" in reg) assert.fail(reg.error);
  const id = reg.user.id;
  assert.ok(ServerStore.getStudentProfileById(id));
  assert.equal(ServerStore.getStudentProfileById("student_01"), null);
  assert.equal(inWorkspace(true, () => ServerStore.getStudentProfileById(id)), null);
  async function headers(userId: string) {
    const token = await signAccessToken({ userId, name: "Test", email: "test@example.org", role: "STUDENT" });
    return { Authorization: "Bearer " + token };
  }
  const request = async (userId: string) => documents(new NextRequest(
    "http://localhost:3000/api/documents?userId=student_01", { headers: await headers(userId) }
  ));
  const [real, demo] = await Promise.all([request(id), request("student_01")]);
  assert.equal(real.status, 200);
  assert.equal(demo.status, 200);
  assert.deepEqual((await real.json()).documents, []);
  assert.ok((await demo.json()).count > 0);
  const response = await openDemo(new NextRequest("http://localhost:3000/api/auth/demo", {
    method: "POST", headers: await headers(id), body: JSON.stringify({ role: "admin" }),
  }));
  assert.equal(response.status, 403);
});

test("local internship actions are private to each live student and separate from demos", () => {
  const first = internshipActions("first");
  first.localSavedInternships.add("job");
  first.localAppliedInternships.add("job");
  for (const other of [internshipActions("second"), inWorkspace(true, () => internshipActions("first"))]) {
    assert.equal(other.localSavedInternships.has("job"), false);
    assert.equal(other.localAppliedInternships.has("job"), false);
  }
});
