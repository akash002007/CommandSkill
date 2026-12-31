import { withWorkspace } from "@/lib/workspace-route";
import { NextRequest, NextResponse } from "next/server";
import { ServerStore } from "@/lib/server-store";

async function handleGET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const role = searchParams.get("role") || "student";
  const userId = searchParams.get("userId") || "student_01";

  const normRole = role.toLowerCase();
  if (normRole === "admin" || normRole === "platform_admin" || normRole === "super_admin") {
    const notifications = ServerStore.getAdminNotifications();
    return NextResponse.json({ success: true, notifications });
  }

  const notifications = ServerStore.getStudentNotifications(userId);
  return NextResponse.json({ success: true, notifications });
}

async function handlePOST(req: NextRequest) {
  const body = await req.json();
  const { notificationId, role, userId } = body;

  const normRole = typeof role === "string" ? role.toLowerCase() : "";
  if ((normRole === "admin" || normRole === "platform_admin" || normRole === "super_admin") && notificationId) {
    ServerStore.markAdminNotificationAsRead(notificationId);
    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ success: true });
}

export const GET = withWorkspace(handleGET);
export const POST = withWorkspace(handlePOST);
