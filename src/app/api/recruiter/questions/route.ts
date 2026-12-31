import { withWorkspace } from "@/lib/workspace-route";
import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedRecruiter } from "@/lib/supabase/server";
import { getQuestions, saveQuestion } from "@/lib/assessment-engine";
import { QuestionSource } from "@/types";

async function handleGET(request: NextRequest) {
  try {
    const auth = await getAuthenticatedRecruiter(request);
    if (!auth.recruiter) {
      return NextResponse.json({ error: auth.error || "Unauthorized" }, { status: auth.status || 401 });
    }

    const { searchParams } = new URL(request.url);
    const ownerType = searchParams.get("ownerType") as QuestionSource | null;
    const category = searchParams.get("category") || undefined;
    const topic = searchParams.get("topic") || undefined;
    const difficulty = searchParams.get("difficulty") || undefined;
    const type = searchParams.get("type") || undefined;
    const search = searchParams.get("search") || undefined;
    const status = (searchParams.get("status") as "ACTIVE" | "ARCHIVED" | "ALL") || undefined;

    const questions = getQuestions(
      {
        ownerType: ownerType || undefined,
        category,
        topic,
        difficulty,
        type,
        search,
        status,
      },
      auth.recruiter
    );

    return NextResponse.json({ success: true, questions, totalCount: questions.length });
  } catch (err) {
    console.error("[GET /api/recruiter/questions] Error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

async function handlePOST(request: NextRequest) {
  try {
    const auth = await getAuthenticatedRecruiter(request);
    if (!auth.recruiter) {
      return NextResponse.json({ error: auth.error || "Unauthorized" }, { status: auth.status || 401 });
    }

    const body = await request.json();
    const result = saveQuestion(body, auth.recruiter);

    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({ success: true, question: result.question });
  } catch (err) {
    console.error("[POST /api/recruiter/questions] Error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export const GET = withWorkspace(handleGET);
export const POST = withWorkspace(handlePOST);
