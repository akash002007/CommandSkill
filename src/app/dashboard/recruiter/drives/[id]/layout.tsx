import React from "react";
import { DrivePipelineLayout } from "@/components/recruiter/drive-tabs/DrivePipelineLayout";

export default async function DriveDetailLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <DrivePipelineLayout driveId={id}>{children}</DrivePipelineLayout>;
}

