import { redirect } from "next/navigation";

export default async function DriveDetailIndexPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/dashboard/recruiter/drives/${encodeURIComponent(id)}/screening`);
}

