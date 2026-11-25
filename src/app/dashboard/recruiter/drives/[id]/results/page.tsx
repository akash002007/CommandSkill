import React from "react";
import { DriveResultsPanel } from "@/components/recruiter/drive-tabs/DriveResultsPanel";

export default async function DriveResultsTabPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <DriveResultsPanel driveId={id} />;
}

