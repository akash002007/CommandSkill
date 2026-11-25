"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function RecruiterShortlistedRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/dashboard/recruiter/students?tab=shortlisted");
  }, [router]);

  return (
    <div className="p-12 text-center">
      <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
      <p className="text-xs text-muted-foreground">Redirecting to Talent Bench...</p>
    </div>
  );
}
