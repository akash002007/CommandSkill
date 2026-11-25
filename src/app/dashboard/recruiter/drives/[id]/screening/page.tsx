import React from "react";
import { DriveScreeningPanel } from "@/components/recruiter/drive-tabs/DriveScreeningPanel";

export default async function DriveScreeningTabPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <DriveScreeningPanel driveId={id} />;
}

