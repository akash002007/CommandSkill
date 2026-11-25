import { redirect } from "next/navigation";

export default function CollegeDepartmentsRedirectPage() {
  redirect("/college/analytics?tab=departments");
}
