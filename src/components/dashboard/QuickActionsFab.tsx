"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Plus, X, UploadCloud, Send, CheckCircle } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { useToast } from "@/context/ToastContext";
import { useQuickActionsOptional } from "@/context/QuickActionsContext";
import { ProjectType } from "@/types";

const PROJECT_TYPES: readonly ProjectType[] = [
  "Personal",
  "Hackathon",
  "Capstone",
  "Open Source",
  "Business Project",
  "Research Project",
  "Healthcare Project",
  "Clinical Experience",
  "Design Project",
  "Marketing Project",
  "Case Study",
  "Academic Project",
  "Creative Work",
  "Leadership",
  "Volunteer Work",
  "Other",
];

export function QuickActionsModals() {
  const ctx = useQuickActionsOptional();
  const { user, updateStudentProfile } = useAuth();
  const { addProject } = useData();
  const { success } = useToast();

  // AI Mock Chat
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiMessages, setAiMessages] = useState<Array<{ role: "user" | "ai"; text: string }>>([
    {
      role: "ai",
      text: "Hi! I'm your CommandSkill Career Advisor. Ask me anything about interview prep, resume tailoring, or finding the right internship and career opportunities across your field.",
    },
  ]);
  const [isAiTyping, setIsAiTyping] = useState(false);

  // Project Modal State
  const [newProjectTitle, setNewProjectTitle] = useState("");
  const [newProjectDesc, setNewProjectDesc] = useState("");
  const [newProjectTech, setNewProjectTech] = useState("");
  const [newProjectType, setNewProjectType] = useState<ProjectType>("Personal");

  // Resume Modal State
  const [isUploadingResume, setIsUploadingResume] = useState(false);
  const [resumeUploaded, setResumeUploaded] = useState(false);

  const timersRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());
  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((t) => clearTimeout(t));
      timers.clear();
    };
  }, []);

  const scheduleTimeout = (fn: () => void, ms: number) => {
    const id = setTimeout(() => {
      timersRef.current.delete(id);
      fn();
    }, ms);
    timersRef.current.add(id);
    return id;
  };

  if (!ctx || !ctx.activeModal) return null;

  const { activeModal, closeModal } = ctx;

  const handleSendAiPrompt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim()) return;

    const userText = aiPrompt.trim();
    setAiMessages((prev) => [...prev, { role: "user", text: userText }]);
    setAiPrompt("");
    setIsAiTyping(true);

    scheduleTimeout(() => {
      let reply =
        "Based on your coursework and verified projects, I recommend highlighting measurable impact and end-to-end ownership when applying.";
      if (userText.toLowerCase().includes("resume")) {
        reply =
          "Tip: Make your project bullet points result-oriented. For example: 'Engineered WebSockets layer reducing canvas state latency by 45% for 1,200+ active users.'";
      } else if (userText.toLowerCase().includes("interview")) {
        reply =
          "For upcoming technical rounds, practice explaining optimistic UI updates, debounced search patterns, and system trade-offs.";
      }
      setAiMessages((prev) => [...prev, { role: "ai", text: reply }]);
      setIsAiTyping(false);
    }, 650);
  };

  const handleCreateProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectTitle.trim()) return;

    addProject({
      title: newProjectTitle.trim(),
      description:
        newProjectDesc.trim() || "A modern technical project built with cutting-edge tools.",
      technologies: newProjectTech
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      date: "Just now",
      type: newProjectType,
      featured: true,
      githubUrl: "https://github.com",
    });

    setNewProjectTitle("");
    setNewProjectDesc("");
    setNewProjectTech("");
    closeModal();
  };

  const handleMockResumeUpload = () => {
    setIsUploadingResume(true);
    scheduleTimeout(() => {
      setIsUploadingResume(false);
      setResumeUploaded(true);
      const safeSlug = (user?.name || "Student").trim().replace(/\s+/g, "_");
      updateStudentProfile({
        resume: {
          fileName: `${safeSlug}_Resume_2026.pdf`,
          fileSize: "1.2 MB",
          uploadedAt: "Just now",
          url: "#",
        },
      });
      success("Resume uploaded and attached to your student profile!");
      scheduleTimeout(() => {
        closeModal();
        setResumeUploaded(false);
      }, 900);
    }, 800);
  };

  return (
    <>
      {activeModal === "ai" && (
        <Modal
          isOpen
          onClose={closeModal}
          title="CommandSkill Career Advisor"
          description="Instant guidance for resume bullet points, interview questions, and tech internships."
          maxWidth="xl"
        >
          <div className="space-y-4">
            <div className="h-60 sm:h-72 overflow-y-auto space-y-3 p-3 rounded-xl bg-muted/40 border border-border/60 text-xs">
              {aiMessages.map((msg, i) => (
                <div
                  key={i}
                  className={`flex gap-2.5 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  {msg.role === "ai" && (
                    <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0 text-[10px] font-bold">
                      AI
                    </div>
                  )}
                  <div
                    className={`p-3 rounded-2xl max-w-[82%] leading-relaxed ${
                      msg.role === "user"
                        ? "bg-blue-600 text-white rounded-tr-none"
                        : "bg-card border border-border text-foreground rounded-tl-none"
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}
              {isAiTyping && (
                <div className="flex items-center gap-2 text-muted-foreground text-xs p-2">
                  <span className="w-2 h-2 rounded-full bg-blue-500 animate-bounce" />
                  <span className="w-2 h-2 rounded-full bg-blue-500 animate-bounce delay-100" />
                  <span className="w-2 h-2 rounded-full bg-blue-500 animate-bounce delay-200" />
                </div>
              )}
            </div>

            <form onSubmit={handleSendAiPrompt} className="flex gap-2">
              <input
                type="text"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="Ask: 'How to prepare for Linear technical interview?'"
                className="flex-1 min-w-0 h-10 px-3.5 rounded-xl bg-card border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              />
              <Button type="submit" variant="gradient" size="sm" className="h-10 px-4 shrink-0">
                <Send className="w-3.5 h-3.5" />
              </Button>
            </form>
          </div>
        </Modal>
      )}

      {activeModal === "project" && (
        <Modal
          isOpen
          onClose={closeModal}
          title="Add Proof-of-Work & Project"
          description="Spotlight practical work, case studies, research, or prototypes to showcase to recruiters."
        >
          <form onSubmit={handleCreateProject} className="space-y-4">
            <Input
              label="Project Title"
              placeholder="e.g. Real-Time Distributed Cache / M&A Valuation Model"
              value={newProjectTitle}
              onChange={(e) => setNewProjectTitle(e.target.value)}
              required
            />

            <div>
              <label className="block text-xs font-semibold text-foreground/80 tracking-wide uppercase mb-1.5">
                Project Type
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 max-h-36 overflow-y-auto p-1 border border-border/60 rounded-xl bg-muted/30">
                {PROJECT_TYPES.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setNewProjectType(type)}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-medium border text-center transition-colors ${
                      newProjectType === type
                        ? "bg-blue-500/10 border-blue-500 text-blue-600 dark:text-blue-400 font-semibold"
                        : "border-border/60 text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            <Input
              label="Tools, Methodologies or Technologies (comma-separated)"
              placeholder="e.g. React, TypeScript OR Financial Modeling, DCF"
              value={newProjectTech}
              onChange={(e) => setNewProjectTech(e.target.value)}
            />

            <div>
              <label className="block text-xs font-semibold text-foreground/80 tracking-wide uppercase mb-1.5">
                Description &amp; Impact
              </label>
              <textarea
                rows={3}
                value={newProjectDesc}
                onChange={(e) => setNewProjectDesc(e.target.value)}
                placeholder="What did you build/investigate, what problem did it solve, and what were the demonstrated outcomes?"
                className="w-full p-3 rounded-xl bg-card border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" size="sm" onClick={closeModal}>
                Cancel
              </Button>
              <Button type="submit" variant="gradient" size="sm">
                Save Project
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {activeModal === "resume" && (
        <Modal
          isOpen
          onClose={closeModal}
          title="Upload Student Resume"
          description="Attach your latest PDF resume to be automatically attached when applying to internships."
        >
          <div className="space-y-4">
            <div
              onClick={handleMockResumeUpload}
              className="p-6 sm:p-8 border-2 border-dashed border-border hover:border-blue-500 rounded-2xl bg-muted/30 hover:bg-blue-500/5 transition-all text-center cursor-pointer flex flex-col items-center justify-center group"
            >
              <div className="w-12 h-12 rounded-2xl bg-blue-500/10 text-blue-600 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                <UploadCloud className="w-6 h-6" />
              </div>
              <div className="text-sm font-semibold text-foreground">
                {isUploadingResume
                  ? "Uploading & Processing..."
                  : "Click or drag & drop your PDF resume"}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Supports PDF, DOCX up to 5MB
              </p>
            </div>

            {resumeUploaded && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                <CheckCircle className="w-4 h-4 shrink-0" />
                <span>Resume successfully attached to your profile!</span>
              </div>
            )}
          </div>
        </Modal>
      )}
    </>
  );
}

/**
 * Desktop-only Floating Quick Actions Button (`hidden lg:flex`).
 * On mobile/tablet (< 1024px), Quick Actions are cleanly integrated into TopHeader
 * so the `+` button never overlaps job cards, CTAs, descriptions, or MobileNav.
 * Also hidden on fullscreen composer routes like `/messages` or `/assessment`.
 */
export function QuickActionsFab() {
  const pathname = usePathname();
  const ctx = useQuickActionsOptional();
  const [isOpen, setIsOpen] = useState(false);

  const isFullscreenRoute =
    pathname.includes("/messages") || pathname.includes("/assessment");

  if (!ctx || !ctx.hasQuickActions || isFullscreenRoute) {
    return null;
  }

  return (
    <div className="hidden lg:flex fixed bottom-6 right-6 z-40 flex-col items-end pointer-events-none">
      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-[-1] pointer-events-auto"
            onClick={() => setIsOpen(false)}
          />
          <div className="flex flex-col items-end gap-2.5 mb-3 pointer-events-auto animate-fab-menu-in">
            {ctx.actions.map((action) => {
              const Icon = action.icon;
              return (
                <button
                  key={action.id}
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    action.onClick();
                  }}
                  className="flex items-center gap-3 py-2 px-3.5 rounded-2xl bg-card border border-border/90 shadow-xl hover:border-blue-500/50 hover:shadow-2xl hover:scale-[1.03] active:scale-[0.98] transition-all text-xs font-semibold text-foreground group"
                >
                  <span className="text-muted-foreground group-hover:text-foreground transition-colors">
                    {action.label}
                  </span>
                  <div
                    className={`w-8 h-8 rounded-xl bg-gradient-to-br ${action.color} flex items-center justify-center text-white shadow-md`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                </button>
              );
            })}
          </div>
        </>
      )}

      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`pointer-events-auto w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-2xl transition-all duration-200 hover:scale-105 active:scale-95 border border-white/20 ${
          isOpen
            ? "bg-zinc-900 dark:bg-zinc-800 rotate-90"
            : "bg-gradient-to-tr from-blue-600 via-blue-600 to-cyan-500 shadow-blue-600/30"
        }`}
        aria-label={isOpen ? "Close quick actions" : "Open quick actions"}
        aria-expanded={isOpen}
      >
        {isOpen ? <X className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
      </button>
    </div>
  );
}
