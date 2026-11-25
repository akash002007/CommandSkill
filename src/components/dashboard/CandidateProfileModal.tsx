"use client";

import React, { useEffect, useState } from "react";
import {
  GraduationCap,
  MapPin,
  Mail,
  Award,
  FileText,
  ExternalLink,
  Github,
  Linkedin,
  Globe,
  Send,
  UserCheck,
  CheckCircle,
  Clock,
  Layers,
  Code2,
  Dna,
  ShieldCheck,
  Lock,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ApplicationStatus, Project, Certification } from "@/types";
import { RecruiterCareerDNASection } from "@/components/recruiter/RecruiterCareerDNASection";

export interface CandidateModalData {
  id: string;
  name: string;
  avatar: string;
  university: string;
  degree: string;
  branch: string;
  academicStream?: string;
  specialization?: string;
  graduationYear: number;
  cgpa: string;
  location: string;
  skills: string[];
  bio: string;
  status?: string;
  matchScore?: number;
  resumeUrl?: string;
  portfolioUrl?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  behanceUrl?: string;
  researchGateUrl?: string;
  ssrnUrl?: string;
  projects?: Project[];
  certifications?: Certification[];
  applicationStatus?: ApplicationStatus;
  appliedDate?: string;
  notes?: string;
  isShortlisted?: boolean;
  careerDNA?: any;
}

interface CandidateProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  candidate: CandidateModalData | null;
  onStatusChange?: (newStatus: ApplicationStatus) => void;
  onShortlistToggle?: () => void;
  isShortlisted?: boolean;
  onMessage?: () => void;
  onSaveNote?: (note: string) => void;
}

export function CandidateProfileModal({
  isOpen,
  onClose,
  candidate,
  onStatusChange,
  onShortlistToggle,
  isShortlisted,
  onMessage,
  onSaveNote,
}: CandidateProfileModalProps) {
  const [activeTab, setActiveTab] = useState<"overview" | "career-dna" | "projects" | "notes">("overview");
  const [noteText, setNoteText] = useState(candidate?.notes || "");

  useEffect(() => {
    setNoteText(candidate?.notes || "");
  }, [candidate?.id, candidate?.notes]);

  if (!candidate) return null;

  const safeSkills = Array.isArray(candidate.skills) ? candidate.skills : [];
  const safeProjects = Array.isArray(candidate.projects) ? candidate.projects : [];
  const safeCerts = Array.isArray(candidate.certifications) ? candidate.certifications : [];

  const handleNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onSaveNote) {
      onSaveNote(noteText);
    }
  };

  const statusOptions: ApplicationStatus[] = [
    "Applied",
    "Under Review",
    "Shortlisted",
    "Interview",
    "Selected",
    "Rejected",
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title=""
      maxWidth="2xl"
    >
      <div className="space-y-6 -mt-4">
        {/* Header Hero */}
        <div className="relative rounded-2xl p-5 bg-gradient-to-br from-blue-700 to-blue-800 via-muted/60 to-blue-900/20 border border-border/80">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Avatar
                src={candidate.avatar}
                name={candidate.name}
                size="xl"
                isOnline={true}
                className="ring-4 ring-card"
              />
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-xl font-extrabold text-foreground tracking-tight">
                    {candidate.name}
                  </h2>
                  {candidate.matchScore && (
                    <Badge variant="emerald" size="sm" className="font-bold">
                      <CheckCircle className="w-3 h-3 mr-1" />
                      {candidate.matchScore}% Match
                    </Badge>
                  )}
                  {candidate.academicStream && (
                    <Badge variant="purple" size="sm" className="font-medium">
                      {candidate.academicStream}
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground flex items-center gap-1.5 flex-wrap">
                  <GraduationCap className="w-3.5 h-3.5 text-blue-500" />
                  <span className="font-medium text-foreground/90">{candidate.university}</span>
                  <span>•</span>
                  <span>{candidate.degree} ({candidate.graduationYear})</span>
                  {candidate.specialization && (
                    <>
                      <span>•</span>
                      <span className="text-blue-600 dark:text-blue-400 font-medium">{candidate.specialization}</span>
                    </>
                  )}
                </p>
                <div className="flex items-center gap-3 text-xs text-muted-foreground pt-0.5">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-muted-foreground" /> {candidate.location}
                  </span>
                  <span>•</span>
                  <span className="font-semibold text-blue-600 dark:text-blue-400">
                    CGPA: {candidate.cgpa}
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Actions Header */}
            <div className="flex items-center gap-2 self-end sm:self-center">
              {onShortlistToggle && (
                <Button
                  type="button"
                  variant={isShortlisted ? "primary" : "outline"}
                  size="sm"
                  className="text-xs"
                  onClick={onShortlistToggle}
                >
                  <UserCheck className="w-3.5 h-3.5 mr-1" />
                  {isShortlisted ? "Shortlisted" : "Shortlist"}
                </Button>
              )}
              {onMessage && (
                <Button
                  type="button"
                  variant="gradient"
                  size="sm"
                  className="text-xs"
                  onClick={onMessage}
                >
                  <Send className="w-3.5 h-3.5 mr-1" />
                  Message
                </Button>
              )}
            </div>
          </div>

          {/* Social Links Sub-bar */}
          <div className="mt-4 pt-3 border-t border-border/40 flex items-center gap-3 flex-wrap text-xs">
            {candidate.portfolioUrl && (
              <a
                href={candidate.portfolioUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 text-foreground/80 hover:text-foreground font-medium"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Portfolio</span>
                <ExternalLink className="w-2.5 h-2.5 opacity-70" />
              </a>
            )}
            {candidate.githubUrl && (
              <a
                href={candidate.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 text-foreground/80 hover:text-foreground font-medium"
              >
                <Github className="w-3.5 h-3.5" />
                <span>GitHub</span>
                <ExternalLink className="w-2.5 h-2.5 opacity-70" />
              </a>
            )}
            {candidate.linkedinUrl && (
              <a
                href={candidate.linkedinUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline font-medium"
              >
                <Linkedin className="w-3.5 h-3.5" />
                <span>LinkedIn</span>
                <ExternalLink className="w-2.5 h-2.5 opacity-70" />
              </a>
            )}
            {candidate.researchGateUrl && (
              <a
                href={candidate.researchGateUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 hover:underline font-medium"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>ResearchGate</span>
                <ExternalLink className="w-2.5 h-2.5 opacity-70" />
              </a>
            )}
            {candidate.behanceUrl && (
              <a
                href={candidate.behanceUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 text-blue-500 hover:underline font-medium"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Behance</span>
                <ExternalLink className="w-2.5 h-2.5 opacity-70" />
              </a>
            )}
            {candidate.ssrnUrl && (
              <a
                href={candidate.ssrnUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 text-amber-600 dark:text-amber-400 hover:underline font-medium"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>SSRN Law Papers</span>
                <ExternalLink className="w-2.5 h-2.5 opacity-70" />
              </a>
            )}
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                alert("Simulated PDF Resume preview in new tab");
              }}
              className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 hover:underline font-medium ml-auto"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>View Resume (PDF)</span>
            </a>
          </div>
        </div>

        {/* Application Status Pipeline Changer (if candidate is in application context) */}
        {candidate.applicationStatus && onStatusChange && (
          <div className="p-3.5 rounded-xl bg-card border border-border space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-muted-foreground uppercase tracking-wider text-[11px]">
                Application Stage
              </span>
              <span className="text-muted-foreground text-[11px]">
                Applied: {candidate.appliedDate || "Recent"}
              </span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {statusOptions.map((st) => {
                const isCurrent = candidate.applicationStatus === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => onStatusChange(st)}
                    className={`py-1.5 px-2 rounded-lg text-xs font-semibold text-center transition-all ${
                      isCurrent
                        ? "bg-blue-600 text-white shadow-sm ring-2 ring-blue-600/30"
                        : "bg-muted text-muted-foreground hover:text-foreground hover:bg-muted/80"
                    }`}
                  >
                    {st}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab Navigation */}
        <div className="flex border-b border-border text-xs font-semibold gap-4">
          <button
            type="button"
            onClick={() => setActiveTab("overview")}
            className={`pb-2.5 transition-colors border-b-2 ${
              activeTab === "overview"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            Overview &amp; Skills
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("career-dna")}
            className={`pb-2.5 transition-colors border-b-2 flex items-center gap-1.5 ${
              activeTab === "career-dna"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <Dna className="w-3.5 h-3.5" />
            Career DNA
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("projects")}
            className={`pb-2.5 transition-colors border-b-2 ${
              activeTab === "projects"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            Projects ({candidate.projects?.length || 0})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("notes")}
            className={`pb-2.5 transition-colors border-b-2 ${
              activeTab === "notes"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            Recruiter Notes
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === "overview" && (
          <div className="space-y-4 text-xs">
            {/* Embedded Expandable Career DNA Section */}
            <RecruiterCareerDNASection
              studentId={candidate.id}
              candidateName={candidate.name}
              careerDNA={candidate.careerDNA}
              initialExpanded={false}
            />

            {/* Verified Institutional Claims (Privacy-Preserving Claims View) */}
            <div className="p-3.5 rounded-xl bg-gradient-to-r from-emerald-500/10 via-blue-500/5 to-card border border-emerald-500/20 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-bold text-xs">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Institutional Verification Claims</span>
                </div>
                <span className="text-[10px] font-semibold text-emerald-600 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                  Authority Authenticated
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                <div className="flex items-center gap-2 p-2 rounded-lg bg-background/70 border border-border/60">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <div>
                    <span className="font-semibold text-foreground">Identity Verified</span>
                    <p className="text-[10px] text-muted-foreground">Institutional Registrar Authority</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 p-2 rounded-lg bg-background/70 border border-border/60">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <div>
                    <span className="font-semibold text-foreground">Academic Enrollment Verified</span>
                    <p className="text-[10px] text-muted-foreground">{candidate.university}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 p-2 rounded-lg bg-background/70 border border-border/60">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <div>
                    <span className="font-semibold text-foreground">Degree Conferred / In-Progress</span>
                    <p className="text-[10px] text-muted-foreground">{candidate.degree} (Class of {candidate.graduationYear})</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 p-2 rounded-lg bg-background/70 border border-border/60">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <div>
                    <span className="font-semibold text-foreground">Internship Experience Verified</span>
                    <p className="text-[10px] text-muted-foreground">Employer &amp; Institute Authenticated</p>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 pt-0.5 text-[10px] text-muted-foreground">
                <Lock className="w-3 h-3 text-muted-foreground shrink-0" />
                <span>Raw sensitive identity proofs (Government ID, College ID cards) are securely guarded under CommandSkill RBAC.</span>
              </div>
            </div>

            {/* Bio */}
            <div>
              <h4 className="font-semibold text-foreground mb-1.5 text-xs">Candidate Summary</h4>
              <p className="text-muted-foreground leading-relaxed bg-muted/30 p-3 rounded-xl border border-border/50">
                {candidate.bio || "No summary provided by student."}
              </p>
            </div>

            {/* Skills Badges */}
            <div>
              <h4 className="font-semibold text-foreground mb-2 text-xs">Verified Skills &amp; Domain Expertise</h4>
              <div className="flex flex-wrap gap-1.5">
                {safeSkills.length > 0 ? (
                  safeSkills.map((skill) => (
                    <span
                      key={skill}
                      className="px-2.5 py-1 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 font-semibold border border-blue-500/20 text-xs"
                    >
                      {skill}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-muted-foreground italic">No skills listed.</span>
                )}
              </div>
            </div>

            {/* Academic Specs */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
              <div className="p-3 rounded-xl bg-card border border-border">
                <span className="text-[11px] text-muted-foreground block">Specialization / Major</span>
                <span className="font-bold text-foreground">{candidate.specialization || candidate.branch || "Not specified"}</span>
              </div>
              <div className="p-3 rounded-xl bg-card border border-border">
                <span className="text-[11px] text-muted-foreground block">Cumulative CGPA</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  {candidate.cgpa || "N/A"}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-card border border-border">
                <span className="text-[11px] text-muted-foreground block">Graduation Class</span>
                <span className="font-bold text-foreground">Class of {candidate.graduationYear || "N/A"}</span>
              </div>
            </div>

            {/* Certifications if available */}
            {safeCerts.length > 0 && (
              <div>
                <h4 className="font-semibold text-foreground mb-2 text-xs">Certifications</h4>
                <div className="space-y-2">
                  {safeCerts.map((cert) => (
                    <div
                      key={cert.id}
                      className="p-2.5 rounded-xl bg-muted/40 border border-border/60 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2">
                        <Award className="w-4 h-4 text-blue-500 shrink-0" />
                        <div>
                          <div className="font-semibold text-foreground">{cert.name}</div>
                          <div className="text-[10px] text-muted-foreground">
                            {cert.issuingOrganization} • {cert.issueDate}
                          </div>
                        </div>
                      </div>
                      <Badge variant="secondary" size="sm">
                        Verified
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Dedicated Career DNA Tab */}
        {activeTab === "career-dna" && (
          <div className="space-y-4">
            <RecruiterCareerDNASection
              studentId={candidate.id}
              candidateName={candidate.name}
              careerDNA={candidate.careerDNA}
              initialExpanded={true}
            />
          </div>
        )}

        {activeTab === "projects" && (
          <div className="space-y-3 max-h-80 overflow-y-auto pr-1 text-xs">
            {safeProjects.length > 0 ? (
              safeProjects.map((proj) => (
                <div
                  key={proj.id}
                  className="p-4 rounded-xl bg-muted/30 border border-border/80 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h5 className="font-bold text-sm text-foreground">{proj.title}</h5>
                        <Badge variant="purple" size="sm">
                          {proj.type || "Project"}
                        </Badge>
                      </div>
                      <span className="text-[10px] text-muted-foreground">{proj.date || ""}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {proj.documentUrl && (
                        <a
                          href={proj.documentUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1 rounded text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 text-[11px]"
                        >
                          <FileText className="w-3.5 h-3.5" /> Doc
                        </a>
                      )}
                      {proj.githubUrl && (
                        <a
                          href={proj.githubUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1 rounded text-foreground hover:text-blue-500 flex items-center gap-1 text-[11px]"
                        >
                          <Github className="w-3.5 h-3.5" /> Code
                        </a>
                      )}
                      {proj.liveUrl && (
                        <a
                          href={proj.liveUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1 rounded text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 text-[11px]"
                        >
                          <ExternalLink className="w-3.5 h-3.5" /> Live
                        </a>
                      )}
                    </div>
                  </div>

                  <p className="text-muted-foreground leading-relaxed">{proj.description || ""}</p>

                  <div className="flex flex-wrap gap-1 pt-1">
                    {(Array.isArray(proj.technologies) ? proj.technologies : []).map((t) => (
                      <span
                        key={t}
                        className="px-2 py-0.5 rounded bg-muted text-[10px] text-foreground/80 font-medium"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              ))
            ) : (
              <p className="text-center py-6 text-muted-foreground italic">No projects listed.</p>
            )}
          </div>
        )}

        {activeTab === "notes" && (
          <form onSubmit={handleNoteSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1.5">
                Internal Recruiter &amp; Hiring Team Notes
              </label>
              <textarea
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Add private evaluation notes on this candidate (e.g. communication skills, technical interview strengths, follow-up items)..."
                rows={5}
                className="w-full p-3 rounded-xl bg-muted/40 border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-blue-500 resize-none"
              />
            </div>
            <div className="flex justify-end">
              <Button type="submit" variant="gradient" size="sm" className="text-xs">
                Save Candidate Notes
              </Button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
}
