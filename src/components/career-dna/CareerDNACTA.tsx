"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export function CareerDNACTA() {
  const { isAuthenticated, role } = useAuth();
  const student = role?.toUpperCase() === "STUDENT";
  if (isAuthenticated && !student) return null;

  return (
    <Link
      href={isAuthenticated ? "/dashboard/career-dna" : "/signup"}
      className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-500 lg:w-auto"
    >
      {isAuthenticated ? "View my Career DNA" : "Build my Career DNA"}
      <ArrowRight aria-hidden="true" className="h-4 w-4" />
    </Link>
  );
}
