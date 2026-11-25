"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Briefcase,
  Calendar,
  Clock,
  Edit,
  ExternalLink,
  FileText,
  GraduationCap,
  PlusCircle,
  Search,
  Video,
} from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import {
  CandidateModalData,
  CandidateProfileModal,
} from "@/components/dashboard/CandidateProfileModal";
import { useData } from "@/context/DataContext";
import { useToast } from "@/context/ToastContext";
import { notifyRecruiterAppsUpdated } from "@/lib/use-recruiter-counts";
import type {
  CandidateInterviewRecord,
  RecruitmentApplication,
} from "@/types";

export function DriveInterviewsPanel({ driveId }: { driveId: string }) {
  const {
    recruiterStudents,
    toggleShortlistCandidate,
    startRecruiterConversation,
  } = useData();
  const { success, error: toastError } = useToast();

  const [interviews, setInterviews] = useState<CandidateInterviewRecord[]>([]);
  const [applications, setApplications] = useState<RecruitmentApplication[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Schedule Modal
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [selectedApplicationId, setSelectedApplicationId] = useState("");
  const [roundType, setRoundType] = useState<"TECHNICAL" | "HR" | "MANAGERIAL" | "FINAL">("TECHNICAL");
  const [interviewMode, setInterviewMode] = useState<"VIDEO" | "PHONE" | "IN_PERSON">("VIDEO");
  const [interviewDate, setInterviewDate] = useState("2026-09-25");
  const [interviewTime, setInterviewTime] = useState("11:00 AM PST");
  const [duration, setDuration] = useState("45 mins");
  const [interviewerName, setInterviewerName] = useState("David K. (Staff Infrastructure Engineer)");
  const [meetingLink, setMeetingLink] = useState("https://meet.google.com/stripe-interview");
  const [notes, setNotes] = useState("");
  const [isSubmittingSchedule, setIsSubmittingSchedule] = useState(false);

  // Evaluation Modal
  const [isEvalModalOpen, setIsEvalModalOpen] = useState(false);
  const [selectedEvalInterview, setSelectedEvalInterview] =
    useState<CandidateInterviewRecord | null>(null);
  const [techScore, setTechScore] = useState<number>(85);
  const [commScore, setCommScore] = useState<number>(85);
  const [overallScore, setOverallScore] = useState<number>(85);
  const [evalFeedback, setEvalFeedback] = useState<string>("");
  const [evalRecommendation, setEvalRecommendation] = useState<
    "RECOMMEND" | "HOLD" | "NOT_RECOMMEND"
  >("RECOMMEND");
  const [isSavingEval, setIsSavingEval] = useState(false);

  // Candidate Profile Modal
  const [selectedCandidate, setSelectedCandidate] = useState<CandidateModalData | null>(null);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [intRes, appRes] = await Promise.all([
        fetch(`/api/recruiter/interviews?driveId=${driveId}`),
        fetch(`/api/recruiter/applications?driveId=${driveId}`),
      ]);
      if (intRes.ok) {
        const iData = await intRes.json();
        setInterviews(iData.interviews || []);
      }
      if (appRes.ok) {
        const aData = await appRes.json();
        const apps: RecruitmentApplication[] = aData.applications || [];
        setApplications(apps);
        if (apps.length > 0) {
          setSelectedApplicationId((prev) => prev || apps[0].id);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [driveId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredInterviews = interviews.filter((item) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      item.candidateName.toLowerCase().includes(q) ||
      item.candidateUniversity.toLowerCase().includes(q) ||
      (item.driveTitle || "").toLowerCase().includes(q) ||
      (item.interviewerName || "").toLowerCase().includes(q);

    const matchesStatus =
      statusFilter === "all" || item.status.toUpperCase() === statusFilter.toUpperCase();
    const itemRoundOrType = (item.roundType || item.type || "").toUpperCase();
    const matchesType =
      typeFilter === "all" || itemRoundOrType === typeFilter.toUpperCase();

    return matchesSearch && matchesStatus && matchesType;
  });

  const scheduledCount = interviews.filter(
    (i) => i.status === "SCHEDULED" || i.status === "RESCHEDULED"
  ).length;
  const completedCount = interviews.filter((i) => i.status === "COMPLETED").length;
  const cancelledCount = interviews.filter((i) => i.status === "CANCELLED").length;

  const handleCreateInterview = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetApp = applications.find((a) => a.id === selectedApplicationId);
    if (!targetApp) {
      toastError("Please select a candidate application for this drive.");
      return;
    }

    setIsSubmittingSchedule(true);
    try {
      const res = await fetch("/api/recruiter/interviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          driveId,
          applicationId: targetApp.id,
          studentId: targetApp.studentId,
          candidateName: targetApp.studentName,
          candidateAvatar: targetApp.studentAvatar,
          candidateUniversity: targetApp.university,
          driveTitle: targetApp.driveTitle,
          stageId: targetApp.currentStageId,
          type: interviewMode,
          roundType,
          date: interviewDate,
          time: interviewTime,
          duration,
          meetingLink,
          interviewerName,
          notes,
        }),
      });
      if (res.ok) {
        success(`Interview scheduled for ${targetApp.studentName}`);
        setIsScheduleModalOpen(false);
        setNotes("");
        fetchData();
        notifyRecruiterAppsUpdated();
      } else {
        const err = await res.json();
        toastError(err.error || "Failed to schedule interview.");
      }
    } catch {
      toastError("Failed to schedule interview.");
    } finally {
      setIsSubmittingSchedule(false);
    }
  };

  const handleOpenEvaluation = (interview: CandidateInterviewRecord) => {
    setSelectedEvalInterview(interview);
    setTechScore(interview.evaluation?.technicalScore ?? 85);
    setCommScore(interview.evaluation?.communicationScore ?? 85);
    setOverallScore(interview.evaluation?.overallScore ?? 85);
    setEvalFeedback(interview.evaluation?.feedback ?? "");
    setEvalRecommendation(interview.evaluation?.recommendation ?? "RECOMMEND");
    setIsEvalModalOpen(true);
  };

  const handleSaveEvaluation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEvalInterview) return;
    setIsSavingEval(true);
    try {
      const res = await fetch(`/api/recruiter/interviews/${selectedEvalInterview.id}/evaluate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          technicalScore: techScore,
          communicationScore: commScore,
          overallScore,
          feedback: evalFeedback,
          recommendation: evalRecommendation,
        }),
      });
      if (res.ok) {
        success(`Evaluation saved for ${selectedEvalInterview.candidateName}`);
        setIsEvalModalOpen(false);
        fetchData();
      } else {
        const err = await res.json();
        toastError(err.error || "Failed to submit evaluation.");
      }
    } catch {
      toastError("Failed to submit evaluation.");
    } finally {
      setIsSavingEval(false);
    }
  };

  const handleOpenCandidateProfile = (interview: CandidateInterviewRecord) => {
    const studentMatch = recruiterStudents.find(
      (s) =>
        s.id === interview.studentId ||
        s.name.toLowerCase() === interview.candidateName.toLowerCase()
    );
    const appMatch = applications.find(
      (a) =>
        a.id === interview.applicationId ||
        a.studentName.toLowerCase() === interview.candidateName.toLowerCase()
    );

    setSelectedCandidate({
      id: interview.studentId,
      name: interview.candidateName,
      avatar: interview.candidateAvatar,
      university: interview.candidateUniversity,
      degree: studentMatch?.degree || appMatch?.degree || "Student",
      branch: studentMatch?.branch || appMatch?.branch || "Engineering",
      graduationYear: studentMatch?.graduationYear || appMatch?.graduationYear || 2026,
      cgpa: studentMatch?.cgpa || appMatch?.cgpa || "3.8",
      location: studentMatch?.location || "Remote",
      skills: studentMatch?.skills || appMatch?.skills || ["Engineering"],
      bio: studentMatch?.bio || "",
      matchScore: 90,
      resumeUrl: studentMatch?.resumeUrl || appMatch?.resumeUrl,
      portfolioUrl: studentMatch?.portfolioUrl || appMatch?.portfolioUrl,
      githubUrl: studentMatch?.githubUrl || appMatch?.githubUrl,
      linkedinUrl: studentMatch?.linkedinUrl || appMatch?.linkedinUrl,
      projects: studentMatch?.projects,
      certifications: studentMatch?.certifications,
      isShortlisted: studentMatch?.isShortlisted,
      careerDNA: (studentMatch as any)?.careerDNA,
    });
    setIsProfileModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-foreground tracking-tight">
            Candidate Interviews
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Coordinate technical rounds, managerial syncs, and candidate evaluations for this drive.
          </p>
        </div>

        <Button
          type="button"
          variant="gradient"
          size="sm"
          onClick={() => setIsScheduleModalOpen(true)}
          className="shadow-md shadow-blue-600/20 cursor-pointer"
          disabled={applications.length === 0}
        >
          <PlusCircle className="w-4 h-4 mr-2" />
          Schedule Interview
        </Button>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className="p-4 border-border bg-card">
          <div className="text-xs font-medium text-muted-foreground">Total Interviews</div>
          <div className="text-2xl font-extrabold text-foreground mt-1">{interviews.length}</div>
        </Card>
        <Card className="p-4 border-border bg-card">
          <div className="text-xs font-medium text-blue-600 dark:text-blue-400">Upcoming Rounds</div>
          <div className="text-2xl font-extrabold text-blue-600 dark:text-blue-400 mt-1">
            {scheduledCount}
          </div>
        </Card>
        <Card className="p-4 border-border bg-card">
          <div className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
            Completed
          </div>
          <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
            {completedCount}
          </div>
        </Card>
        <Card className="p-4 border-border bg-card">
          <div className="text-xs font-medium text-muted-foreground">Cancelled</div>
          <div className="text-2xl font-extrabold text-muted-foreground mt-1">
            {cancelledCount}
          </div>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search candidate, university, or interviewer..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-10 pl-9 pr-4 rounded-xl bg-card border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 px-3 rounded-xl bg-card border border-border text-xs text-foreground focus:outline-none focus:border-blue-500"
          >
            <option value="all">All Statuses</option>
            <option value="SCHEDULED">Scheduled</option>
            <option value="RESCHEDULED">Rescheduled</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="h-10 px-3 rounded-xl bg-card border border-border text-xs text-foreground focus:outline-none focus:border-blue-500"
          >
            <option value="all">All Rounds</option>
            <option value="TECHNICAL">Technical</option>
            <option value="HR">HR</option>
            <option value="MANAGERIAL">Managerial</option>
            <option value="FINAL">Final Round</option>
            <option value="VIDEO">Video</option>
          </select>
        </div>
      </div>

      {/* Interviews List */}
      <div className="space-y-3">
        {isLoading ? (
          <div className="p-12 text-center text-xs text-muted-foreground">
            Loading drive interviews...
          </div>
        ) : filteredInterviews.length === 0 ? (
          <div className="p-12 text-center border border-dashed border-border rounded-2xl bg-card/40 space-y-3">
            <Calendar className="w-10 h-10 text-muted-foreground mx-auto" />
            <div className="text-sm font-semibold text-foreground">No interviews found</div>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              No scheduled candidate sessions match your filters for this drive.
            </p>
          </div>
        ) : (
          filteredInterviews.map((interview) => {
            const isUpcoming =
              interview.status === "SCHEDULED" || interview.status === "RESCHEDULED";
            const isDone = interview.status === "COMPLETED";
            const isCancelled = interview.status === "CANCELLED";

            return (
              <div
                key={interview.id}
                className="p-4 sm:p-5 rounded-2xl border border-border bg-card hover:border-blue-500/30 transition-all space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <Avatar
                      src={interview.candidateAvatar}
                      name={interview.candidateName}
                      size="md"
                    />
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-foreground">
                          {interview.candidateName}
                        </span>
                        <Badge
                          variant={
                            interview.roundType === "TECHNICAL"
                              ? "purple"
                              : interview.roundType === "FINAL"
                              ? "emerald"
                              : "blue"
                          }
                          size="sm"
                        >
                          {interview.roundName || `${interview.roundType || interview.type} Round`}
                        </Badge>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            isDone
                              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                              : isCancelled
                              ? "bg-primary/10 text-rose-600"
                              : "bg-blue-500/10 text-blue-600 dark:text-blue-400"
                          }`}
                        >
                          {interview.status}
                        </span>
                      </div>
                      <div className="text-xs text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="flex items-center gap-1">
                          <GraduationCap className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                          {interview.candidateUniversity}
                        </span>
                        <span>&bull;</span>
                        <span className="flex items-center gap-1 min-w-0">
                          <Briefcase className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                          <span className="truncate">{interview.driveTitle}</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                    <div className="flex items-center gap-1.5 bg-muted/60 px-3 py-1.5 rounded-xl border border-border/60">
                      <Calendar className="w-3.5 h-3.5 text-blue-500" />
                      <span className="font-semibold text-foreground">{interview.date}</span>
                    </div>
                    <div className="flex items-center gap-1.5 bg-muted/60 px-3 py-1.5 rounded-xl border border-border/60">
                      <Clock className="w-3.5 h-3.5 text-blue-500" />
                      <span>
                        {interview.time} ({interview.duration})
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-border/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="space-y-1">
                    <div className="text-muted-foreground">
                      <span className="font-medium text-foreground">Interviewer: </span>
                      {interview.interviewerName}
                    </div>
                    {interview.notes && (
                      <div className="text-muted-foreground text-[11px] italic">
                        &ldquo;{interview.notes}&rdquo;
                      </div>
                    )}
                    {interview.evaluation && (
                      <div className="text-emerald-600 dark:text-emerald-400 text-[11px] font-medium">
                        Score: {interview.evaluation.overallScore}/100 ({interview.evaluation.recommendation}) &mdash; &ldquo;
                        {interview.evaluation.feedback}&rdquo;
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenCandidateProfile(interview)}
                      className="text-xs h-8 cursor-pointer text-blue-600 dark:text-blue-400 hover:bg-blue-500/10"
                    >
                      Profile &amp; Career DNA
                    </Button>

                    {isUpcoming && interview.meetingLink && (
                      <a
                        href={interview.meetingLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs transition-colors shadow-xs"
                      >
                        <Video className="w-3.5 h-3.5" />
                        <span>Join Meeting</span>
                        <ExternalLink className="w-3 h-3 ml-0.5 opacity-70" />
                      </a>
                    )}

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenEvaluation(interview)}
                      className="text-xs h-8 cursor-pointer"
                    >
                      {interview.evaluation ? (
                        <>
                          <FileText className="w-3.5 h-3.5 mr-1" />
                          Edit Evaluation
                        </>
                      ) : (
                        <>
                          <Edit className="w-3.5 h-3.5 mr-1" />
                          Evaluate
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Schedule Interview Modal */}
      <Modal
        isOpen={isScheduleModalOpen}
        onClose={() => setIsScheduleModalOpen(false)}
        title="Schedule Candidate Interview"
        description="Set up an evaluation round with a candidate in this drive."
      >
        <form onSubmit={handleCreateInterview} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-foreground mb-1.5">
              Select Candidate *
            </label>
            <select
              value={selectedApplicationId}
              onChange={(e) => setSelectedApplicationId(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-card border border-border text-xs text-foreground focus:outline-none focus:border-blue-500"
              required
            >
              {applications.map((app) => (
                <option key={app.id} value={app.id}>
                  {app.studentName} &bull; {app.university} ({app.status.replace(/_/g, " ")})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-foreground mb-1.5">Round *</label>
              <select
                value={roundType}
                onChange={(e) => setRoundType(e.target.value as any)}
                className="w-full h-10 px-3 rounded-xl bg-card border border-border text-xs text-foreground"
              >
                <option value="TECHNICAL">Technical Round</option>
                <option value="HR">HR Round</option>
                <option value="MANAGERIAL">Managerial</option>
                <option value="FINAL">Final Round</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-foreground mb-1.5">Mode *</label>
              <select
                value={interviewMode}
                onChange={(e) => setInterviewMode(e.target.value as any)}
                className="w-full h-10 px-3 rounded-xl bg-card border border-border text-xs text-foreground"
              >
                <option value="VIDEO">Video</option>
                <option value="PHONE">Phone</option>
                <option value="IN_PERSON">In Person</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-foreground mb-1.5">Duration *</label>
              <select
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-card border border-border text-xs text-foreground"
              >
                <option value="30 mins">30 mins</option>
                <option value="45 mins">45 mins</option>
                <option value="60 mins">60 mins</option>
                <option value="90 mins">90 mins</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Date *"
              type="date"
              value={interviewDate}
              onChange={(e) => setInterviewDate(e.target.value)}
              required
            />
            <Input
              label="Time *"
              placeholder="11:00 AM PST"
              value={interviewTime}
              onChange={(e) => setInterviewTime(e.target.value)}
              required
            />
          </div>

          <Input
            label="Interviewer Name & Role *"
            value={interviewerName}
            onChange={(e) => setInterviewerName(e.target.value)}
            required
          />

          <Input
            label="Meeting Link *"
            value={meetingLink}
            onChange={(e) => setMeetingLink(e.target.value)}
            required
          />

          <div>
            <label className="block text-xs font-medium text-foreground mb-1.5">
              Focus Areas / Prep Notes
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="e.g. Focus on systems architecture and live code walkthrough."
              className="w-full p-3 rounded-xl bg-card border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setIsScheduleModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="gradient" isLoading={isSubmittingSchedule}>
              Confirm &amp; Schedule
            </Button>
          </div>
        </form>
      </Modal>

      {/* Evaluation Modal */}
      <Modal
        isOpen={isEvalModalOpen}
        onClose={() => setIsEvalModalOpen(false)}
        title={`Interview Evaluation: ${selectedEvalInterview?.candidateName}`}
        maxWidth="lg"
      >
        <form onSubmit={handleSaveEvaluation} className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-foreground">Technical (0-100)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={techScore}
                onChange={(e) => setTechScore(parseInt(e.target.value, 10) || 0)}
                className="w-full h-9 px-3 text-xs rounded-xl bg-card border border-border"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-foreground">Communication (0-100)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={commScore}
                onChange={(e) => setCommScore(parseInt(e.target.value, 10) || 0)}
                className="w-full h-9 px-3 text-xs rounded-xl bg-card border border-border"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-foreground">Overall (0-100)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={overallScore}
                onChange={(e) => setOverallScore(parseInt(e.target.value, 10) || 0)}
                className="w-full h-9 px-3 text-xs rounded-xl bg-card border border-border"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground">Hiring Recommendation</label>
            <select
              value={evalRecommendation}
              onChange={(e) => setEvalRecommendation(e.target.value as any)}
              className="w-full h-9 px-3 text-xs rounded-xl bg-card border border-border"
            >
              <option value="RECOMMEND">RECOMMEND (Hire)</option>
              <option value="HOLD">HOLD (Waitlist review)</option>
              <option value="NOT_RECOMMEND">NOT RECOMMEND (Reject)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground">Evaluation Feedback *</label>
            <textarea
              rows={3}
              value={evalFeedback}
              onChange={(e) => setEvalFeedback(e.target.value)}
              required
              placeholder="Detailed notes on problem solving, system thinking, and communication..."
              className="w-full p-2.5 text-xs rounded-xl bg-card border border-border"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button type="button" variant="outline" size="sm" onClick={() => setIsEvalModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="gradient" size="sm" isLoading={isSavingEval}>
              Submit Evaluation
            </Button>
          </div>
        </form>
      </Modal>

      <CandidateProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        candidate={selectedCandidate}
        onShortlistToggle={() => {
          if (selectedCandidate) toggleShortlistCandidate(selectedCandidate.id);
        }}
        isShortlisted={
          selectedCandidate
            ? recruiterStudents.find((s) => s.id === selectedCandidate.id)?.isShortlisted
            : false
        }
        onMessage={() => {
          if (!selectedCandidate) return;
          startRecruiterConversation({
            id: selectedCandidate.id,
            name: selectedCandidate.name,
            avatar: selectedCandidate.avatar,
            role: selectedCandidate.degree,
            college: selectedCandidate.university,
          });
          setIsProfileModalOpen(false);
        }}
      />
    </div>
  );
}

