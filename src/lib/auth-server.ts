import { NextRequest, NextResponse } from "next/server";
import { verifyAccessToken, CommandSkillTokenPayload } from "@/lib/auth-jwt";
import { ServerStore, getStudentProfile } from "@/lib/server-store";

export interface AuthenticatedUser {
  userId: string;
  email: string;
  role: string;
  name: string;
  companyId?: string;
}

/**
 * Extracts and verifies the authenticated user from a NextRequest.
 * Derives user strictly from:
 * 1. Bearer JWT in Authorization header
 * 2. JWT cookie
 * 3. Verified x-user-id / explicit fallback in non-production when no token was presented
 *
 * Returns null if authentication is missing, invalid, or expired.
 */
export async function getAuthenticatedUser(
  request: NextRequest,
  fallbackUserId?: string
): Promise<AuthenticatedUser | null> {
  try {
    // 1. Check Authorization Bearer Header
    const authHeader = request.headers.get("Authorization") || request.headers.get("authorization");
    const bearerToken =
      authHeader && authHeader.startsWith("Bearer ")
        ? authHeader.substring(7).trim()
        : undefined;

    if (bearerToken) {
      const payload: CommandSkillTokenPayload | null = await verifyAccessToken(bearerToken);
      if (payload && payload.userId) {
        return {
          userId: payload.userId,
          email: payload.email || "",
          role: payload.role || "student",
          name: payload.name || "",
          companyId: payload.company_id as string | undefined,
        };
      }
    }

    // 2. Check JWT Cookies
    const tokenCookie =
      request.cookies.get("commandskill_access_token")?.value ||
      request.cookies.get("commandskill_token")?.value;
    if (tokenCookie) {
      const payload: CommandSkillTokenPayload | null = await verifyAccessToken(tokenCookie);
      if (payload && payload.userId) {
        return {
          userId: payload.userId,
          email: payload.email || "",
          role: payload.role || "student",
          name: payload.name || "",
          companyId: payload.company_id as string | undefined,
        };
      }
    }

    // If an explicit Bearer token or session cookie was provided and failed verification,
    // reject immediately instead of falling back to header/store lookups.
    if (bearerToken || tokenCookie) {
      return null;
    }

    // 3. Explicit header/store fallback for local non-production callers without tokens
    if (process.env.NODE_ENV !== "production") {
      const headerUserId = request.headers.get("x-user-id");
      const resolvedUserId = headerUserId || fallbackUserId;

      if (resolvedUserId && typeof resolvedUserId === "string" && resolvedUserId.trim()) {
        const trimmedId = resolvedUserId.trim();
        const user = ServerStore.getUserById(trimmedId) || getStudentProfile(trimmedId);
        if (user) {
          return {
            userId: user.id,
            email: user.email || "",
            role: user.role || "student",
            name: user.name || "",
            companyId: (user as any).companyId,
          };
        }
      }
    }

    return null;
  } catch (err) {
    console.error("[Auth Server] Error during authentication verification:", err);
    return null;
  }
}

/**
 * Standard JSON 401 Unauthorized response for API routes.
 */
export function unauthorizedResponse(message = "Authentication required"): NextResponse {
  return NextResponse.json(
    {
      success: false,
      error: message,
    },
    { status: 401 }
  );
}
