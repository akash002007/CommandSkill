import { redirect } from "next/navigation";

export default function CollegeRecruitersRedirectPage() {
  redirect("/college/analytics?tab=companies");
}
