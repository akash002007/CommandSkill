import { BriefcaseBusiness, Check, ClipboardList, Fingerprint, LayoutGrid, UsersRound } from "lucide-react";

const pipeline = [
  { company: "Linear", role: "Engineering intern", initials: "L", status: "Interview", color: "text-blue-700 dark:text-blue-400 bg-blue-500/10" },
  { company: "Swiggy", role: "Frontend intern", initials: "S", status: "Selected", color: "text-emerald-700 dark:text-emerald-400 bg-emerald-500/10" },
];

export function ProductPreview() {
  return (
    <figure aria-label="Example student workspace" className="min-w-0 w-full max-w-2xl mx-auto lg:max-w-none">
      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xl shadow-slate-900/[0.06] dark:shadow-black/30">
        <div className="flex min-h-12 items-center justify-between gap-3 border-b border-border px-3.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-2">
            <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-blue-600 text-[10px] font-extrabold text-white">CS</span>
            <span className="truncate text-xs font-semibold text-foreground sm:text-sm">Student workspace</span>
          </div>
          <span className="shrink-0 text-[11px] font-medium text-muted-foreground">Sample preview</span>
        </div>

        <div className="flex min-w-0">
          <div aria-hidden="true" className="hidden w-12 shrink-0 flex-col items-center gap-3 border-r border-border bg-muted/30 py-4 sm:flex lg:hidden min-[1120px]:flex">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-blue-500/10 text-blue-700 dark:text-blue-400"><LayoutGrid className="h-4 w-4" /></span>
            <BriefcaseBusiness className="h-4 w-4 text-muted-foreground" />
            <ClipboardList className="h-4 w-4 text-muted-foreground" />
            <UsersRound className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="min-w-0 flex-1 space-y-3 bg-background/65 p-3.5 sm:p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">Dashboard</p>
                <h2 className="mt-1 text-lg font-bold leading-tight tracking-tight text-foreground sm:text-xl">Welcome, Alex</h2>
              </div>
              <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-xs font-semibold text-foreground">AR</span>
            </div>

            <div className="rounded-lg border border-border bg-card p-3.5 sm:p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400">
                    <Fingerprint aria-hidden="true" className="h-4 w-4 shrink-0" /> Career DNA
                  </div>
                  <p className="mt-2 text-sm font-semibold text-foreground">Full-stack development</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Demonstrated strength</p>
                </div>
                <div className="shrink-0 text-right">
                  <span className="text-3xl font-bold leading-none tracking-tight text-foreground tabular-nums">84<span className="text-xs font-medium text-muted-foreground"> / 100</span></span>
                  <p className="mt-1 text-[11px] text-muted-foreground">Career Score</p>
                </div>
              </div>
              <div role="meter" aria-label="Example career score" aria-valuemin={0} aria-valuemax={100} aria-valuenow={84} className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
                <div className="h-full w-[84%] rounded-full bg-blue-600 dark:bg-blue-400" />
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {["React", "TypeScript", "Next.js"].map(skill => <span key={skill} className="inline-flex items-center gap-1 rounded border border-border bg-muted/50 px-2 py-1 text-[11px] font-medium text-muted-foreground"><Check aria-hidden="true" className="h-3 w-3 shrink-0 text-emerald-600 dark:text-emerald-400" />{skill}</span>)}
              </div>
            </div>

            <div className="grid min-w-0 gap-3 sm:grid-cols-2">
            <div className="min-w-0 rounded-lg border border-border bg-card p-3.5 sm:p-4">
              <p className="mb-3 text-xs font-semibold text-muted-foreground">Recommended internship</p>
              <div className="flex flex-wrap items-start gap-2.5">
                <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-sm font-bold text-white dark:bg-slate-700">L</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold leading-tight text-foreground">Frontend engineering intern</p>
                  <p className="mt-1 text-xs text-muted-foreground">Linear &middot; Remote</p>
                </div>
                <div className="basis-full"><span className="inline-flex whitespace-nowrap rounded-md bg-emerald-500/10 px-2 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">96% match</span></div>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-card">
              <div className="flex items-center justify-between gap-2 px-3.5 py-3 sm:px-4">
                <p className="text-xs font-semibold text-foreground">Applications</p>
                <span className="text-[11px] text-muted-foreground">5 active</span>
              </div>
              <ul className="divide-y divide-border border-t border-border">
                {pipeline.map(item => (
                  <li key={item.company} className="flex items-center gap-2 px-3 py-2.5">
                    <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-muted text-[11px] font-semibold text-foreground">{item.initials}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-foreground">{item.company}</p>
                      <p className="mt-0.5 text-[11px] leading-tight text-muted-foreground">{item.role}</p>
                    </div>
                    <span className={`shrink-0 rounded-md px-2 py-1 text-[11px] font-medium ${item.color}`}>{item.status}</span>
                  </li>
                ))}
              </ul>
            </div>
            </div>
          </div>
        </div>
      </div>
    </figure>
  );
}
