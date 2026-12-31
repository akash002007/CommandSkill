import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "./supabase/server";
import { isDemoAccount } from "./demo-accounts";
import { inWorkspace } from "./workspace-scope";

// Never take the workspace from a query parameter, posted role, or browser storage.
export function withWorkspace<A extends unknown[], R extends Response>(
  handler: (request: NextRequest, ...args: A) => Promise<R>
) {
  return async (request: NextRequest, ...args: A) => {
    const { user, error, status } = await getAuthenticatedUser(request, undefined, false);
    if (!user) return NextResponse.json({ success: false, error }, { status: status || 401 });
    return inWorkspace(isDemoAccount(user.id), () => handler(request, ...args));
  };
}
