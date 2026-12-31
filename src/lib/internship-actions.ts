import { isDemoWorkspace } from "./workspace-scope";
import { localSavedInternships, localAppliedInternships } from "./supabase/mock-data";

const demo = { localSavedInternships, localAppliedInternships };
const live = new Map<string, typeof demo>();

export function internshipActions(studentId: string) {
  if (isDemoWorkspace()) return demo;
  let actions = live.get(studentId);
  if (!actions) {
    actions = { localSavedInternships: new Set(), localAppliedInternships: new Set() };
    live.set(studentId, actions);
  }
  return actions;
}
