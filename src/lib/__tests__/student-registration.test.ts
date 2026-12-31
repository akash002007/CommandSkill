import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { ServerStore } from "../server-store";
import type { StudentProfile } from "../../types";

for (const domain of ["example.com", "campus.edu", "college.ac.in"]) {
  test(`Student registration and sign-in require verification for ${domain}`, () => {
    const email = randomUUID() + "@" + domain;
    const input = { role: "student" as const, email, name: "Test Student", password: randomUUID() };
    const signup = ServerStore.registerUser(input);
    const login = ServerStore.authenticateWithPassword(email, input.password, "student");
    const google = { googleId: randomUUID(), email: "google-" + email, name: input.name };
    for (const result of [signup, login, ServerStore.handleGoogleAuth(google), ServerStore.handleGoogleAuth(google)]) {
      if ("error" in result) assert.fail(result.error);
      const student = result.user as StudentProfile;
      assert.equal(student.verificationStatus, "not_submitted");
      assert.equal(student.accountStatus, "account_created");
      assert.equal(student.onboardingCompleted, false);
      assert.equal(result.redirectUrl, "/onboarding?step=verification");
    }
    const duplicate = ServerStore.registerUser(input);
    assert.ok("error" in duplicate && duplicate.status === 409);
  });
}
