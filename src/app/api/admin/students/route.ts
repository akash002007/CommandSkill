import { withWorkspace } from "@/lib/workspace-route";
import { NextRequest, NextResponse } from "next/server";
import { ServerStore } from "@/lib/server-store";

async function handleGET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const query = searchParams.get("query") || undefined;
  const status = searchParams.get("status") || undefined;

  const students = ServerStore.getAllStudents(query, status);
  return NextResponse.json({ success: true, count: students.length, students });
}

export const GET = withWorkspace(handleGET);
