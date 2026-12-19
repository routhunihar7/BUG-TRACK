import { Link } from "react-router-dom";
import {
  ArrowRight,
  Bug,
  CheckCircle2,
  Columns3,
  BarChart3,
  ShieldCheck,
  Users,
  Bell,
  Sun,
  Moon,
  GitBranch,
  Clock,
  Search,
} from "lucide-react";
import Logo from "../components/common/Logo";
import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";

const features = [
  {
    icon: Bug,
    title: "Structured Bug Reporting",
    description:
      "Capture reproduction steps, expected vs. actual behavior, environment details, severity, priority, and due dates in one clean workflow.",
  },
  {
    icon: Columns3,
    title: "Role-Aware Kanban Board",
    description:
      "Drag issues across Open, In Progress, Resolved, Closed, and Reopened columns with strict backend lifecycle enforcement.",
  },
  {
    icon: BarChart3,
    title: "Live Workspace Analytics",
    description:
      "Monitor resolution rates, 7-day reporting trends, severity breakdowns, and active developer workloads directly from MongoDB.",
  },
  {
    icon: ShieldCheck,
    title: "Role-Based Access Control",
    description:
      "Dedicated workflows for Admins, Developers, and Testers backed by HTTP-only JWT cookies and project-level permissions.",
  },
  {
    icon: Users,
    title: "Project & Team Collaboration",
    description:
      "Organize issues into keyed projects, manage member access, discuss fixes in threaded comments, and audit every change.",
  },
  {
    icon: Bell,
    title: "In-App Notifications",
    description:
      "Stay updated when bugs are assigned, statuses transition, critical issues are reported, or teammates comment.",
  },
];

const lifecycleSteps = [
  {
    step: "01",
    title: "Open",
    actor: "Tester / Dev / Admin",
    desc: "Issue is logged with severity, priority, and reproduction details.",
    color: "bg-indigo-600",
  },
  {
    step: "02",
    title: "In Progress",
    actor: "Assigned Dev / Admin",
    desc: "Assigned engineer investigates and actively implements the fix.",
    color: "bg-amber-500",
  },
  {
    step: "03",
    title: "Resolved",
    actor: "Assigned Dev / Admin",
    desc: "Fix is complete and ready for QA verification with timestamp.",
    color: "bg-emerald-600",
  },
  {
    step: "04",
    title: "Closed / Reopened",
    actor: "Tester / Admin",
    desc: "QA verifies resolution to close, or reopens if the issue persists.",
    color: "bg-slate-600",
  },
];

export default function Landing() {
  const { isDark, toggleTheme } = useTheme();
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-slate-950/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/">
            <Logo />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#features" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
              Features
            </a>
            <a href="#lifecycle" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
              Workflow
            </a>
            <a href="#collaboration" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
              Collaboration
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-colors"
              >
                Go to Dashboard
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3.5 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium shadow-sm shadow-indigo-500/20 transition-colors"
                >
                  Get Started
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-16 pb-20 sm:pt-24 sm:pb-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/70 dark:border-indigo-800/60 text-indigo-700 dark:text-indigo-300 text-xs font-semibold mb-6">
              <GitBranch className="w-3.5 h-3.5" />
              Built for modern engineering & QA teams
            </span>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900 dark:text-white leading-[1.12]">
              Report. Track.{" "}
              <span className="text-indigo-600 dark:text-indigo-400">
                Resolve.
              </span>
            </h1>

            <p className="mt-5 text-base sm:text-lg text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl mx-auto">
              BugTrack is a fast, disciplined bug tracking workspace where
              testers, developers, and admins collaborate through structured
              triage, enforced issue lifecycles, Kanban workflows, and real-time
              analytics.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                to={isAuthenticated ? "/dashboard" : "/register"}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-md shadow-indigo-500/20 transition-all"
              >
                {isAuthenticated ? "Open Workspace" : "Get Started Free"}
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/login"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm transition-all"
              >
                Sign in to BugTrack
              </Link>
            </div>
          </div>

          {/* Interactive-style Workspace Preview */}
          <div className="mt-14 max-w-5xl mx-auto">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden">
              <div className="h-11 px-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-400" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                  <span className="ml-3 text-xs font-medium text-slate-500 dark:text-slate-400">
                    BugTrack Workspace · Dashboard Preview
                  </span>
                </div>
                <div className="hidden sm:flex items-center gap-2 px-2.5 py-1 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-400">
                  <Search className="w-3 h-3" />
                  Search issues...
                </div>
              </div>

              <div className="p-5 sm:p-6 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 bg-slate-50/50 dark:bg-slate-950/40">
                {[
                  { label: "Status Flow", value: "5 Stages", note: "Enforced lifecycle", color: "text-indigo-600 dark:text-indigo-400" },
                  { label: "Role Controls", value: "3 Roles", note: "Admin · Dev · Tester", color: "text-violet-600 dark:text-violet-400" },
                  { label: "Issue Tracking", value: "P0 – P3", note: "Severity & priority", color: "text-amber-600 dark:text-amber-400" },
                  { label: "Audit History", value: "100%", note: "Every change logged", color: "text-emerald-600 dark:text-emerald-400" },
                ].map((card) => (
                  <div
                    key={card.label}
                    className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                  >
                    <p className="text-[11px] uppercase tracking-wide font-medium text-slate-500 dark:text-slate-400">
                      {card.label}
                    </p>
                    <p className={`text-xl font-bold mt-1 ${card.color}`}>
                      {card.value}
                    </p>
                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                      {card.note}
                    </p>
                  </div>
                ))}
              </div>

              <div className="p-5 sm:p-6 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  {
                    col: "Open",
                    dot: "bg-indigo-500",
                    items: [
                      { key: "WEB-14", title: "Login redirect loop on expired cookie", sev: "Critical" },
                      { key: "API-09", title: "Pagination edge case on empty filter", sev: "Low" },
                    ],
                  },
                  {
                    col: "In Progress",
                    dot: "bg-amber-500",
                    items: [
                      { key: "APP-21", title: "Kanban drop handler mobile scroll lock", sev: "High" },
                      { key: "API-12", title: "Validate dueDate timezone conversion", sev: "Medium" },
                    ],
                  },
                  {
                    col: "Resolved",
                    dot: "bg-emerald-500",
                    items: [
                      { key: "WEB-08", title: "Dark mode contrast on filter dropdowns", sev: "Medium" },
                      { key: "SEC-03", title: "Strict CSRF origin check on mutations", sev: "Critical" },
                    ],
                  },
                ].map((column) => (
                  <div
                    key={column.col}
                    className="rounded-xl bg-slate-50 dark:bg-slate-800/40 p-3.5 border border-slate-200/70 dark:border-slate-800"
                  >
                    <div className="flex items-center gap-2 mb-3">
                      <span className={`w-2 h-2 rounded-full ${column.dot}`} />
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                        {column.col}
                      </span>
                    </div>
                    <div className="space-y-2.5">
                      {column.items.map((item) => (
                        <div
                          key={item.key}
                          className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 shadow-2xs"
                        >
                          <p className="text-[11px] font-mono font-medium text-indigo-600 dark:text-indigo-400">
                            {item.key}
                          </p>
                          <p className="text-xs font-medium text-slate-800 dark:text-slate-200 mt-1">
                            {item.title}
                          </p>
                          <span className="inline-block mt-2 text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                            {item.sev}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <div className="px-6 py-2.5 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 text-center">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Illustrative workspace preview — sign in to view your live MongoDB projects, bugs, and analytics.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 border-t border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Platform Capabilities
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Everything your team needs to ship fewer bugs
            </h2>
            <p className="mt-3 text-slate-600 dark:text-slate-400 text-sm sm:text-base">
              Purpose-built tools without clutter—designed for speed, clarity,
              and reliable accountability across every sprint.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="p-6 rounded-2xl bg-slate-50/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700/80 transition-colors"
                >
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bug Lifecycle */}
      <section id="lifecycle" className="py-20 border-t border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Issue Lifecycle
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Disciplined transitions from report to verification
            </h2>
            <p className="mt-3 text-slate-600 dark:text-slate-400 text-sm sm:text-base">
              Every state transition is validated server-side so bugs never skip
              QA verification or move without an assigned developer.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {lifecycleSteps.map((item) => (
              <div
                key={item.step}
                className="relative p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
              >
                <div className="flex items-center justify-between mb-4">
                  <span
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold text-white ${item.color}`}
                  >
                    {item.step}
                  </span>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {item.actor}
                  </span>
                </div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Collaboration Section */}
      <section
        id="collaboration"
        className="py-20 border-t border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900/40"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Team Collaboration
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Clear ownership across Admins, Developers, and Testers
            </h2>
            <p className="mt-4 text-slate-600 dark:text-slate-400 text-sm sm:text-base leading-relaxed">
              Everyone sees the exact projects, bugs, comments, and actions
              relevant to their role—keeping triage calm and accountability
              obvious.
            </p>

            <ul className="mt-6 space-y-3">
              {[
                "Admins orchestrate projects, member access, assignments, and team roles.",
                "Developers focus on assigned queues, start/resolve issues, and share technical notes.",
                "Testers file detailed bug reports, verify fixes, and close or reopen issues.",
                "Chronological activity logs capture every edit, assignment, comment, and status change.",
              ].map((line) => (
                <li
                  key={line}
                  className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              {
                icon: ShieldCheck,
                title: "HTTP-Only Cookie Auth",
                desc: "JWT tokens stay out of browser storage with strict CSRF Origin checks.",
              },
              {
                icon: Clock,
                title: "Timestamped SLA Tracking",
                desc: "Track due dates, overdue backlogs, and resolution timestamps automatically.",
              },
              {
                icon: Users,
                title: "Project Isolation",
                desc: "Members only see issues inside projects they own or belong to.",
              },
              {
                icon: BarChart3,
                title: "Real Database Analytics",
                desc: "MongoDB aggregations drive every chart, trendline, and workload bar.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                >
                  <Icon className="w-5 h-5 text-indigo-600 dark:text-indigo-400 mb-3" />
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 border-t border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-slate-900 dark:bg-indigo-950/50 border border-slate-800 dark:border-indigo-800/50 px-6 py-12 sm:px-12 text-center shadow-xl">
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Ready to streamline your bug triage?
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-300 max-w-xl mx-auto">
              Create your tester account in seconds or sign in to access your
              team's projects, Kanban board, and live analytics dashboard.
            </p>
            <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                to={isAuthenticated ? "/dashboard" : "/register"}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-colors"
              >
                {isAuthenticated ? "Open Dashboard" : "Create Account"}
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/login"
                className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3 rounded-xl bg-white/10 hover:bg-white/15 text-white text-sm font-semibold transition-colors"
              >
                Sign In
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 py-8 bg-white dark:bg-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <Logo />
          <p className="text-xs text-slate-500 dark:text-slate-400">
            © {new Date().getFullYear()} BugTrack. Developer Bug Tracking System — Report. Track. Resolve.
          </p>
        </div>
      </footer>
    </div>
  );
}
