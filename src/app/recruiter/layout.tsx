import React from "react";
import Link from "next/link";
import { Building2, Briefcase, Users } from "lucide-react";

export default function RecruiterLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-slate-50 dark:bg-slate-900">
      <header className="md:hidden flex items-center justify-between gap-3 px-4 py-3 bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
        <Link href="/recruiter/dashboard" className="text-base font-bold flex items-center gap-2 min-w-0">
          <Building2 className="w-5 h-5 text-blue-600 shrink-0" />
          <span className="truncate">Recruiter Hub</span>
        </Link>
        <Link
          href="/dashboard/recruiter"
          className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline shrink-0"
        >
          Workspace &rarr;
        </Link>
      </header>
      <aside className="hidden md:flex w-64 shrink-0 bg-white dark:bg-slate-950 border-r border-slate-200 dark:border-slate-800 flex-col">
        <div className="p-6 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Building2 className="w-6 h-6 text-blue-600" />
            Recruiter Hub
          </h2>
        </div>
        <nav className="flex-1 p-4 space-y-2">
          <Link href="/recruiter/dashboard" className="flex items-center gap-3 px-4 py-2 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 rounded-lg">
            <Briefcase className="w-5 h-5" />
            Applications
          </Link>
          <Link href="/dashboard/recruiter/internships" className="flex items-center gap-3 px-4 py-2 text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-900 rounded-lg">
            <Users className="w-5 h-5" />
            My Internships
          </Link>
        </nav>
      </aside>
      <main className="flex-1 min-w-0 overflow-auto">
        {children}
      </main>
    </div>
  );
}
