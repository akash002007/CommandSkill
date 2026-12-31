"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import {
  Internship,
  Application,
  ApplicationStatus,
  Conversation,
  Community,
  NotificationItem,
  Project,
  RecruiterInternship,
  RecruiterInternshipStatus,
  RecruiterApplicant,
  RecruiterStudentCandidate,
  CompanyInfo,
  RecruiterNotificationItem,
  RecruiterInterview,
  StudentProfile,
} from "@/types";
import { useAuth } from "./AuthContext";
import { useToast } from "./ToastContext";

interface DataContextType {
  // Student State
  internships: Internship[];
  savedInternshipIds: string[];
  toggleSaveInternship: (id: string) => void;
  isInternshipSaved: (id: string) => boolean;

  applications: Application[];
  applyToInternship: (internship: Internship, note?: string) => boolean;
  updateApplicationStatus: (appId: string, status: ApplicationStatus) => void;
  hasAppliedToInternship: (internshipId: string) => boolean;

  conversations: Conversation[];
  activeConversationId: string;
  setActiveConversationId: (id: string) => void;
  sendMessage: (conversationId: string, text: string) => void;

  communities: Community[];
  toggleJoinCommunity: (communityId: string) => void;
  upvotePost: (communityId: string, postId: string) => void;
  createPost: (communityId: string, title: string, content: string, tags: string[]) => void;

  notifications: NotificationItem[];
  unreadNotificationsCount: number;
  markNotificationAsRead: (id: string) => void;
  markAllNotificationsAsRead: () => void;
  clearNotifications: () => void;

  projects: Project[];
  addProject: (project: Omit<Project, "id">) => void;
  removeProject: (projectId: string) => void;

  // Recruiter State
  recruiterInternships: RecruiterInternship[];
  addRecruiterInternship: (
    internship: Omit<
      RecruiterInternship,
      "id" | "applicationsCount" | "shortlistedCount" | "viewsCount" | "postedDate" | "status"
    >
  ) => void;
  updateRecruiterInternshipStatus: (id: string, status: RecruiterInternshipStatus) => void;
  updateRecruiterInternship: (id: string, updates: Partial<RecruiterInternship>) => void;

  recruiterApplicants: RecruiterApplicant[];
  updateApplicantStatus: (applicantId: string, status: ApplicationStatus) => void;
  addApplicantNote: (applicantId: string, note: string) => void;

  recruiterStudents: RecruiterStudentCandidate[];
  toggleShortlistCandidate: (studentId: string) => void;

  recruiterConversations: Conversation[];
  activeRecruiterConversationId: string;
  setActiveRecruiterConversationId: (id: string) => void;
  sendRecruiterMessage: (conversationId: string, text: string) => void;
  startRecruiterConversation: (candidate: {
    id: string;
    name: string;
    avatar: string;
    role: string;
    college: string;
  }) => string;

  recruiterCompany: CompanyInfo;
  updateCompanyProfile: (updates: Partial<CompanyInfo>) => void;

  recruiterNotifications: RecruiterNotificationItem[];
  unreadRecruiterNotificationsCount: number;
  markRecruiterNotificationAsRead: (id: string) => void;
  markAllRecruiterNotificationsAsRead: () => void;

  recruiterInterviews: RecruiterInterview[];
  scheduleInterview: (
    interview: Omit<RecruiterInterview, "id" | "createdAt" | "status">
  ) => void;
  rescheduleInterview: (id: string, newDate: string, newTime: string) => void;
  cancelInterview: (id: string, reason?: string) => void;
  completeInterview: (id: string, feedback?: string) => void;
}

const DEFAULT_EMPTY_COMPANY: CompanyInfo = {
  id: "", name: "", logo: "", industry: "", website: "", location: "",
  companySize: "", foundedYear: 0, tagline: "",
  description: "",
  about: "",
  perks: [],
  techStack: [],
  socialLinks: {},
};

const DataContext = createContext<DataContextType | undefined>(undefined);

let cachedRecruiterDataPromise: Promise<typeof import("@/data/mock-recruiter-data")> | null = null;
function loadRecruiterDataModule() {
  if (!cachedRecruiterDataPromise) {
    cachedRecruiterDataPromise = import("@/data/mock-recruiter-data").catch((err) => {
      cachedRecruiterDataPromise = null;
      throw err;
    });
  }
  return cachedRecruiterDataPromise;
}

let cachedStudentDataPromise: Promise<
  [
    typeof import("@/data/mock-internships"),
    typeof import("@/data/mock-applications"),
    typeof import("@/data/mock-messages"),
    typeof import("@/data/mock-communities"),
    typeof import("@/data/mock-notifications"),
    typeof import("@/data/mock-users"),
  ]
> | null = null;
function loadStudentDataModules() {
  if (!cachedStudentDataPromise) {
    cachedStudentDataPromise = Promise.all([
      import("@/data/mock-internships"),
      import("@/data/mock-applications"),
      import("@/data/mock-messages"),
      import("@/data/mock-communities"),
      import("@/data/mock-notifications"),
      import("@/data/mock-users"),
    ]).catch((err) => {
      cachedStudentDataPromise = null;
      throw err;
    });
  }
  return cachedStudentDataPromise;
}

export function DataProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  return <AccountData key={user?.id ?? "guest"}>{children}</AccountData>;
}

function AccountData({ children }: { children: React.ReactNode }) {
  const { user, role, isDemo, isAuthenticated, updateStudentProfile } = useAuth();
  const pathname = usePathname() || "";
  const savedKey = isDemo ? "commandskill_saved_internships" : "commandskill_saved_internships:" + user?.id;
  const { success, info } = useToast();

  // Student states (lazily hydrated only inside workspace routes / authenticated sessions)
  const [internships, setInternships] = useState<Internship[]>([]);
  const [savedInternshipIds, setSavedInternshipIds] = useState<string[]>(isDemo ? ["intern_1", "intern_5"] : []);
  const [applications, setApplications] = useState<Application[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string>(isDemo ? "conv_1" : "");
  const [communities, setCommunities] = useState<Community[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [localProjects, setLocalProjects] = useState<Project[]>([]);

  // Recruiter states
  const [recruiterInternships, setRecruiterInternships] = useState<RecruiterInternship[]>([]);
  const [recruiterApplicants, setRecruiterApplicants] = useState<RecruiterApplicant[]>([]);
  const [recruiterStudents, setRecruiterStudents] = useState<RecruiterStudentCandidate[]>([]);
  const [recruiterConversations, setRecruiterConversations] = useState<Conversation[]>([]);
  const [activeRecruiterConversationId, setActiveRecruiterConversationId] = useState<string>("rec_conv_1");
  const [recruiterCompany, setRecruiterCompany] = useState<CompanyInfo>(DEFAULT_EMPTY_COMPANY);
  const [recruiterNotifications, setRecruiterNotifications] = useState<RecruiterNotificationItem[]>([]);
  const [recruiterInterviews, setRecruiterInterviews] = useState<RecruiterInterview[]>([]);

  const studentLoadedRef = useRef(false);
  const recruiterLoadedRef = useRef(false);
  const touchedRef = useRef<Set<string>>(new Set());
  const timersRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());

  // Refs for latest state inside stable callbacks
  const userRef = useRef(user);
  userRef.current = user;
  const isStudentUser = Boolean(user && (user.role || "").toLowerCase() === "student");
  const isStudentUserRef = useRef(isStudentUser);
  isStudentUserRef.current = isStudentUser;

  const applicationsRef = useRef(applications);
  applicationsRef.current = applications;
  const savedIdsRef = useRef(savedInternshipIds);
  savedIdsRef.current = savedInternshipIds;
  const conversationsRef = useRef(conversations);
  conversationsRef.current = conversations;
  const recruiterConversationsRef = useRef(recruiterConversations);
  recruiterConversationsRef.current = recruiterConversations;
  const recruiterCompanyRef = useRef(recruiterCompany);
  recruiterCompanyRef.current = recruiterCompany;

  // Cleanup any pending reply timers on unmount
  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((t) => clearTimeout(t));
      timers.clear();
    };
  }, []);

  // Load saved internships from localStorage once on workspace visit
  useEffect(() => {
    if (
      !isAuthenticated &&
      !pathname.startsWith("/dashboard") &&
      !pathname.startsWith("/college") &&
      !pathname.startsWith("/admin")
    ) {
      return;
    }

    try {
      const storedSaved = localStorage.getItem(savedKey);
      if (storedSaved) {
        setSavedInternshipIds(JSON.parse(storedSaved));
      }
    } catch {
      // ignore
    }

    if (!isDemo) return;
    const normRole = (role || "STUDENT").toUpperCase();
    const isNonStudentRole =
      normRole === "PLATFORM_ADMIN" ||
      normRole === "ADMIN" ||
      normRole === "COLLEGE_ADMIN" ||
      pathname.startsWith("/admin") ||
      pathname.startsWith("/college");

    const needsRecruiter =
      normRole === "RECRUITER" ||
      normRole === "COMPANY_ADMIN" ||
      pathname.startsWith("/dashboard/recruiter");

    const needsStudent = !needsRecruiter && !isNonStudentRole;

    let cancelled = false;

    if (needsRecruiter && !recruiterLoadedRef.current) {
      loadRecruiterDataModule()
        .then((m) => {
          if (cancelled) return;
          recruiterLoadedRef.current = true;
          if (!touchedRef.current.has("recruiterInternships")) {
            setRecruiterInternships(m.initialMockRecruiterInternships);
          }
          if (!touchedRef.current.has("recruiterApplicants")) {
            setRecruiterApplicants(m.initialMockRecruiterApplicants);
          }
          if (!touchedRef.current.has("recruiterStudents")) {
            setRecruiterStudents(m.initialMockRecruiterStudents);
          }
          if (!touchedRef.current.has("recruiterConversations")) {
            setRecruiterConversations(m.initialMockRecruiterConversations);
          }
          if (!touchedRef.current.has("recruiterCompany")) {
            setRecruiterCompany(m.initialMockCompanyInfo);
          }
          if (!touchedRef.current.has("recruiterNotifications")) {
            setRecruiterNotifications(m.initialMockRecruiterNotifications);
          }
          if (!touchedRef.current.has("recruiterInterviews")) {
            setRecruiterInterviews(m.initialMockRecruiterInterviews);
          }
        })
        .catch(() => {
          if (!cancelled) {
            recruiterLoadedRef.current = false;
          }
        });
    }

    if (needsStudent && !studentLoadedRef.current) {
      loadStudentDataModules()
        .then(([internM, appM, msgM, commM, notifM, userM]) => {
          if (cancelled) return;
          studentLoadedRef.current = true;
          if (!touchedRef.current.has("internships")) setInternships(internM.mockInternships);
          if (!touchedRef.current.has("applications")) setApplications(appM.initialMockApplications);
          if (!touchedRef.current.has("conversations")) setConversations(msgM.initialMockConversations);
          if (!touchedRef.current.has("communities")) setCommunities(commM.initialMockCommunities);
          if (!touchedRef.current.has("notifications")) setNotifications(notifM.initialMockNotifications);
          if (!touchedRef.current.has("localProjects")) setLocalProjects(userM.defaultStudentUser.projects);
        })
        .catch(() => {
          if (!cancelled) {
            studentLoadedRef.current = false;
          }
        });
    }

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, isDemo, pathname, role, savedKey]);

  const projects = useMemo(
    () => (isStudentUser ? ((user as StudentProfile).projects ?? []) : localProjects),
    [isStudentUser, user, localProjects]
  );

  // Student Methods
  const toggleSaveInternship = useCallback(
    (id: string) => {
      setSavedInternshipIds((prev) => {
        const isSaved = prev.includes(id);
        const updated = isSaved ? prev.filter((item) => item !== id) : [...prev, id];
        try {
          localStorage.setItem(savedKey, JSON.stringify(updated));
        } catch {
          // ignore
        }
        if (isSaved) {
          info("Removed from saved internships");
        } else {
          success("Saved to your bookmarks");
        }
        return updated;
      });
    },
    [info, success]
  );

  const isInternshipSaved = useCallback(
    (id: string) => savedIdsRef.current.includes(id),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [savedInternshipIds]
  );

  const hasAppliedToInternship = useCallback(
    (internshipId: string) => applicationsRef.current.some((app) => app.internshipId === internshipId),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [applications]
  );

  const applyToInternship = useCallback(
    (internship: Internship, note?: string): boolean => {
      if (applicationsRef.current.some((app) => app.internshipId === internship.id)) {
        info("You have already submitted an application for this position");
        return false;
      }

      const newApp: Application = {
        id: `app_${Date.now()}`,
        internshipId: internship.id,
        company: internship.company,
        companyLogo: internship.companyLogo,
        role: internship.title,
        appliedDate: new Date().toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        }),
        status: "Applied",
        location: internship.location,
        workType: internship.workType,
        stipend: internship.stipend,
        nextStep: "Application submitted via CommandSkill Fast-Track",
        notes: note || undefined,
      };

      touchedRef.current.add("applications");
      touchedRef.current.add("notifications");
      setApplications((prev) => [newApp, ...prev]);

      const newNotif: NotificationItem = {
        id: `notif_${Date.now()}`,
        type: "application",
        title: `Applied to ${internship.company}`,
        description: `Your application for ${internship.title} has been logged in your tracker.`,
        timestamp: "Just now",
        isRead: false,
        actionUrl: "/dashboard/applications",
      };
      setNotifications((prev) => [newNotif, ...prev]);

      success(`Successfully applied to ${internship.company}!`);
      return true;
    },
    [info, success]
  );

  const updateApplicationStatus = useCallback(
    (appId: string, status: ApplicationStatus) => {
      touchedRef.current.add("applications");
      setApplications((prev) =>
        prev.map((app) => (app.id === appId ? { ...app, status } : app))
      );
      success(`Application updated to ${status}`);
    },
    [success]
  );

  const sendMessage = useCallback((conversationId: string, text: string) => {
    if (!text.trim()) return;
    touchedRef.current.add("conversations");

    const newMsg = {
      id: `msg_${Date.now()}`,
      conversationId,
      senderId: userRef.current?.id || "",
      senderName: userRef.current?.name || "Student",
      senderAvatar:
        "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
      content: text.trim(),
      timestamp: "Just now",
      isSelf: true,
    };

    setConversations((prev) =>
      prev.map((conv) => {
        if (conv.id === conversationId) {
          return {
            ...conv,
            lastMessage: {
              text: text.trim(),
              timestamp: "Just now",
              isUnread: false,
            },
            messages: [...conv.messages, newMsg],
          };
        }
        return conv;
      })
    );

    if (!isDemo) return;
    const timer = setTimeout(() => {
      timersRef.current.delete(timer);
      const activeConv = conversationsRef.current.find((c) => c.id === conversationId);
      if (!activeConv) return;

      let replyText = "Thanks for the message! Let's connect soon.";
      if (activeConv.participant.type === "recruiter") {
        replyText =
          "Thanks for reaching out, Alex! I've flagged your portfolio for our engineering hiring manager. Talk soon!";
      } else if (activeConv.participant.type === "mentor") {
        replyText =
          "Great point. Keep iterating on your project demos and focus on system architecture trade-offs!";
      } else {
        replyText = "Awesome, let's sync up on Discord later today!";
      }

      const replyMsg = {
        id: `msg_reply_${Date.now()}`,
        conversationId,
        senderId: activeConv.participant.id,
        senderName: activeConv.participant.name,
        senderAvatar: activeConv.participant.avatar,
        content: replyText,
        timestamp: "Just now",
        isSelf: false,
      };

      setConversations((currentConvs) =>
        currentConvs.map((conv) => {
          if (conv.id === conversationId) {
            return {
              ...conv,
              lastMessage: {
                text: replyText,
                timestamp: "Just now",
                isUnread: true,
              },
              messages: [...conv.messages, replyMsg],
            };
          }
          return conv;
        })
      );
    }, 1200);
    timersRef.current.add(timer);
  }, []);

  const toggleJoinCommunity = useCallback(
    (communityId: string) => {
      touchedRef.current.add("communities");
      setCommunities((prev) =>
        prev.map((comm) => {
          if (comm.id === communityId) {
            const nextState = !comm.isJoined;
            if (nextState) {
              success(`Joined ${comm.name}`);
            } else {
              info(`Left ${comm.name}`);
            }
            return {
              ...comm,
              isJoined: nextState,
              membersCount: nextState ? comm.membersCount + 1 : comm.membersCount - 1,
            };
          }
          return comm;
        })
      );
    },
    [info, success]
  );

  const upvotePost = useCallback((communityId: string, postId: string) => {
    touchedRef.current.add("communities");
    setCommunities((prev) =>
      prev.map((comm) => {
        if (comm.id === communityId) {
          return {
            ...comm,
            posts: comm.posts.map((p) => {
              if (p.id === postId) {
                const nextUpvoted = !p.hasUpvoted;
                return {
                  ...p,
                  hasUpvoted: nextUpvoted,
                  upvotes: nextUpvoted ? p.upvotes + 1 : p.upvotes - 1,
                };
              }
              return p;
            }),
          };
        }
        return comm;
      })
    );
  }, []);

  const createPost = useCallback(
    (communityId: string, title: string, content: string, tags: string[]) => {
      touchedRef.current.add("communities");
      const newPost = {
        id: `post_${Date.now()}`,
        author: {
          name: userRef.current?.name || "Student",
          avatar: userRef.current?.avatar || "",
          headline: (userRef.current as StudentProfile)?.headline || "",
        },
        title,
        content,
        timestamp: "Just now",
        upvotes: 1,
        hasUpvoted: true,
        commentCount: 0,
        tags,
      };

      setCommunities((prev) =>
        prev.map((comm) => {
          if (comm.id === communityId) {
            return {
              ...comm,
              activeDiscussions: comm.activeDiscussions + 1,
              posts: [newPost, ...comm.posts],
            };
          }
          return comm;
        })
      );

      success("Post published to community!");
    },
    [success]
  );

  const markNotificationAsRead = useCallback((id: string) => {
    touchedRef.current.add("notifications");
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
  }, []);

  const markAllNotificationsAsRead = useCallback(() => {
    touchedRef.current.add("notifications");
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    success("All notifications marked as read");
  }, [success]);

  const clearNotifications = useCallback(() => {
    touchedRef.current.add("notifications");
    setNotifications([]);
    info("Notifications cleared");
  }, [info]);

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const addProject = useCallback(
    (proj: Omit<Project, "id">) => {
      const newProject: Project = {
        ...proj,
        id: `proj_${Date.now()}`,
      };
      if (isStudentUserRef.current && userRef.current) {
        const current = (userRef.current as StudentProfile).projects ?? [];
        updateStudentProfile({ projects: [newProject, ...current] });
      } else {
        touchedRef.current.add("localProjects");
        setLocalProjects((prev) => [newProject, ...prev]);
      }
      success("Project added to profile!");
    },
    [success, updateStudentProfile]
  );

  const removeProject = useCallback(
    (projectId: string) => {
      if (isStudentUserRef.current && userRef.current) {
        const current = (userRef.current as StudentProfile).projects ?? [];
        updateStudentProfile({ projects: current.filter((p) => p.id !== projectId) });
      } else {
        touchedRef.current.add("localProjects");
        setLocalProjects((prev) => prev.filter((p) => p.id !== projectId));
      }
      info("Project removed from profile");
    },
    [info, updateStudentProfile]
  );

  // Recruiter Methods
  const addRecruiterInternship = useCallback(
    (
      internship: Omit<
        RecruiterInternship,
        "id" | "applicationsCount" | "shortlistedCount" | "viewsCount" | "postedDate" | "status"
      >
    ) => {
      const company = recruiterCompanyRef.current;
      const newId = `rec_intern_${Date.now()}`;
      const newListing: RecruiterInternship = {
        ...internship,
        id: newId,
        applicationsCount: 0,
        shortlistedCount: 0,
        viewsCount: 1,
        postedDate: new Date().toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        }),
        status: "Active",
      };

      touchedRef.current.add("recruiterInternships");
      touchedRef.current.add("internships");
      touchedRef.current.add("recruiterNotifications");
      setRecruiterInternships((prev) => [newListing, ...prev]);

      const newStudentInternship: Internship = {
        id: newId,
        title: internship.title,
        company: company.name,
        companyLogo: company.logo,
        companyDescription: company.description,
        location: internship.location,
        workType: internship.workType,
        stipend: internship.stipend,
        duration: internship.duration,
        deadline: internship.deadline,
        postedDate: "Just now",
        department: internship.department,
        requiredSkills: internship.requiredSkills,
        matchPercentage: 95,
        matchReasons: {
          matchingSkills: internship.requiredSkills.slice(0, 3),
          academicMatch: `Strong alignment with ${
            Array.isArray(internship.branchRequirements)
              ? internship.branchRequirements.join(", ")
              : internship.branchRequirements
          }`,
          projectSynergy: "High synergy with modern web and systems projects",
        },
        description: internship.description,
        responsibilities: internship.responsibilities,
        requirements: [
          Array.isArray(internship.degreeRequirements)
            ? internship.degreeRequirements.join(", ")
            : internship.degreeRequirements,
          Array.isArray(internship.branchRequirements)
            ? internship.branchRequirements.join(", ")
            : internship.branchRequirements,
          `Min CGPA: ${internship.minCgpa}`,
          internship.experienceRequirements || "Technical projects demonstration",
        ],
        perks: company.perks,
        applicantsCount: 0,
        featured: true,
      };
      setInternships((prev) => [newStudentInternship, ...prev]);

      const newNotif: RecruiterNotificationItem = {
        id: `rec_notif_${Date.now()}`,
        type: "internship",
        title: "New Internship Published",
        description: `"${internship.title}" is now active and live for students to apply.`,
        timestamp: "Just now",
        isRead: false,
        actionUrl: "/dashboard/recruiter/internships",
      };
      setRecruiterNotifications((prev) => [newNotif, ...prev]);

      success(`Internship "${internship.title}" published successfully!`);
    },
    [success]
  );

  const updateRecruiterInternshipStatus = useCallback(
    (id: string, status: RecruiterInternshipStatus) => {
      touchedRef.current.add("recruiterInternships");
      setRecruiterInternships((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status } : item))
      );
      success(`Internship status updated to ${status}`);
    },
    [success]
  );

  const updateRecruiterInternship = useCallback(
    (id: string, updates: Partial<RecruiterInternship>) => {
      touchedRef.current.add("recruiterInternships");
      setRecruiterInternships((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
      );
      success("Internship details updated");
    },
    [success]
  );

  const updateApplicantStatus = useCallback(
    (applicantId: string, status: ApplicationStatus) => {
      touchedRef.current.add("recruiterApplicants");
      setRecruiterApplicants((prev) =>
        prev.map((app) => (app.id === applicantId ? { ...app, status } : app))
      );
      success(`Candidate status updated to ${status}`);
    },
    [success]
  );

  const addApplicantNote = useCallback(
    (applicantId: string, note: string) => {
      touchedRef.current.add("recruiterApplicants");
      setRecruiterApplicants((prev) =>
        prev.map((app) => (app.id === applicantId ? { ...app, notes: note } : app))
      );
      success("Note added to candidate profile");
    },
    [success]
  );

  const toggleShortlistCandidate = useCallback(
    (studentId: string) => {
      touchedRef.current.add("recruiterStudents");
      setRecruiterStudents((prev) =>
        prev.map((cand) => {
          if (cand.id === studentId) {
            const nextVal = !cand.isShortlisted;
            if (nextVal) {
              success(`${cand.name} added to your shortlisted candidates`);
            } else {
              info(`${cand.name} removed from shortlist`);
            }
            return { ...cand, isShortlisted: nextVal };
          }
          return cand;
        })
      );
    },
    [info, success]
  );

  const sendRecruiterMessage = useCallback((conversationId: string, text: string) => {
    if (!text.trim()) return;
    touchedRef.current.add("recruiterConversations");

    const newMsg = {
      id: `msg_rec_${Date.now()}`,
      conversationId,
      senderId: "recruiter_01",
      senderName: "Barun",
      senderAvatar:
        "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80",
      content: text.trim(),
      timestamp: "Just now",
      isSelf: true,
    };

    setRecruiterConversations((prev) =>
      prev.map((conv) => {
        if (conv.id === conversationId) {
          return {
            ...conv,
            lastMessage: {
              text: text.trim(),
              timestamp: "Just now",
              isUnread: false,
            },
            messages: [...conv.messages, newMsg],
          };
        }
        return conv;
      })
    );

    if (!isDemo) return;
    const timer = setTimeout(() => {
      timersRef.current.delete(timer);
      const activeConv = recruiterConversationsRef.current.find((c) => c.id === conversationId);
      if (!activeConv) return;

      const replyMsg = {
        id: `msg_reply_c_${Date.now()}`,
        conversationId,
        senderId: activeConv.participant.id,
        senderName: activeConv.participant.name,
        senderAvatar: activeConv.participant.avatar,
        content: `Hi Barun! Thanks for the update. Looking forward to our next steps!`,
        timestamp: "Just now",
        isSelf: false,
      };

      setRecruiterConversations((currentConvs) =>
        currentConvs.map((conv) => {
          if (conv.id === conversationId) {
            return {
              ...conv,
              lastMessage: {
                text: replyMsg.content,
                timestamp: "Just now",
                isUnread: true,
              },
              messages: [...conv.messages, replyMsg],
            };
          }
          return conv;
        })
      );
    }, 1500);
    timersRef.current.add(timer);
  }, []);

  const startRecruiterConversation = useCallback(
    (candidate: {
      id: string;
      name: string;
      avatar: string;
      role: string;
      college: string;
    }): string => {
      const existing = recruiterConversationsRef.current.find(
        (c) => c.participant.id === candidate.id || c.participant.name === candidate.name
      );

      if (existing) {
        setActiveRecruiterConversationId(existing.id);
        return existing.id;
      }

      touchedRef.current.add("recruiterConversations");
      const newConvId = `rec_conv_${Date.now()}`;
      const newConv: Conversation = {
        id: newConvId,
        participant: {
          id: candidate.id,
          name: candidate.name,
          avatar: candidate.avatar,
          role: `${candidate.college} • ${candidate.role}`,
          companyOrCollege: candidate.college,
          isOnline: true,
          type: "peer",
        },
        lastMessage: {
          text: "Conversation started",
          timestamp: "Just now",
          isUnread: false,
        },
        messages: [
          {
            id: `msg_init_${Date.now()}`,
            conversationId: newConvId,
            senderId: "recruiter_01",
            senderName: "Barun",
            senderAvatar:
              "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80",
            content: `Hi ${candidate.name}! I noticed your impressive background on CommandSkill and wanted to reach out regarding our 2026 internship openings at Stripe.`,
            timestamp: "Just now",
            isSelf: true,
          },
        ],
      };

      setRecruiterConversations((prev) => [newConv, ...prev]);
      setActiveRecruiterConversationId(newConvId);
      return newConvId;
    },
    []
  );

  const updateCompanyProfile = useCallback(
    (updates: Partial<CompanyInfo>) => {
      touchedRef.current.add("recruiterCompany");
      setRecruiterCompany((prev) => ({ ...prev, ...updates }));
      success("Company profile updated successfully!");
    },
    [success]
  );

  const markRecruiterNotificationAsRead = useCallback((id: string) => {
    touchedRef.current.add("recruiterNotifications");
    setRecruiterNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
  }, []);

  const markAllRecruiterNotificationsAsRead = useCallback(() => {
    touchedRef.current.add("recruiterNotifications");
    setRecruiterNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    success("All recruiter notifications marked as read");
  }, [success]);

  const unreadRecruiterNotificationsCount = useMemo(
    () => recruiterNotifications.filter((n) => !n.isRead).length,
    [recruiterNotifications]
  );

  const scheduleInterview = useCallback(
    (data: Omit<RecruiterInterview, "id" | "createdAt" | "status">) => {
      touchedRef.current.add("recruiterInterviews");
      touchedRef.current.add("recruiterApplicants");
      touchedRef.current.add("recruiterNotifications");
      touchedRef.current.add("notifications");

      const newInterview: RecruiterInterview = {
        ...data,
        id: `interview_${Date.now()}`,
        status: "Scheduled",
        createdAt: new Date().toISOString().split("T")[0],
      };

      setRecruiterInterviews((prev) => [newInterview, ...prev]);

      setRecruiterApplicants((prev) =>
        prev.map((app) =>
          app.studentId === data.candidateId ? { ...app, status: "Interview" } : app
        )
      );

      setRecruiterNotifications((prev) => [
        {
          id: `rec_notif_${Date.now()}`,
          type: "interview",
          title: "Interview Scheduled",
          description: `${data.type} round confirmed with ${data.candidateName} for ${data.date} at ${data.time}.`,
          timestamp: "Just now",
          isRead: false,
          actionUrl: "/dashboard/recruiter/interviews",
        },
        ...prev,
      ]);

      setNotifications((prev) => [
        {
          id: `notif_${Date.now()}`,
          type: "application",
          title: "Interview Invitation Received!",
          description: `Stripe has scheduled your ${data.type} interview for ${data.internshipTitle} on ${data.date} at ${data.time}.`,
          timestamp: "Just now",
          isRead: false,
          actionUrl: "/dashboard/applications",
        },
        ...prev,
      ]);

      success(`Interview successfully scheduled with ${data.candidateName}!`);
    },
    [success]
  );

  const rescheduleInterview = useCallback(
    (id: string, newDate: string, newTime: string) => {
      touchedRef.current.add("recruiterInterviews");
      setRecruiterInterviews((prev) =>
        prev.map((int) =>
          int.id === id ? { ...int, date: newDate, time: newTime, status: "Rescheduled" } : int
        )
      );
      success("Interview rescheduled successfully!");
    },
    [success]
  );

  const cancelInterview = useCallback(
    (id: string, reason?: string) => {
      touchedRef.current.add("recruiterInterviews");
      setRecruiterInterviews((prev) =>
        prev.map((int) =>
          int.id === id
            ? {
                ...int,
                status: "Cancelled",
                notes: reason
                  ? `${int.notes ? int.notes + " | " : ""}Cancelled: ${reason}`
                  : int.notes,
              }
            : int
        )
      );
      info("Interview has been marked as cancelled.");
    },
    [info]
  );

  const completeInterview = useCallback(
    (id: string, feedback?: string) => {
      touchedRef.current.add("recruiterInterviews");
      setRecruiterInterviews((prev) =>
        prev.map((int) =>
          int.id === id
            ? { ...int, status: "Completed", feedback: feedback || int.feedback }
            : int
        )
      );
      success("Interview marked as completed!");
    },
    [success]
  );

  const value = useMemo<DataContextType>(
    () => ({
      internships,
      savedInternshipIds,
      toggleSaveInternship,
      isInternshipSaved,
      applications,
      applyToInternship,
      updateApplicationStatus,
      hasAppliedToInternship,
      conversations,
      activeConversationId,
      setActiveConversationId,
      sendMessage,
      communities,
      toggleJoinCommunity,
      upvotePost,
      createPost,
      notifications,
      unreadNotificationsCount,
      markNotificationAsRead,
      markAllNotificationsAsRead,
      clearNotifications,
      projects,
      addProject,
      removeProject,
      recruiterInternships,
      addRecruiterInternship,
      updateRecruiterInternshipStatus,
      updateRecruiterInternship,
      recruiterApplicants,
      updateApplicantStatus,
      addApplicantNote,
      recruiterStudents,
      toggleShortlistCandidate,
      recruiterConversations,
      activeRecruiterConversationId,
      setActiveRecruiterConversationId,
      sendRecruiterMessage,
      startRecruiterConversation,
      recruiterCompany,
      updateCompanyProfile,
      recruiterNotifications,
      unreadRecruiterNotificationsCount,
      markRecruiterNotificationAsRead,
      markAllRecruiterNotificationsAsRead,
      recruiterInterviews,
      scheduleInterview,
      rescheduleInterview,
      cancelInterview,
      completeInterview,
    }),
    [
      internships,
      savedInternshipIds,
      toggleSaveInternship,
      isInternshipSaved,
      applications,
      applyToInternship,
      updateApplicationStatus,
      hasAppliedToInternship,
      conversations,
      activeConversationId,
      sendMessage,
      communities,
      toggleJoinCommunity,
      upvotePost,
      createPost,
      notifications,
      unreadNotificationsCount,
      markNotificationAsRead,
      markAllNotificationsAsRead,
      clearNotifications,
      projects,
      addProject,
      removeProject,
      recruiterInternships,
      addRecruiterInternship,
      updateRecruiterInternshipStatus,
      updateRecruiterInternship,
      recruiterApplicants,
      updateApplicantStatus,
      addApplicantNote,
      recruiterStudents,
      toggleShortlistCandidate,
      recruiterConversations,
      activeRecruiterConversationId,
      sendRecruiterMessage,
      startRecruiterConversation,
      recruiterCompany,
      updateCompanyProfile,
      recruiterNotifications,
      unreadRecruiterNotificationsCount,
      markRecruiterNotificationAsRead,
      markAllRecruiterNotificationsAsRead,
      recruiterInterviews,
      scheduleInterview,
      rescheduleInterview,
      cancelInterview,
      completeInterview,
    ]
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error("useData must be used within a DataProvider");
  }
  return context;
}
