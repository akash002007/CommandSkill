import { NotificationItem, ConnectedAccount } from "@/types";
import { defaultStudentUser } from "@/data/mock-users";
import { getProfileStrength } from "@/lib/profile-strength";

const defaultProfileStrength = getProfileStrength(defaultStudentUser);

export const initialMockNotifications: NotificationItem[] = [
  {
    id: "notif_1",
    type: "application",
    title: "Interview Scheduled with Linear",
    description: "Your Technical Deep-Dive with Linear Frontend team is scheduled for Feb 24 at 10:00 AM PST.",
    timestamp: "2 hours ago",
    isRead: false,
    actionUrl: "/dashboard/applications",
  },
  {
    id: "notif_2",
    type: "message",
    title: "New Message from Barun (Stripe)",
    description: "Hi Alex! Your PulseFlow canvas project caught our engineering team's attention...",
    timestamp: "3 hours ago",
    isRead: false,
    actionUrl: "/dashboard/messages",
  },
  {
    id: "notif_3",
    type: "internship",
    title: "New 96% Match: Full-Stack Intern @ Razorpay",
    description: "A new internship matching your React, TypeScript, and Node.js skills was just posted.",
    timestamp: "1 day ago",
    isRead: true,
    actionUrl: "/dashboard/internships",
  },
  {
    id: "notif_4",
    type: "community",
    title: "Trending in Web Dev Hub",
    description: "Liam O'Connor's discussion on React Server Components reached 90+ upvotes.",
    timestamp: "2 days ago",
    isRead: true,
    actionUrl: "/dashboard/communities",
  },
  {
    id: "notif_5",
    type: "system",
    title:
      defaultProfileStrength === 100
        ? "Profile Strength: Complete"
        : `Profile Strength: ${defaultProfileStrength}%`,
    description:
      defaultProfileStrength === 100
        ? "Your student profile is complete and ready for top recruiter visibility."
        : "Complete your skills, resume, and proof-of-work projects to maximize profile visibility for recruiters.",
    timestamp: "3 days ago",
    isRead: true,
    actionUrl: "/dashboard/profile",
  },
];

export const mockConnectedAccounts: ConnectedAccount[] = [
  {
    id: "acc_github",
    platform: "github",
    name: "GitHub",
    description: "Sync your repositories, contributions graph, and top starred open-source projects.",
    icon: "Github",
    status: "coming_soon",
    metric: "Integration launching in Phase 2",
  },
  {
    id: "acc_leetcode",
    platform: "leetcode",
    name: "LeetCode",
    description: "Showcase your contest rating, problem-solving streaks, and badges to tech recruiters.",
    icon: "Code",
    status: "coming_soon",
    metric: "Integration launching in Phase 2",
  },
  {
    id: "acc_linkedin",
    platform: "linkedin",
    name: "LinkedIn",
    description: "Import verified education, recommendations, and professional experiences effortlessly.",
    icon: "Linkedin",
    status: "coming_soon",
    metric: "Integration launching in Phase 2",
  },
  {
    id: "acc_portfolio",
    platform: "portfolio",
    name: "Personal Portfolio / Website",
    description: "Link your custom portfolio site or blog to spotlight your creative craft.",
    icon: "Globe",
    status: "connected",
    username: "https://alexrivera.dev",
    metric: "Live & Linked",
  },
  {
    id: "acc_codeforces",
    platform: "codeforces",
    name: "Codeforces",
    description: "Highlight your competitive programming division rating and contest ranking.",
    icon: "Trophy",
    status: "coming_soon",
    metric: "Integration launching in Phase 2",
  },
  {
    id: "acc_kaggle",
    platform: "kaggle",
    name: "Kaggle",
    description: "Display your ML datasets, notebooks, and competition medals.",
    icon: "Database",
    status: "coming_soon",
    metric: "Integration launching in Phase 2",
  },
];
