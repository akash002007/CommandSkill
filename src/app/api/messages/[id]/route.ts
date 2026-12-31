import { withWorkspace } from "@/lib/workspace-route";
import { studentFeatureDenial } from "@/lib/student-access-server";
import { NextRequest, NextResponse } from "next/server";
import {
  getConversationById,
  markConversationAsRead,
  normalizeUserRole,
} from "@/lib/messaging-engine";

async function handleGET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const denial = await studentFeatureDenial(req);
  if (denial) return denial;
  try {
    const { id } = await context.params;
    const { searchParams } = new URL(req.url);
    const roleParam = searchParams.get("role") || "STUDENT";
    const normRole = normalizeUserRole(roleParam);

    const conv = getConversationById(id, normRole);
    if (!conv) {
      return NextResponse.json(
        { success: false, error: "Conversation not found or unauthorized" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      conversation: conv,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || "Internal server error" },
      { status: 500 }
    );
  }
}

async function handlePATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const denial = await studentFeatureDenial(req);
  if (denial) return denial;
  try {
    const { id } = await context.params;
    const { searchParams } = new URL(req.url);
    const roleParam = searchParams.get("role") || "STUDENT";
    const normRole = normalizeUserRole(roleParam);

    const updated = markConversationAsRead(id, normRole);
    if (!updated) {
      return NextResponse.json(
        { success: false, error: "Conversation not found or unauthorized" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      read: true,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || "Internal server error" },
      { status: 500 }
    );
  }
}

export const GET = withWorkspace(handleGET);
export const PATCH = withWorkspace(handlePATCH);
