"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import {
  Briefcase,
  Plus,
  Search,
  Eye,
  PauseCircle,
  PlayCircle,
  Edit,
  AlertTriangle,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { useToast } from "@/context/ToastContext";
import { getClientAuthHeaders } from "@/lib/auth-client";
import { RecruiterInternship, RecruiterInternshipStatus } from "@/types";

interface ApiErrorState {
  status: number;
  message: string;
}

const PAGE_SIZE = 12;

export default function RecruiterInternshipsPage() {
  const { success, error: toastError } = useToast();

  const [internships, setInternships] = useState<RecruiterInternship[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [statusCounts, setStatusCounts] = useState<{
    all: number;
    Active: number;
    Paused: number;
    Closed: number;
  }>({ all: 0, Active: 0, Paused: 0, Closed: 0 });

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const [isLoading, setIsLoading] = useState(true);
  const [errorState, setErrorState] = useState<ApiErrorState | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const [selectedInternship, setSelectedInternship] =
    useState<RecruiterInternship | null>(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // Edit form state
  const [editTitle, setEditTitle] = useState("");
  const [editStipend, setEditStipend] = useState("");
  const [editDeadline, setEditDeadline] = useState("");
  const [editDescription, setEditDescription] = useState("");

  const abortRef = useRef<AbortController | null>(null);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchInternships = useCallback(async () => {
    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    setIsLoading(true);
    setErrorState(null);

    try {
      const params = new URLSearchParams();
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (debouncedSearch.trim()) params.set("search", debouncedSearch.trim());
      params.set("page", String(page));
      params.set("pageSize", String(PAGE_SIZE));

      const res = await fetch(`/api/recruiter/internships?${params.toString()}`, {
        method: "GET",
        cache: "no-store",
        headers: getClientAuthHeaders(),
        signal: controller.signal,
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setErrorState({
          status: res.status,
          message:
            data?.error ||
            `Failed to load internship listings (HTTP ${res.status}).`,
        });
        setInternships([]);
        return;
      }

      setInternships(Array.isArray(data?.internships) ? data.internships : []);
      setTotalCount(typeof data?.totalCount === "number" ? data.totalCount : 0);
      setTotalPages(typeof data?.totalPages === "number" ? data.totalPages : 1);
      if (data?.statusCounts) {
        setStatusCounts(data.statusCounts);
      }
    } catch (err: any) {
      if (err?.name === "AbortError") return;
      setErrorState({
        status: 500,
        message:
          err?.message ||
          "Network error while loading internship listings. Please retry.",
      });
      setInternships([]);
    } finally {
      if (abortRef.current === controller) {
        setIsLoading(false);
      }
    }
  }, [statusFilter, debouncedSearch, page]);

  useEffect(() => {
    fetchInternships();
    return () => {
      if (abortRef.current) abortRef.current.abort();
    };
  }, [fetchInternships]);

  const handleStatusTabChange = (st: string) => {
    setStatusFilter(st);
    setPage(1);
  };

  const handleOpenEdit = (internship: RecruiterInternship) => {
    setSelectedInternship(internship);
    setEditTitle(internship.title || "");
    setEditStipend(internship.stipend || "");
    setEditDeadline(internship.deadline || "");
    setEditDescription(internship.description || "");
    setIsEditModalOpen(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInternship) return;
    setIsSavingEdit(true);

    try {
      const res = await fetch("/api/recruiter/internships", {
        method: "PATCH",
        headers: getClientAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          id: selectedInternship.id,
          title: editTitle.trim(),
          stipend: editStipend.trim(),
          deadline: editDeadline.trim(),
          description: editDescription.trim(),
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.internship) {
        toastError(
          data?.error || `Failed to update internship (HTTP ${res.status}).`
        );
        return;
      }

      setInternships((prev) =>
        prev.map((item) =>
          item.id === data.internship.id ? data.internship : item
        )
      );
      setSelectedInternship(data.internship);
      success("Internship details updated.");
      setIsEditModalOpen(false);
    } catch (err: any) {
      toastError(err?.message || "Network error while saving changes.");
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleToggleStatus = async (
    id: string,
    nextStatus: RecruiterInternshipStatus
  ) => {
    setTogglingId(id);
    try {
      const res = await fetch("/api/recruiter/internships", {
        method: "PATCH",
        headers: getClientAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ id, status: nextStatus }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.internship) {
        toastError(
          data?.error || `Failed to update listing status (HTTP ${res.status}).`
        );
        return;
      }

      success(`Internship listing marked as ${nextStatus}.`);
      fetchInternships();
    } catch (err: any) {
      toastError(err?.message || "Network error while updating status.");
    } finally {
      setTogglingId(null);
    }
  };

  const handleOpenView = (internship: RecruiterInternship) => {
    setSelectedInternship(internship);
    setIsViewModalOpen(true);
  };

  const resetFilters = () => {
    setSearchQuery("");
    setDebouncedSearch("");
    setStatusFilter("all");
    setPage(1);
  };

  return (
    <RoleGuard allowedRole="recruiter">
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 mb-1">
              <Briefcase className="w-3.5 h-3.5" />
              <span>Job Listings Hub</span>
            </div>
            <h1 className="text-2xl font-extrabold text-foreground tracking-tight">
              Manage Internships
            </h1>
            <p className="text-xs text-muted-foreground">
              Track posted listings, application influx, shortlisted candidates, and listing status.
            </p>
          </div>

          <Link href="/dashboard/recruiter/post-internship">
            <Button variant="gradient" size="sm" leftIcon={<Plus className="w-4 h-4" />}>
              Post Internship
            </Button>
          </Link>
        </div>

        {/* Filters & Search */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="w-full sm:w-80">
            <Input
              placeholder="Search by title, department, or skill..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              leftIcon={<Search className="w-4 h-4" />}
            />
          </div>

          <div className="flex items-center gap-1.5 p-1 bg-muted rounded-xl border border-border self-stretch sm:self-auto overflow-x-auto">
            {(["all", "Active", "Paused", "Closed"] as const).map((st) => {
              const count = statusCounts[st] ?? 0;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => handleStatusTabChange(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 ${
                    statusFilter === st
                      ? "bg-card text-foreground shadow-xs border border-border"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <span>{st === "all" ? "All Listings" : st}</span>
                  {count > 0 && (
                    <span className="text-[10px] opacity-70">({count})</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Error State */}
        {errorState && (
          <Card className="p-6 border-rose-500/40 bg-rose-500/5 space-y-3">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0 space-y-1">
                <h3 className="text-sm font-bold text-foreground">
                  Unable to load internships (HTTP {errorState.status})
                </h3>
                <p className="text-xs text-muted-foreground break-words">
                  {errorState.message}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={fetchInternships}
                leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
              >
                Retry
              </Button>
            </div>
          </Card>
        )}

        {/* Loading Skeleton */}
        {isLoading && internships.length === 0 && !errorState && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <Card
                key={i}
                className="p-5 sm:p-6 border-border/80 bg-card space-y-4 animate-pulse"
              >
                <div className="flex justify-between">
                  <div className="h-5 w-16 rounded-full bg-muted" />
                  <div className="h-4 w-24 rounded bg-muted" />
                </div>
                <div className="space-y-2">
                  <div className="h-5 w-3/4 rounded bg-muted" />
                  <div className="h-3.5 w-1/2 rounded bg-muted" />
                </div>
                <div className="h-14 rounded-xl bg-muted/60" />
                <div className="h-9 rounded-lg bg-muted/50" />
              </Card>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !errorState && internships.length === 0 && (
          <Card className="p-10 text-center border-border bg-card space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-500/10 text-blue-500 flex items-center justify-center mx-auto">
              <Briefcase className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-foreground">
              {statusFilter !== "all" || debouncedSearch.trim()
                ? "No internships match your filters"
                : "No internship listings posted yet"}
            </h3>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              {statusFilter !== "all" || debouncedSearch.trim()
                ? "Try clearing your search term or switching the status tab."
                : "Create your first internship role to start receiving verified student applications."}
            </p>
            <div className="pt-2 flex items-center justify-center gap-2">
              {(statusFilter !== "all" || debouncedSearch.trim()) && (
                <Button type="button" variant="outline" size="sm" onClick={resetFilters}>
                  Clear Filters
                </Button>
              )}
              <Link href="/dashboard/recruiter/post-internship">
                <Button variant="gradient" size="sm" leftIcon={<Plus className="w-4 h-4" />}>
                  Post Internship
                </Button>
              </Link>
            </div>
          </Card>
        )}

        {/* Listings Grid */}
        {!errorState && internships.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            {internships.map((internship) => {
              const isPaused = internship.status === "Paused";
              const isClosed = internship.status === "Closed";
              const isActive = internship.status === "Active";
              const skills = Array.isArray(internship.requiredSkills)
                ? internship.requiredSkills
                : [];

              return (
                <Card
                  key={internship.id}
                  hoverEffect
                  className="p-4 sm:p-6 border-border/80 bg-card space-y-4 flex flex-col justify-between min-w-0"
                >
                  <div className="space-y-3 min-w-0">
                    {/* Top line with status badge and cohort */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge
                        variant={
                          isActive ? "emerald" : isPaused ? "purple" : "rose"
                        }
                        size="sm"
                        className="font-bold"
                      >
                        {internship.status}
                      </Badge>
                      <span className="text-xs text-muted-foreground font-medium">
                        Posted: {internship.postedDate || "Recently"}
                      </span>
                    </div>

                    {/* Title & Dept */}
                    <div className="min-w-0">
                      <h3 className="font-bold text-base sm:text-lg text-foreground leading-snug line-clamp-2">
                        {internship.title}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-1">
                        {internship.department || "Engineering"} •{" "}
                        {internship.location || "Remote"} •{" "}
                        <span className="font-semibold text-blue-600 dark:text-blue-400">
                          {internship.stipend || "Competitive"}
                        </span>
                      </p>
                    </div>

                    {/* Skills */}
                    {skills.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {skills.slice(0, 4).map((s) => (
                          <span
                            key={s}
                            className="px-2 py-0.5 rounded bg-muted text-[10px] font-medium text-foreground/80"
                          >
                            {s}
                          </span>
                        ))}
                        {skills.length > 4 && (
                          <span className="px-2 py-0.5 rounded bg-muted text-[10px] text-muted-foreground">
                            +{skills.length - 4} more
                          </span>
                        )}
                      </div>
                    )}

                    {/* Metrics bar */}
                    <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-muted/40 border border-border/50 text-center text-xs">
                      <div>
                        <span className="text-[10px] text-muted-foreground block uppercase font-semibold">
                          Applicants
                        </span>
                        <strong className="text-foreground text-sm font-extrabold">
                          {internship.applicationsCount ?? 0}
                        </strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-muted-foreground block uppercase font-semibold">
                          Shortlisted
                        </span>
                        <strong className="text-blue-600 dark:text-blue-400 text-sm font-extrabold">
                          {internship.shortlistedCount ?? 0}
                        </strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-muted-foreground block uppercase font-semibold">
                          Views
                        </span>
                        <strong className="text-foreground text-sm font-extrabold">
                          {internship.viewsCount ?? 0}
                        </strong>
                      </div>
                    </div>
                  </div>

                  {/* Bottom Action Buttons */}
                  <div className="pt-3 border-t border-border/50 flex flex-wrap items-center justify-between gap-2.5 text-xs min-w-0">
                    <div className="flex items-center gap-2 flex-1 sm:flex-initial">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="text-xs h-9 flex-1 sm:flex-initial"
                        onClick={() => handleOpenView(internship)}
                      >
                        <Eye className="w-3.5 h-3.5 mr-1" />
                        View
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="text-xs h-9 flex-1 sm:flex-initial"
                        onClick={() => handleOpenEdit(internship)}
                      >
                        <Edit className="w-3.5 h-3.5 mr-1" />
                        Edit
                      </Button>
                    </div>

                    <div className="flex items-center gap-2 flex-1 sm:flex-initial justify-end">
                      {/* Pause / Resume Button */}
                      {!isClosed && (
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          disabled={togglingId === internship.id}
                          className="text-xs h-9 flex-1 sm:flex-initial"
                          onClick={() =>
                            handleToggleStatus(
                              internship.id,
                              isActive ? "Paused" : "Active"
                            )
                          }
                        >
                          {isActive ? (
                            <>
                              <PauseCircle className="w-3.5 h-3.5 mr-1 text-amber-500" />
                              Pause
                            </>
                          ) : (
                            <>
                              <PlayCircle className="w-3.5 h-3.5 mr-1 text-emerald-500" />
                              Resume
                            </>
                          )}
                        </Button>
                      )}

                      {/* View Applications */}
                      <Link
                        href="/dashboard/recruiter/applications"
                        className="flex-1 sm:flex-initial"
                      >
                        <Button
                          variant="gradient"
                          size="sm"
                          className="text-xs h-9 w-full sm:w-auto"
                        >
                          Candidates ({internship.applicationsCount ?? 0})
                        </Button>
                      </Link>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {/* Pagination Controls */}
        {!errorState && totalPages > 1 && (
          <div className="flex items-center justify-between pt-2 text-xs text-muted-foreground">
            <span>
              Showing page {page} of {totalPages} ({totalCount} listings)
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page <= 1 || isLoading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="w-3.5 h-3.5 mr-1" />
                Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page >= totalPages || isLoading}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
                <ChevronRight className="w-3.5 h-3.5 ml-1" />
              </Button>
            </div>
          </div>
        )}

        {/* View Details Modal */}
        <Modal
          isOpen={isViewModalOpen}
          onClose={() => setIsViewModalOpen(false)}
          title={selectedInternship?.title || "Internship Details"}
          description={`${selectedInternship?.department || "Engineering"} • ${
            selectedInternship?.location || "Remote"
          }`}
          maxWidth="xl"
        >
          {selectedInternship && (
            <div className="space-y-4 text-xs">
              <div className="p-3.5 rounded-xl bg-muted/40 border border-border/60 space-y-1">
                <span className="font-semibold text-foreground">Role Description:</span>
                <p className="text-muted-foreground leading-relaxed">
                  {selectedInternship.description || "No description provided."}
                </p>
              </div>

              {Array.isArray(selectedInternship.responsibilities) &&
                selectedInternship.responsibilities.length > 0 && (
                  <div>
                    <span className="font-semibold text-foreground block mb-1">
                      Key Responsibilities:
                    </span>
                    <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                      {selectedInternship.responsibilities.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>
                )}

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="p-3 rounded-xl bg-card border border-border">
                  <span className="text-[11px] text-muted-foreground block">
                    Degree Requirement
                  </span>
                  <strong className="text-foreground">
                    {Array.isArray(selectedInternship.degreeRequirements)
                      ? selectedInternship.degreeRequirements.join(", ")
                      : selectedInternship.degreeRequirements || "All Degree Programs"}
                  </strong>
                </div>
                <div className="p-3 rounded-xl bg-card border border-border">
                  <span className="text-[11px] text-muted-foreground block">
                    Compensation
                  </span>
                  <strong className="text-blue-600 dark:text-blue-400">
                    {selectedInternship.stipend || "Competitive"}
                  </strong>
                </div>
                <div className="p-3 rounded-xl bg-card border border-border">
                  <span className="text-[11px] text-muted-foreground block">
                    Duration
                  </span>
                  <strong className="text-foreground">
                    {selectedInternship.duration || "Flexible"}
                  </strong>
                </div>
                <div className="p-3 rounded-xl bg-card border border-border">
                  <span className="text-[11px] text-muted-foreground block">
                    Application Deadline
                  </span>
                  <strong className="text-rose-500">
                    {selectedInternship.deadline || "Rolling"}
                  </strong>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsViewModalOpen(false)}
                >
                  Close
                </Button>
              </div>
            </div>
          )}
        </Modal>

        {/* Edit Modal */}
        <Modal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          title="Edit Internship Details"
          description="Update stipend, deadline, or description for this role."
        >
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <Input
              label="Internship Title"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              required
            />
            <Input
              label="Stipend Rate"
              value={editStipend}
              onChange={(e) => setEditStipend(e.target.value)}
            />
            <Input
              label="Application Deadline"
              value={editDeadline}
              onChange={(e) => setEditDeadline(e.target.value)}
            />
            <div>
              <label className="block text-xs font-semibold text-foreground/80 tracking-wide uppercase mb-1.5">
                Description
              </label>
              <textarea
                rows={3}
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                className="w-full p-3 rounded-xl bg-card border border-border text-xs text-foreground focus:outline-none focus:border-blue-500"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setIsEditModalOpen(false)}
                disabled={isSavingEdit}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="gradient"
                size="sm"
                isLoading={isSavingEdit}
              >
                Save Changes
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </RoleGuard>
  );
}
