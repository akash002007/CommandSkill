import { NextRequest, NextResponse } from "next/server";
import { defaultStudentUser } from "@/data/mock-users";
import { getAuthenticatedUser } from "@/lib/auth-server";
import { ServerStore } from "@/lib/server-store";
import { SkillIntelligenceEngine } from "@/lib/skill-intelligence";
import { SkillCategory } from "@/types";

export const dynamic = "force-dynamic";

function resolveStudent(userId: string) {
  return (
    ServerStore.getStudent(userId) ||
    (userId === defaultStudentUser.id || userId === "student_01" ? defaultStudentUser : null)
  );
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const authUser = await getAuthenticatedUser(request);
    const targetUserId =
      searchParams.get("userId") || searchParams.get("studentId") || authUser?.userId || "student_01";

    const student = resolveStudent(targetUserId);
    if (!student) {
      return NextResponse.json(
        { error: `Student profile not found for ID: ${targetUserId}` },
        { status: 404 }
      );
    }

    const payload = SkillIntelligenceEngine.aggregateStudentSkills(student, {
      customUserId: targetUserId,
    });

    return NextResponse.json(payload, { status: 200 });
  } catch (error) {
    console.error("[GET /api/student/skills] Error:", error);
    return NextResponse.json(
      { error: "Internal server error while aggregating skill intelligence" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const authUser = await getAuthenticatedUser(request);
    const body = await request.json().catch(() => ({}));
    const targetUserId = body.studentId || body.userId || authUser?.userId || "student_01";

    let student = resolveStudent(targetUserId);
    if (!student) {
      student = { ...defaultStudentUser, id: targetUserId };
      ServerStore.saveStudentProfile(student);
    }

    const action = body.action || "add";

    if (action === "sync") {
      const payload = SkillIntelligenceEngine.aggregateStudentSkills(student, {
        customUserId: targetUserId,
        forceFresh: true,
      });
      return NextResponse.json({ success: true, payload }, { status: 200 });
    }

    if (action === "add") {
      const skillName = (body.name || body.skillName || "").trim();
      const category: SkillCategory | undefined = body.category;

      if (!skillName) {
        return NextResponse.json(
          { error: "Skill name is required for manual addition" },
          { status: 400 }
        );
      }

      const result = SkillIntelligenceEngine.addStudentSkill(targetUserId, skillName, category);
      const updatedStudent = resolveStudent(targetUserId) || student;
      const payload = SkillIntelligenceEngine.aggregateStudentSkills(updatedStudent, {
        customUserId: targetUserId,
      });

      return NextResponse.json(
        {
          success: true,
          skillName: result.skillName,
          isNew: result.isNew,
          payload,
        },
        { status: result.isNew ? 201 : 200 }
      );
    }

    return NextResponse.json({ error: `Unsupported action: ${action}` }, { status: 400 });
  } catch (error) {
    console.error("[POST /api/student/skills] Error:", error);
    return NextResponse.json(
      { error: "Failed to process skill action" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const authUser = await getAuthenticatedUser(request);
    const searchParams = request.nextUrl.searchParams;
    const body = await request.json().catch(() => ({}));

    const targetUserId =
      searchParams.get("userId") ||
      searchParams.get("studentId") ||
      body.studentId ||
      authUser?.userId ||
      "student_01";

    const skillName = (
      searchParams.get("name") ||
      searchParams.get("skill") ||
      body.name ||
      body.skill ||
      ""
    ).trim();

    if (!skillName) {
      return NextResponse.json(
        { error: "Skill name is required for deletion" },
        { status: 400 }
      );
    }

    const removed = SkillIntelligenceEngine.removeStudentSkill(targetUserId, skillName);
    const student = resolveStudent(targetUserId) || defaultStudentUser;
    const payload = SkillIntelligenceEngine.aggregateStudentSkills(student, {
      customUserId: targetUserId,
    });

    return NextResponse.json(
      {
        success: true,
        removed,
        payload,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("[DELETE /api/student/skills] Error:", error);
    return NextResponse.json(
      { error: "Failed to remove skill" },
      { status: 500 }
    );
  }
}
