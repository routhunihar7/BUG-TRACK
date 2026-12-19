import { Link } from "react-router-dom";
import { ShieldAlert, ArrowLeft } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import Loader from "../components/common/Loader";

export default function RoleProtectedRoute({ roles = [], children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <Loader fullScreen label="Checking permissions..." />;
  }

  if (!user || !roles.includes(user.role)) {
    return (
      <div className="max-w-lg mx-auto my-16 p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center shadow-xs">
        <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto mb-4">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
          Access restricted
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
          You don't have permission to view this page. Contact an administrator
          if you believe this is a mistake.
        </p>
        <Link
          to="/dashboard"
          className="mt-6 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>
      </div>
    );
  }

  return children;
}
