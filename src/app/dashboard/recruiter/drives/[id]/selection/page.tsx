import React from "react";
import { DriveSelectionPanel } from "@/components/recruiter/drive-tabs/DriveSelectionPanel";

export default async function DriveSelectionTabPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <DriveSelectionPanel driveId={id} />;
}

