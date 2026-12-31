import { withWorkspace } from "@/lib/workspace-route";
import { studentFeatureDenial } from "@/lib/student-access-server";
import { NextRequest, NextResponse } from "next/server";
import { getCertificates, getCertificateDNA } from "@/lib/server-store";

async function handleGET(request: NextRequest) {
  const denial = await studentFeatureDenial(request);
  if (denial) return denial;
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId") || "std_default_01";

    const certificates = getCertificates(userId);
    const certificateDNA = getCertificateDNA(userId);

    return NextResponse.json({
      success: true,
      certificates,
      certificateDNA,
    });
  } catch (err: any) {
    console.error("Fetch Certificates API Error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to fetch certificates." },
      { status: 500 }
    );
  }
}

export const GET = withWorkspace(handleGET);
