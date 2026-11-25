import React from "react";
import { DriveInterviewsPanel } from "@/components/recruiter/drive-tabs/DriveInterviewsPanel";

export default async function DriveInterviewsTabPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <DriveInterviewsPanel driveId={id} />;
}

