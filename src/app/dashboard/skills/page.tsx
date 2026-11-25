"use client";

import React from "react";
import SkillIntelligenceWorkspace from "@/components/skills/SkillIntelligenceWorkspace";

export default function StudentSkillsPage() {
  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      <SkillIntelligenceWorkspace showHeader={true} />
    </div>
  );
}
