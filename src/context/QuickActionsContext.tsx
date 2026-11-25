"use client";

import React, { createContext, useContext, useMemo, useState, useCallback } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Briefcase,
  FolderPlus,
  UploadCloud,
  Users2,
  Bot,
  PlusCircle,
  Search,
  MessageSquare,
  GitPullRequest,
  Calendar,
  Bookmark,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export type QuickActionModalType = "ai" | "project" | "resume" | null;

export interface QuickActionItem {
  id: string;
  label: string;
  icon: LucideIcon;
  color: string;
  onClick: () => void;
}

interface QuickActionsContextValue {
  hasQuickActions: boolean;
  isRecruiter: boolean;
  actions: QuickActionItem[];
  activeModal: QuickActionModalType;
  openModal: (modal: Exclude<QuickActionModalType, null>) => void;
  closeModal: () => void;
}

const QuickActionsContext = createContext<QuickActionsContextValue | null>(null);

export function QuickActionsProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { role } = useAuth();
  const [activeModal, setActiveModal] = useState<QuickActionModalType>(null);

  const normRole = (role || "STUDENT").toUpperCase();
  const isCollege =
    ["COLLEGE_ADMIN", "COLLEGE_PLACEMENT_OFFICER"].includes(normRole) ||
    pathname.startsWith("/college") ||
    pathname.startsWith("/dashboard/college");
  const isAdmin =
    !isCollege &&
    (["ADMIN", "PLATFORM_ADMIN", "SUPER_ADMIN", "VERIFICATION_OFFICER"].includes(normRole) ||
      pathname.startsWith("/admin"));
  const isRecruiter =
    !isCollege &&
    !isAdmin &&
    (["RECRUITER", "COMPANY_ADMIN"].includes(normRole) ||
      pathname.startsWith("/dashboard/recruiter"));

  const hasQuickActions = !isCollege && !isAdmin;

  const openModal = useCallback((modal: Exclude<QuickActionModalType, null>) => {
    setActiveModal(modal);
  }, []);

  const closeModal = useCallback(() => {
    setActiveModal(null);
  }, []);

  const actions = useMemo<QuickActionItem[]>(() => {
    if (!hasQuickActions) return [];

    if (isRecruiter) {
      return [
        {
          id: "post_internship",
          label: "Post Internship",
          icon: PlusCircle,
          color: "from-blue-600 to-blue-600",
          onClick: () => router.push("/dashboard/recruiter/post-internship"),
        },
        {
          id: "find_students",
          label: "Find Students",
          icon: Search,
          color: "from-emerald-600 to-teal-600",
          onClick: () => router.push("/dashboard/recruiter/students"),
        },
        {
          id: "review_applications",
          label: "Review Applications",
          icon: GitPullRequest,
          color: "from-blue-600 to-cyan-600",
          onClick: () => router.push("/dashboard/recruiter/applications"),
        },
        {
          id: "shortlisted_candidates",
          label: "Shortlisted Talent",
          icon: Bookmark,
          color: "from-amber-600 to-orange-600",
          onClick: () => router.push("/dashboard/recruiter/students?tab=shortlisted"),
        },
        {
          id: "schedule_interview",
          label: "Schedule Interview",
          icon: Calendar,
          color: "from-blue-600 to-blue-600",
          onClick: () => router.push("/dashboard/recruiter/drives?stage=interviews"),
        },
        {
          id: "message_candidates",
          label: "Message Candidates",
          icon: MessageSquare,
          color: "from-fuchsia-600 to-rose-600",
          onClick: () => router.push("/dashboard/recruiter/messages"),
        },
      ];
    }

    return [
      {
        id: "ai",
        label: "Ask CommandSkill AI",
        icon: Bot,
        color: "from-blue-600 to-blue-600",
        onClick: () => setActiveModal("ai"),
      },
      {
        id: "internships",
        label: "Find Internships",
        icon: Briefcase,
        color: "from-blue-600 to-cyan-600",
        onClick: () => router.push("/dashboard/internships"),
      },
      {
        id: "project",
        label: "Add Project",
        icon: FolderPlus,
        color: "from-emerald-600 to-teal-600",
        onClick: () => setActiveModal("project"),
      },
      {
        id: "resume",
        label: "Upload Resume",
        icon: UploadCloud,
        color: "from-amber-600 to-orange-600",
        onClick: () => setActiveModal("resume"),
      },
      {
        id: "mentor",
        label: "Find Mentor",
        icon: Users2,
        color: "from-fuchsia-600 to-rose-600",
        onClick: () => router.push("/dashboard/communities"),
      },
    ];
  }, [hasQuickActions, isRecruiter, router]);

  const value = useMemo(
    () => ({
      hasQuickActions,
      isRecruiter,
      actions,
      activeModal,
      openModal,
      closeModal,
    }),
    [hasQuickActions, isRecruiter, actions, activeModal, openModal, closeModal]
  );

  return (
    <QuickActionsContext.Provider value={value}>
      {children}
    </QuickActionsContext.Provider>
  );
}

export function useQuickActionsOptional() {
  return useContext(QuickActionsContext);
}

