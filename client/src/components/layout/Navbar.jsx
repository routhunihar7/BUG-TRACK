import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Menu,
  Search,
  Sun,
  Moon,
  ChevronRight,
  UserCircle,
  LogOut,
  ChevronDown,
} from "lucide-react";
import toast from "react-hot-toast";
import Avatar from "../common/Avatar";
import Dropdown from "../common/Dropdown";
import NotificationDropdown from "../notifications/NotificationDropdown";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";

const routeTitles = {
  "/dashboard": "Dashboard",
  "/projects": "Projects",
  "/bugs": "All Bugs",
  "/bugs/report": "Report Bug",
  "/kanban": "Kanban Board",
  "/my-bugs": "My Bugs",
  "/team": "Team Management",
  "/profile": "Profile",
};

function getBreadcrumbs(pathname) {
  if (routeTitles[pathname]) {
    return [{ label: routeTitles[pathname], to: pathname }];
  }
  if (pathname.startsWith("/bugs/")) {
    return [
      { label: "All Bugs", to: "/bugs" },
      { label: "Bug Details", to: pathname },
    ];
  }
  return [{ label: "Workspace", to: "/dashboard" }];
}

export default function Navbar({ onOpenMobileMenu }) {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");

  const breadcrumbs = getBreadcrumbs(location.pathname);

  const handleGlobalSearch = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      navigate("/bugs");
      return;
    }
    navigate(`/bugs?search=${encodeURIComponent(trimmed)}`);
  };

  const handleLogout = async () => {
    try {
      await logout();
      toast.success("Logged out successfully");
      navigate("/login");
    } catch {
      toast.error("Failed to log out");
    }
  };

  return (
    <header className="sticky top-0 z-10 h-16 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Breadcrumbs */}
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-1.5 text-sm min-w-0"
        >
          <Link
            to="/dashboard"
            className="text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors hidden sm:inline"
          >
            BugTrack
          </Link>
          {breadcrumbs.map((crumb, idx) => (
            <span key={crumb.to} className="flex items-center gap-1.5 min-w-0">
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 hidden sm:inline shrink-0" />
              {idx === breadcrumbs.length - 1 ? (
                <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {crumb.label}
                </span>
              ) : (
                <Link
                  to={crumb.to}
                  className="text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors truncate"
                >
                  {crumb.label}
                </Link>
              )}
            </span>
          ))}
        </nav>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Global Bug Search */}
        <form
          onSubmit={handleGlobalSearch}
          className="hidden md:flex items-center relative w-56 lg:w-72"
        >
          <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search bugs..."
            aria-label="Global bug search"
            className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all"
          />
        </form>

        {/* Theme Toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
          className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>

        {/* Notifications */}
        <NotificationDropdown />

        <div className="h-6 w-px bg-slate-200 dark:bg-slate-800 hidden sm:block" />

        {/* Profile Dropdown */}
        <Dropdown
          align="right"
          trigger={
            <div className="flex items-center gap-2.5 py-1 px-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer">
              <Avatar
                name={user?.name || "User"}
                src={user?.avatar}
                size="sm"
              />
              <div className="hidden sm:block text-left leading-tight max-w-[130px]">
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {user?.name}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 capitalize truncate">
                  {user?.role}
                </p>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
            </div>
          }
        >
          {({ close }) => (
            <div className="w-52">
              <div className="px-3.5 py-2.5 border-b border-slate-100 dark:border-slate-800">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {user?.name}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {user?.email}
                </p>
              </div>
              <div className="p-1.5 space-y-0.5">
                <Link
                  to="/profile"
                  onClick={close}
                  className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <UserCircle className="w-4 h-4 text-slate-400" />
                  Profile settings
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    close();
                    handleLogout();
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </div>
            </div>
          )}
        </Dropdown>
      </div>
    </header>
  );
}
