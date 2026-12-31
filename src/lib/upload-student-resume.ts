export async function uploadStudentResume(file: File) {
  const data = new FormData();
  data.append("file", file);
  const response = await fetch("/api/resume/upload", { method: "POST", body: data });
  const result = await response.json();
  if (!response.ok || !result.record?.id) {
    throw new Error(result.error || "Resume upload failed. Please try again.");
  }
  return {
    fileName: file.name,
    fileSize: result.record.fileSize as string,
    uploadedAt: new Date(result.record.uploadedAt).toLocaleDateString(),
    url: "/dashboard/documents?document=" + encodeURIComponent(result.record.id),
  };
}
