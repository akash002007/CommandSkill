// Reserved IDs issued by ServerStore.getDemoUser. A role alone never selects demo mode.
const demoAccounts = new Set(["student_01", "recruiter_01", "college_01", "admin_01"]);

export function isDemoAccount(id?: string | null): boolean {
  return !!id && demoAccounts.has(id);
}
