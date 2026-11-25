import React from "react";
import { PipelineStageRedirect } from "@/components/recruiter/PipelineStageRedirect";

export default function RecruiterAssessmentsRedirectPage() {
  return <PipelineStageRedirect stage="assessments" preserveTabParam={true} />;
}
