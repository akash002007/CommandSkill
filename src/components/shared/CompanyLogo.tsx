"use client";

import React, { useState, useEffect } from "react";
import { Building2 } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CompanyLogoProps {
  src?: string | null;
  company: string;
  className?: string;
  fallbackMode?: "icon" | "initials";
  iconClassName?: string;
}

export function CompanyLogo({
  src,
  company,
  className = "w-full h-full object-contain",
  fallbackMode = "icon",
  iconClassName = "w-5 h-5 text-muted-foreground",
}: CompanyLogoProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (!src || hasError) {
    if (fallbackMode === "initials") {
      const initials = (company || "CO")
        .trim()
        .slice(0, 2)
        .toUpperCase();
      return (
        <span className="font-black text-foreground select-none leading-none">
          {initials}
        </span>
      );
    }
    return <Building2 className={iconClassName} aria-hidden="true" />;
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={company}
      loading="lazy"
      onError={() => setHasError(true)}
      className={cn("max-w-full max-h-full", className)}
    />
  );
}

