import test from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { PATCH } from "../../app/api/student/profile/route";
import { buildCareerDNADimensions } from "../../components/career-dna/career-dna-dimensions";
import { defaultStudentUser } from "../../data/mock-users";
import { signAccessToken } from "../auth-jwt";
import { ServerStore } from "../server-store";
import type { StudentProfile } from "../../types";

function score(user: StudentProfile, suggestions: string[] = []) {
  return buildCareerDNADimensions({
    user, careerDNA: { potentialCareerDirections: suggestions },
  }).find(card => card.id === "goals")?.score;
}

test("only demo accounts receive the legacy goal score", () => {
  const demo = { ...defaultStudentUser, bio: "", headline: "Student", status: "Not Looking" as const };
  assert.equal(score(demo), 70);
  assert.equal(score({ ...demo, id: "live", bio: "Bio" }, ["Developer"]), 0);
});

test("saved goals determine completion independently of academic profile data", async () => {
  const result = ServerStore.registerUser({
    name: "Goal Test", email: "goals-" + Date.now() + "@example.org", role: "student", password: "test-only",
  });
  if ("error" in result) assert.fail(result.error);
  const { id, email, name } = result.user;
  const token = await signAccessToken({ userId: id, email, name, role: "STUDENT" });
  const load = () => ServerStore.getStudentProfileById(id)!;
  const initial = load();
  const save = (targetRole: string, focus: string, availability: string) =>
    PATCH(new NextRequest("http://localhost:3000/api/student/profile", {
      method: "PATCH", headers: { Authorization: "Bearer " + token },
      body: JSON.stringify({ careerGoals: { targetRole, focus, availability }, score: 100 }),
    }));
  assert.equal(score(initial), 0);
  for (const [role, focus, availability, expected] of [
    ["Developer", "  ", "", 33],
    ["Developer", "Backend", "", 67],
    ["Developer", "Backend", "Open to internships", 100],
    ["", "", "", 0],
  ] as const) {
    assert.equal((await save(role, focus, availability)).status, 200);
    assert.equal(score(load()), expected);
    assert.equal(load().headline, initial.headline);
    assert.equal(load().specialization, initial.specialization);
  }
  assert.equal((await save("Engineer", "", "invalid")).status, 400);
  assert.equal(score(load()), 0);
});
