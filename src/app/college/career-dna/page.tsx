import { redirect } from "next/navigation";

export default function CollegeCareerDnaRedirectPage() {
  redirect("/college/analytics?tab=skills");
}
