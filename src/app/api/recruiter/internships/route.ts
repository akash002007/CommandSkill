import { withWorkspace } from "@/lib/workspace-route";
import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser, AuthenticatedUser } from "@/lib/supabase/server";
import { authorizeResourceAccess } from "@/lib/authorization";
import {
  StoreUnavailableError,
  queryRecruiterInternships,
  getRecruiterInternshipById,
  createRecruiterInternshipRecord,
  updateRecruiterInternshipRecord,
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
        error: "Recruitment database is temporarily unavailable. Please retry.",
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
    const status = searchParams.get("status") || "all";
    const search = searchParams.get("search") || "";

    const rawPage = searchParams.get("page");
    const rawPageSize = searchParams.get("pageSize") || searchParams.get("limit");
    const page = rawPage ? Number.parseInt(rawPage, 10) : 1;
    const pageSize = rawPageSize ? Number.parseInt(rawPageSize, 10) : 20;

    if ((rawPage && !Number.isFinite(page)) || (rawPageSize && !Number.isFinite(pageSize))) {
      return NextResponse.json(
        { success: false, error: "Invalid pagination query parameters." },
        { status: 400 }
      );
    }

    const result = queryRecruiterInternships({
      companyId,
      includeAllCompanies: isAdmin,
      status,
      search,
      page,
      pageSize,
    });

    return NextResponse.json({
      success: true,
      internships: result.internships,
      totalCount: result.totalCount,
      page: result.page,
      pageSize: result.pageSize,
      totalPages: result.totalPages,
      statusCounts: result.statusCounts,
    });
  } catch (err) {
    return handleStoreError(err, "GET /api/recruiter/internships");
  }
}

async function handlePOST(request: NextRequest) {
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
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { success: false, error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const title = typeof body.title === "string" ? body.title.trim() : "";
    if (!title) {
      return NextResponse.json(
        { success: false, error: "Internship title is required." },
        { status: 400 }
      );
    }

    const internship = createRecruiterInternshipRecord(
      {
        title,
        department: typeof body.department === "string" ? body.department : "Engineering",
        location: typeof body.location === "string" ? body.location : "Remote",
        workType: body.workType,
        internshipType: body.internshipType,
        stipend: body.stipend,
        duration: body.duration,
        deadline: body.deadline,
        openingsCount: body.openingsCount,
        description: typeof body.description === "string" ? body.description : "",
        responsibilities: Array.isArray(body.responsibilities) ? body.responsibilities : [],
        requiredSkills: Array.isArray(body.requiredSkills) ? body.requiredSkills : [],
        degreeRequirements: body.degreeRequirements,
        branchRequirements: body.branchRequirements,
        degreeLevels: body.degreeLevels,
        eligibleBranches: body.eligibleBranches,
        minCgpa: body.minCgpa,
        gradYearRequirements: body.gradYearRequirements,
        experienceRequirements: body.experienceRequirements,
        status: "Active",
      },
      {
        userId: auth.user.id,
        userName: auth.user.name,
        companyId: companyId || "comp_stripe",
        companyName: typeof body.companyName === "string" ? body.companyName : undefined,
      }
    );

    return NextResponse.json({ success: true, internship }, { status: 201 });
  } catch (err) {
    return handleStoreError(err, "POST /api/recruiter/internships");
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

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object" || typeof body.id !== "string" || !body.id.trim()) {
      return NextResponse.json(
        { success: false, error: "Valid internship id is required." },
        { status: 400 }
      );
    }

    const existing = getRecruiterInternshipById(body.id.trim());
    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Internship listing not found." },
        { status: 404 }
      );
    }

    const effectiveUser: AuthenticatedUser = {
      ...auth.user,
      company_id: resolveRecruiterCompanyId(auth.user),
    };
    const isAuthorized = authorizeResourceAccess(effectiveUser, {
      companyId: existing.companyId || "comp_stripe",
    });
    if (!isAuthorized) {
      return NextResponse.json(
        {
          success: false,
          error: "Forbidden: You do not have permission to modify another company's internship.",
        },
        { status: 403 }
      );
    }

    if (
      body.status !== undefined &&
      !["Active", "Paused", "Closed"].includes(String(body.status))
    ) {
      return NextResponse.json(
        { success: false, error: "Invalid status value. Expected Active, Paused, or Closed." },
        { status: 400 }
      );
    }

    const updated = updateRecruiterInternshipRecord(
      existing.id,
      {
        title: typeof body.title === "string" ? body.title.trim() || existing.title : undefined,
        department: typeof body.department === "string" ? body.department : undefined,
        location: typeof body.location === "string" ? body.location : undefined,
        stipend: typeof body.stipend === "string" ? body.stipend : undefined,
        deadline: typeof body.deadline === "string" ? body.deadline : undefined,
        description: typeof body.description === "string" ? body.description : undefined,
        status: body.status,
      },
      { userId: auth.user.id, userName: auth.user.name }
    );

    return NextResponse.json({ success: true, internship: updated });
  } catch (err) {
    return handleStoreError(err, "PATCH /api/recruiter/internships");
  }
}

export const GET = withWorkspace(handleGET);
export const POST = withWorkspace(handlePOST);
export const PATCH = withWorkspace(handlePATCH);
