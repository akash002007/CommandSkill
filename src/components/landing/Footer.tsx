import { UIHubFooter } from "@/components/ui/ui-hub-footer";

const columns = [
  {
    label: "Platform",
    links: [
      { label: "Career DNA", href: "#career-dna-hero" },
      { label: "Internships", href: "/#internships" },
      { label: "Communities", href: "/#communities" },
      { label: "Career paths", href: "/#career" },
    ],
  },
  {
    label: "Students",
    links: [
      { label: "Application tracker", href: "/dashboard/applications" },
      { label: "Student profile", href: "/dashboard/profile" },
      { label: "Create an account", href: "/signup" },
      { label: "Sign in", href: "/login" },
    ],
  },
  {
    label: "For teams",
    links: [
      { label: "Recruiter registration", href: "/signup?role=recruiter" },
      { label: "Recruiter sign in", href: "/login?role=recruiter" },
      { label: "College portal", href: "/login?role=college" },
    ],
  },
];

export function Footer() {
  return (
    <UIHubFooter
      brand="CommandSkill"
      brandInitials="CS"
      pitch="Build an evidence-backed career profile, find internships and connect with other student builders."
      wordmark="CommandSkill"
      copyright={`© ${new Date().getFullYear()} CommandSkill. All rights reserved.`}
      columns={columns}
    />
  );
}
