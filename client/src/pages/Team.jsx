import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Users,
  RefreshCw,
  UserCheck,
  UserX,
  Shield,
} from "lucide-react";
import toast from "react-hot-toast";
import { userService } from "../services/userService";
import { getErrorMessage, isCanceledError } from "../services/api";
import { useAuth } from "../context/AuthContext";
import Button from "../components/common/Button";
import SearchBar from "../components/common/SearchBar";
import Select from "../components/common/Select";
import FilterBar from "../components/common/FilterBar";
import DataTable from "../components/common/DataTable";
import Avatar from "../components/common/Avatar";
import { RoleBadge } from "../components/common/Badges";
import ConfirmationDialog from "../components/common/ConfirmationDialog";
import EmptyState from "../components/common/EmptyState";
import ErrorState from "../components/common/ErrorState";
import { TableSkeleton } from "../components/common/Skeleton";
import { ROLE_OPTIONS } from "../utils/constants";
import { formatDate } from "../utils/formatters";

export default function Team() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [pendingRoleChange, setPendingRoleChange] = useState(null);
  const [pendingStatusChange, setPendingStatusChange] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchUsers = useCallback(async (isRefresh = false, signal) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const res = await userService.getUsers(signal);
      setUsers(res.users || []);
    } catch (err) {
      if (!isCanceledError(err)) {
        setError(getErrorMessage(err));
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    userService
      .getUsers(controller.signal)
      .then((res) => {
        setUsers(res.users || []);
        setError("");
      })
      .catch((err) => {
        if (!isCanceledError(err)) {
          setError(getErrorMessage(err));
        }
      })
      .finally(() => {
        setLoading(false);
      });
    return () => controller.abort();
  }, []);

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      if (roleFilter && u.role !== roleFilter) return false;
      if (statusFilter === "active" && !u.isActive) return false;
      if (statusFilter === "inactive" && u.isActive) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const match =
          u.name?.toLowerCase().includes(q) ||
          u.email?.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [users, search, roleFilter, statusFilter]);

  const handleConfirmRoleChange = async () => {
    if (!pendingRoleChange) return;
    setActionLoading(true);
    try {
      const res = await userService.updateUserRole(
        pendingRoleChange.user._id,
        pendingRoleChange.newRole
      );
      setUsers((prev) =>
        prev.map((u) => (u._id === res.user._id ? res.user : u))
      );
      toast.success(
        `${pendingRoleChange.user.name}'s role updated to ${pendingRoleChange.newRole}`
      );
      setPendingRoleChange(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmStatusChange = async () => {
    if (!pendingStatusChange) return;
    setActionLoading(true);
    try {
      const res = await userService.updateUserStatus(
        pendingStatusChange.user._id,
        pendingStatusChange.nextActive
      );
      setUsers((prev) =>
        prev.map((u) => (u._id === res.user._id ? res.user : u))
      );
      toast.success(
        pendingStatusChange.nextActive
          ? `${pendingStatusChange.user.name} activated`
          : `${pendingStatusChange.user.name} deactivated`
      );
      setPendingStatusChange(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setActionLoading(false);
    }
  };

  const hasFilters = Boolean(search || roleFilter || statusFilter);

  const columns = [
    {
      key: "user",
      header: "Member",
      render: (u) => (
        <div className="flex items-center gap-3 min-w-[200px]">
          <Avatar name={u.name} src={u.avatar} size="sm" />
          <div className="min-w-0">
            <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">
              {u.name}
              {u._id === currentUser?._id && (
                <span className="ml-1.5 text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">
                  You
                </span>
              )}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {u.email}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "role",
      header: "Role",
      render: (u) => <RoleBadge role={u.role} />,
    },
    {
      key: "status",
      header: "Status",
      render: (u) => (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-medium rounded-full border ${
            u.isActive
              ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60"
              : "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700"
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              u.isActive ? "bg-emerald-500" : "bg-slate-400"
            }`}
          />
          {u.isActive ? "Active" : "Inactive"}
        </span>
      ),
    },
    {
      key: "createdAt",
      header: "Joined",
      render: (u) => (
        <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
          {formatDate(u.createdAt)}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (u) => {
        const isSelf = u._id === currentUser?._id;
        const isProtectedAdmin = u.role === "admin";
        if (isSelf || isProtectedAdmin) {
          return (
            <span className="inline-flex items-center gap-1 text-xs text-slate-400 dark:text-slate-500">
              <Shield className="w-3.5 h-3.5" />
              Protected
            </span>
          );
        }

        return (
          <div className="flex items-center gap-2">
            <select
              aria-label={`Change role for ${u.name}`}
              value={u.role}
              onChange={(e) => {
                const newRole = e.target.value;
                if (newRole !== u.role) {
                  setPendingRoleChange({ user: u, newRole });
                }
              }}
              className="text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            >
              {ROLE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <Button
              size="xs"
              variant={u.isActive ? "danger-outline" : "secondary"}
              onClick={() =>
                setPendingStatusChange({ user: u, nextActive: !u.isActive })
              }
            >
              {u.isActive ? (
                <>
                  <UserX className="w-3.5 h-3.5" />
                  Deactivate
                </>
              ) : (
                <>
                  <UserCheck className="w-3.5 h-3.5" />
                  Activate
                </>
              )}
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Team Management
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Manage user roles and account status across your BugTrack organization.
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => fetchUsers(true)}
          loading={refreshing}
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </Button>
      </div>

      {/* Filters */}
      <FilterBar
        hasActiveFilters={hasFilters}
        onClear={() => {
          setSearch("");
          setRoleFilter("");
          setStatusFilter("");
        }}
      >
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search name or email..."
          className="w-full sm:w-64"
        />
        <Select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          placeholder="All roles"
          options={ROLE_OPTIONS}
          containerClassName="w-full sm:w-40"
        />
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          placeholder="All statuses"
          options={[
            { value: "active", label: "Active" },
            { value: "inactive", label: "Inactive" },
          ]}
          containerClassName="w-full sm:w-40"
        />
      </FilterBar>

      {/* Summary Strip */}
      {!loading && !error && (
        <div className="flex flex-wrap gap-4 text-xs text-slate-500 dark:text-slate-400">
          <span>
            Showing <strong className="text-slate-800 dark:text-slate-200">{filteredUsers.length}</strong> of{" "}
            <strong className="text-slate-800 dark:text-slate-200">{users.length}</strong> users
          </span>
          <span>·</span>
          <span>Admins: {users.filter((u) => u.role === "admin").length}</span>
          <span>Developers: {users.filter((u) => u.role === "developer").length}</span>
          <span>Testers: {users.filter((u) => u.role === "tester").length}</span>
        </div>
      )}

      {/* Table */}
      {loading ? (
        <TableSkeleton rows={6} cols={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={() => fetchUsers(false)} />
      ) : (
        <DataTable
          columns={columns}
          data={filteredUsers}
          emptyState={
            <EmptyState
              icon={Users}
              title="No matching team members"
              description="Adjust your search or filters to see other users."
            />
          }
        />
      )}

      {/* Role Change Confirmation */}
      <ConfirmationDialog
        isOpen={Boolean(pendingRoleChange)}
        onClose={() => setPendingRoleChange(null)}
        onConfirm={handleConfirmRoleChange}
        title="Change user role?"
        message={`Change ${pendingRoleChange?.user?.name || ""}'s role from "${pendingRoleChange?.user?.role}" to "${pendingRoleChange?.newRole}"? Existing active bug assignments may prevent demoting developers.`}
        confirmLabel="Update role"
        variant={pendingRoleChange?.newRole === "admin" ? "warning" : "primary"}
        loading={actionLoading}
      />

      {/* Status Change Confirmation */}
      <ConfirmationDialog
        isOpen={Boolean(pendingStatusChange)}
        onClose={() => setPendingStatusChange(null)}
        onConfirm={handleConfirmStatusChange}
        title={
          pendingStatusChange?.nextActive
            ? "Activate account?"
            : "Deactivate account?"
        }
        message={
          pendingStatusChange?.nextActive
            ? `Re-enable sign-in access for ${pendingStatusChange?.user?.name || ""}?`
            : `Deactivating ${pendingStatusChange?.user?.name || ""} will immediately block their access. Developers with active bugs cannot be deactivated until bugs are reassigned.`
        }
        confirmLabel={
          pendingStatusChange?.nextActive ? "Activate" : "Deactivate"
        }
        variant={pendingStatusChange?.nextActive ? "success" : "danger"}
        loading={actionLoading}
      />
    </div>
  );
}
