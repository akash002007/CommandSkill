import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { NextRequest } from "next/server";
import { signAccessToken } from "../auth-jwt";
import { ServerStore } from "../server-store";
import { GET as documents } from "../../app/api/documents/route";
import { GET as access } from "../../app/api/documents/[id]/access/route";
import { GET as download } from "../../app/api/documents/[id]/download/route";
import { POST as resume } from "../../app/api/resume/upload/route";
import { POST as certificate } from "../../app/api/certificates/upload/route";

test("student uploads appear together and originals are scoped to their owner", async () => {
  const id = randomUUID();
  const other = randomUUID();
  const session = async (userId: string) => ({
    Authorization: "Bearer " + await signAccessToken({
      userId, role: "STUDENT", email: userId + "@example.com", name: "Test Student",
    }),
  });
  const owner = await session(id);
  const stranger = await session(other);
  const base = "http://localhost:3000";
  const list = async (headers: HeadersInit) => {
    const res = await documents(new NextRequest(base + "/api/documents?userId=" + id, { headers }));
    return (await res.json()).documents;
  };
  ServerStore.updateStudentProfile(id, { role: "student", verificationStatus: "approved", accountAccessStatus: "ACTIVE" });
  const bytes = "%PDF-1.4\nResume test\n%%EOF";
  for (const [name, upload] of [["resume", resume], ["certificates", certificate]] as const) {
    const body = new FormData();
    body.set("file", new File([bytes], name + ".pdf", { type: "application/pdf" }));
    body.set("userId", other);
    const response = await upload(new NextRequest(base + "/api/" + name + "/upload", {
      method: "POST", body, headers: owner,
    }));
    assert.ok(response.ok, await response.text());
  }
  assert.deepEqual(await list(stranger), []);
  const files = await list(owner);
  assert.deepEqual(files.map((f: { fileName: string }) => f.fileName).sort(), ["certificates.pdf", "resume.pdf"]);
  for (const file of files) {
    const params = { params: Promise.resolve({ id: file.id }) };
    const url = base + "/api/documents/" + file.id + "/access";
    assert.equal((await access(new NextRequest(url, { headers: stranger }), params)).status, 403);
    const link = await access(new NextRequest(url, { headers: owner }), params);
    const signed = base + (await link.json()).accessUrl + "&inline=true";
    assert.equal((await download(new NextRequest(signed, { headers: stranger }), params)).status, 403);
    const response = await download(new NextRequest(signed, { headers: owner }), params);
    assert.match(response.headers.get("content-disposition") || "", /^inline/);
    assert.equal(await response.text(), bytes);
    assert.equal(ServerStore.deleteDocument(id, file.id), true);
    assert.equal(ServerStore.getDocumentBuffer(file.id), null);
  }
});
