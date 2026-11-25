"use client";

import React, { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { DrivePipelineStageKey } from "./drive-tabs/DrivePipelineLayout";

function RedirectInner({
  stage,
  preserveTabParam = false,
}: {
  stage: DrivePipelineStageKey;
  preserveTabParam?: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const driveId = searchParams.get("driveId");
  const tab = searchParams.get("tab");

  useEffect(() => {
    if (driveId) {
      const qs = preserveTabParam && tab ? `?tab=${encodeURIComponent(tab)}` : "";
      router.replace(`/dashboard/recruiter/drives/${encodeURIComponent(driveId)}/${stage}${qs}`);
    } else {
      router.replace(`/dashboard/recruiter/drives?stage=${encodeURIComponent(stage)}`);
    }
  }, [driveId, tab, preserveTabParam, stage, router]);

  return (
    <div className="p-12 text-center">
      <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
      <p className="text-xs text-muted-foreground">Redirecting to recruitment drive pipeline...</p>
    </div>
  );
}

export function PipelineStageRedirect({
  stage,
  preserveTabParam = false,
}: {
  stage: DrivePipelineStageKey;
  preserveTabParam?: boolean;
}) {
  return (
    <Suspense
      fallback={
        <div className="p-12 text-center text-xs text-muted-foreground">
          Redirecting to recruitment drive pipeline...
        </div>
      }
    >
      <RedirectInner stage={stage} preserveTabParam={preserveTabParam} />
    </Suspense>
  );
}

