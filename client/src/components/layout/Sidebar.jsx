import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  FolderKanban,
  Bug,
  PlusCircle,
  Columns3,
  UserCheck,
  Users,
  UserCircle,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import Logo from "../common/Logo";
import { useAuth } from "../../context/AuthContext";

export default function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const navItems = [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/projects", label: "Projects", icon: FolderKanban },
    { to: "/bugs", label: "All Bugs", icon: Bug },
    { to: "/bugs/report", label: "Report Bug", icon: PlusCircle },
    { to: "/kanban", label: "Kanban Board", icon: Columns3 },
    { to: "/my-bugs", label: "My Bugs", icon: UserCheck },
    ...(isAdmin ? [{ to: "/team", label: "Team Management", icon: Users }] : []),
    { to: "/profile", label: "Profile", icon: UserCircle },
  ];

  const handleLogout = async () => {
    try {
      await logout();
      toast.success("Logged out successfully");
      navigate("/login");
    } catch {
      toast.error("Failed to log out");
    }
  };

  const renderLinks = (isCollapsed = false) => (
    <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/bugs"}
            onClick={onCloseMobile}
            title={isCollapsed ? item.label : undefined}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                isActive
                  ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 shadow-xs"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100"
              } ${isCollapsed ? "justify-center px-2" : ""}`
            }
          >
            <Icon className="w-[18px] h-[18px] shrink-0" />
            {!isCollapsed && <span className="truncate">{item.label}</span>}
          </NavLink>
        );
      })}
    </nav>
  );

  const renderFooter = (isCollapsed = false) => (
    <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-1">
      {!isCollapsed && user && (
        <div className="px-3 py-2 mb-1 rounded-xl bg-slate-50 dark:bg-slate-800/50">
          <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
            {user.name}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 capitalize">
            {user.role} account
          </p>
        </div>
      )}
      <button
        type="button"
        onClick={handleLogout}
        title={isCollapsed ? "Logout" : undefined}
        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-950/40 dark:hover:text-red-400 transition-colors ${
          isCollapsed ? "justify-center px-2" : ""
        }`}
      >
        <LogOut className="w-[18px] h-[18px] shrink-0" />
        {!isCollapsed && <span>Logout</span>}
      </button>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 h-screen sticky top-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 transition-all duration-200 z-20 ${
          collapsed ? "w-[74px]" : "w-64"
        }`}
      >
        <div
          className={`h-16 flex items-center border-b border-slate-200 dark:border-slate-800 ${
            collapsed ? "justify-center px-2" : "justify-between px-4"
          }`}
        >
          <NavLink to="/dashboard" className="min-w-0">
            <Logo collapsed={collapsed} />
          </NavLink>
          {!collapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Collapse sidebar"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        {collapsed && (
          <div className="px-3 pt-3 flex justify-center">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
              className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          </div>
        )}

        {renderLinks(collapsed)}
        {renderFooter(collapsed)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col shadow-2xl animate-fade-in">
            <div className="h-16 flex items-center justify-between px-4 border-b border-slate-200 dark:border-slate-800">
              <NavLink to="/dashboard" onClick={onCloseMobile}>
                <Logo />
              </NavLink>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation menu"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderLinks(false)}
            {renderFooter(false)}
          </aside>
        </div>
      )}
    </>
  );
}
