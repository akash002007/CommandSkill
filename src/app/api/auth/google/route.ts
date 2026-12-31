import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { OAuth2Client } from "google-auth-library";
import { ServerStore, persistStoreToDisk } from "@/lib/server-store";
import { signAccessToken, signRefreshToken } from "@/lib/auth-jwt";
import { UserRole } from "@/types";

// Strict Zod schema validation
const GoogleAuthSchema = z.object({
  credential: z.string().min(10, "Invalid Google credential token format"),
  role: z
    .string()
    .optional()
    .default("student")
    .transform((val) => {
      const v = (val || "student").toLowerCase();
      if (["college_admin", "college"].includes(v)) return "COLLEGE_ADMIN";
      if (["recruiter", "company_admin"].includes(v)) return "recruiter";
      if (["admin", "platform_admin", "super_admin"].includes(v)) return "admin";
      return "student";
    }),
  university: z.string().optional(),
  company: z.string().optional(),
});

function getGoogleClientId(): string | undefined {
  return (
    process.env.GOOGLE_CLIENT_ID ||
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // 1. Validate request payload structure
    const parseResult = GoogleAuthSchema.safeParse(body);
    if (!parseResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid request payload",
          details: parseResult.error.issues.map((e) => e.message),
        },
        { status: 400 }
      );
    }

    const { credential, role, university, company } = parseResult.data;
    const clientId = getGoogleClientId();

    let googlePayload: {
      sub: string;
      email: string;
      email_verified?: boolean;
      name?: string;
      picture?: string;
    };

    // 2. Server-side verify Google ID Token
    // We use google-auth-library with the configured client ID
    if (clientId && clientId !== "YOUR_CLIENT_ID_HERE" && !credential.startsWith("mock_")) {
      try {
        const client = new OAuth2Client(clientId);
        const ticket = await client.verifyIdToken({
          idToken: credential,
          audience: clientId,
        });

        const payload = ticket.getPayload();
        if (!payload) {
          return NextResponse.json(
            {
              success: false,
              error: "Google authentication failed: Token payload is empty",
            },
            { status: 401 }
          );
        }

        if (!payload.email) {
          return NextResponse.json(
            {
              success: false,
              error: "Google authentication failed: No email associated with Google account",
            },
            { status: 400 }
          );
        }

        if (payload.email_verified === false) {
          return NextResponse.json(
            {
              success: false,
              error: "Unverified Google email. Please verify your Google email before continuing.",
            },
            { status: 403 }
          );
        }

        googlePayload = {
          sub: payload.sub,
          email: payload.email,
          email_verified: payload.email_verified,
          name: payload.name || payload.email.split("@")[0],
          picture: payload.picture,
        };
      } catch (verifyError: unknown) {
        const errorMessage =
          verifyError instanceof Error ? verifyError.message : "Token verification failed";
        return NextResponse.json(
          {
            success: false,
            error: "Google verification failed. The provided token is invalid or expired.",
            code: "INVALID_GOOGLE_TOKEN",
          },
          { status: 401 }
        );
      }
    } else {
      return NextResponse.json({ success: false, error: "Google sign-in requires a configured client and verified Google credential." }, { status: 400 });
    }

    // 3. Find or create user via ServerStore
    const authResult = ServerStore.handleGoogleAuth({
      googleId: googlePayload.sub,
      email: googlePayload.email,
      name: googlePayload.name || googlePayload.email.split("@")[0],
      avatar: googlePayload.picture,
      role: role as UserRole,
      university,
      company,
    });

    if ("error" in authResult) {
      return NextResponse.json(
        {
          success: false,
          error: authResult.error,
        },
        { status: authResult.status || 400 }
      );
    }

    const { user, isNewUser, redirectUrl } = authResult;

    persistStoreToDisk();
    // 4. Issue CommandSkill JWT Access and Refresh Tokens
    const accessToken = await signAccessToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      company_id: "companyId" in user ? user.companyId : undefined,
      college_id: "collegeId" in user ? user.collegeId : undefined,
      name: user.name,
      googleId: user.googleId,
      authProvider: "google",
    });

    const refreshToken = await signRefreshToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      company_id: "companyId" in user ? user.companyId : undefined,
      college_id: "collegeId" in user ? user.collegeId : undefined,
      name: user.name,
      googleId: user.googleId,
      authProvider: "google",
    });

    // 5. Return sanitized response
    return NextResponse.json(
      {
        success: true,
        user,
        token: accessToken,
        refreshToken,
        isNewUser,
        redirectUrl,
        message: isNewUser
          ? `Welcome to CommandSkill, ${user.name}!`
          : `Welcome back, ${user.name}!`,
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    return NextResponse.json(
      {
        success: false,
        error: "An unexpected error occurred during Google authentication. Please try again.",
      },
      { status: 500 }
    );
  }
}
