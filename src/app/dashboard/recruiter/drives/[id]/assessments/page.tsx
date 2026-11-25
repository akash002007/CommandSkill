import React from "react";
import { AssessmentsWorkbench } from "@/components/recruiter/AssessmentsWorkbench";

export default async function DriveAssessmentsTabPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <AssessmentsWorkbench fixedDriveId={id} />;
}

