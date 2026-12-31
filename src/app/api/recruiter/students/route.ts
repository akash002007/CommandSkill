import { withWorkspace } from "@/lib/workspace-route";
import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser, AuthenticatedUser } from "@/lib/supabase/server";
import {
  StoreUnavailableError,
  queryRecruiterStudents,
  toggleCompanyShortlist,
} from "@/lib/recruitment-store";

export const dynamic = "force-dynamic";

const ALLOWED_ROLES = [
  "RECRUITER",
  "COMPANY_ADMIN",
  "PLATFORM_ADMIN",
  "SUPER_ADMIN",
  "ADMIN",
];

function isAdminRole(role: string): boolean {
  return ["PLATFORM_ADMIN", "SUPER_ADMIN", "ADMIN"].includes((role || "").toUpperCase());
}

function resolveRecruiterCompanyId(user: AuthenticatedUser): string | undefined {
  if (user.company_id && user.company_id.trim()) return user.company_id.trim();
  if (user.id === "recruiter_01") return "comp_stripe";
  return undefined;
}

function handleStoreError(err: unknown, context: string) {
  if (err instanceof StoreUnavailableError || (err as any)?.code === "STORE_UNAVAILABLE") {
    console.error(`[${context}] Store unavailable:`, err);
    return NextResponse.json(
      {
        success: false,
        error: "Candidate directory store is temporarily unavailable. Please retry.",
        code: "STORE_UNAVAILABLE",
      },
      { status: 503 }
    );
  }
  console.error(`[${context}] Unexpected error:`, err);
  return NextResponse.json(
    { success: false, error: "Internal Server Error" },
    { status: 500 }
  );
}

async function handleGET(request: NextRequest) {
  try {
    const auth = await getAuthenticatedUser(request, ALLOWED_ROLES);
    if (!auth.user) {
      return NextResponse.json(
        { success: false, error: auth.error || "Unauthorized" },
        { status: auth.status || 401 }
      );
    }

    const isAdmin = isAdminRole(auth.user.role);
    const companyId = resolveRecruiterCompanyId(auth.user);

    if (!isAdmin && !companyId) {
      return NextResponse.json(
        { success: false, error: "Forbidden: Recruiter account is not bound to a company." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const tabParam = searchParams.get("tab") === "shortlisted" ? "shortlisted" : "discovery";
    const search = searchParams.get("search") || "";
    const stream = searchParams.get("stream") || "all";
    const university = searchParams.get("university") || "all";
    const skill = searchParams.get("skill") || "all";
    const gradYear = searchParams.get("gradYear") || "all";
    const minCgpa = searchParams.get("minCgpa") || "all";
    const careerDna = searchParams.get("careerDna") || "all";
    const sortBy = searchParams.get("sortBy") || "recommended";

    const rawPage = searchParams.get("page");
    const rawPageSize = searchParams.get("pageSize") || searchParams.get("limit");
    const page = rawPage ? Number.parseInt(rawPage, 10) : 1;
    const pageSize = rawPageSize ? Number.parseInt(rawPageSize, 10) : 18;

    if ((rawPage && !Number.isFinite(page)) || (rawPageSize && !Number.isFinite(pageSize))) {
      return NextResponse.json(
        { success: false, error: "Invalid pagination query parameters." },
        { status: 400 }
      );
    }

    const result = queryRecruiterStudents({
      companyId: companyId || "comp_stripe",
      tab: tabParam,
      search,
      stream,
      university,
      skill,
      gradYear,
      minCgpa,
      careerDna,
      sortBy,
      page,
      pageSize,
    });

    return NextResponse.json({
      success: true,
      students: result.students,
      totalCount: result.totalCount,
      totalDiscoveryCount: result.totalDiscoveryCount,
      shortlistedCount: result.shortlistedCount,
      page: result.page,
      pageSize: result.pageSize,
      totalPages: result.totalPages,
      facets: result.facets,
    });
  } catch (err) {
    return handleStoreError(err, "GET /api/recruiter/students");
  }
}

async function handlePATCH(request: NextRequest) {
  try {
    const auth = await getAuthenticatedUser(request, ALLOWED_ROLES);
    if (!auth.user) {
      return NextResponse.json(
        { success: false, error: auth.error || "Unauthorized" },
        { status: auth.status || 401 }
      );
    }

    const isAdmin = isAdminRole(auth.user.role);
    const companyId = resolveRecruiterCompanyId(auth.user);
    if (!isAdmin && !companyId) {
      return NextResponse.json(
        { success: false, error: "Forbidden: Recruiter account is not bound to a company." },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => null);
    if (
      !body ||
      typeof body !== "object" ||
      typeof body.studentId !== "string" ||
      !body.studentId.trim()
    ) {
      return NextResponse.json(
        { success: false, error: "Valid studentId is required." },
        { status: 400 }
      );
    }

    const toggled = toggleCompanyShortlist(
      body.studentId.trim(),
      companyId || "comp_stripe",
      { userId: auth.user.id, userName: auth.user.name }
    );

    if (!toggled) {
      return NextResponse.json(
        { success: false, error: "Student candidate not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      studentId: toggled.studentId,
      isShortlisted: toggled.isShortlisted,
      shortlistedCount: toggled.shortlistedCount,
    });
  } catch (err) {
    return handleStoreError(err, "PATCH /api/recruiter/students");
  }
}

export const GET = withWorkspace(handleGET);
export const PATCH = withWorkspace(handlePATCH);
