"use client";

import React, { useState, useEffect } from "react";
import { Search } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { CompanyLogo } from "@/components/shared/CompanyLogo";

export function CompaniesAnalyticsPanel() {
  const [recruiters, setRecruiters] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    let active = true;
    async function loadRecruiters() {
      try {
        const res = await fetch("/api/college/recruiters");
        if (res.ok) {
          const json = await res.json();
          if (active) setRecruiters(json.recruiters || []);
        }
      } catch (err) {
        console.error("Failed to load recruiters:", err);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadRecruiters();
    return () => {
      active = false;
    };
  }, []);

  const filtered = recruiters.filter((r) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return r.name.toLowerCase().includes(q) || (r.industry && r.industry.toLowerCase().includes(q));
  });

  return (
    <div className="space-y-6">
      <Card className="p-4 rounded-2xl bg-card border border-border">
        <Input
          placeholder="Search by company name or industry..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          leftIcon={<Search className="w-4 h-4" />}
        />
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {loading ? (
          <div className="col-span-full py-16 text-center text-xs text-muted-foreground">
            Loading corporate partners...
          </div>
        ) : filtered.length === 0 ? (
          <Card className="col-span-full p-12 text-center text-xs text-muted-foreground rounded-2xl">
            No corporate recruiters found.
          </Card>
        ) : (
          filtered.map((r) => (
            <Card
              key={r.id}
              className="p-5 sm:p-6 rounded-2xl bg-card border border-border hover:border-purple-500/40 transition-all flex flex-col justify-between space-y-4 min-w-0"
            >
              <div className="space-y-3 min-w-0">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-12 h-12 rounded-xl bg-muted border border-border flex items-center justify-center font-black text-foreground overflow-hidden shrink-0">
                    <CompanyLogo
                      src={r.logo}
                      company={r.name}
                      className="w-full h-full object-cover"
                      fallbackMode="initials"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-base font-bold text-foreground truncate">{r.name}</h3>
                    <p className="text-xs text-muted-foreground truncate">
                      {r.industry || "Technology & Software"}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border/60">
                  <div className="p-2.5 rounded-xl bg-muted/40 text-center">
                    <span className="text-[10px] text-muted-foreground block uppercase font-bold">
                      Campus Drives
                    </span>
                    <span className="text-sm font-bold text-foreground">{r.drivesCount || 1}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-muted/40 text-center">
                    <span className="text-[10px] text-muted-foreground block uppercase font-bold">
                      Candidates Hired
                    </span>
                    <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                      {r.hiredCount || 2}
                    </span>
                  </div>
                </div>

                <div className="text-xs text-muted-foreground">
                  Typical CTC: <strong className="text-foreground">{r.averagePackage || "$145,000 / yr"}</strong>
                </div>
              </div>

              <div className="pt-2 border-t border-border/60 flex justify-end">
                <Button variant="ghost" size="sm" className="text-xs text-blue-600 dark:text-blue-400 h-8">
                  View Drive History &rarr;
                </Button>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}

