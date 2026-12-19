import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Save,
  Sun,
  Moon,
  Mail,
  Calendar,
  Shield,
  Info,
} from "lucide-react";
import toast from "react-hot-toast";
import { userService } from "../services/userService";
import { getErrorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import Avatar from "../components/common/Avatar";
import Input from "../components/common/Input";
import Button from "../components/common/Button";
import { RoleBadge } from "../components/common/Badges";
import ErrorState from "../components/common/ErrorState";
import { Skeleton } from "../components/common/Skeleton";
import { formatDate } from "../utils/formatters";

const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must contain at least 2 characters")
    .max(50, "Name cannot exceed 50 characters"),
});

export default function Profile() {
  const { setUser } = useAuth();
  const { theme, setTheme } = useTheme();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: "" },
  });

  const loadProfile = async (signal) => {
    setLoading(true);
    setError("");
    try {
      const res = await userService.getProfile(signal);
      setProfile(res.user);
      reset({ name: res.user?.name || "" });
    } catch (err) {
      if (err?.code !== "ERR_CANCELED") {
        setError(getErrorMessage(err));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    userService
      .getProfile(controller.signal)
      .then((res) => {
        setProfile(res.user);
        reset({ name: res.user?.name || "" });
        setError("");
      })
      .catch((err) => {
        if (err?.code !== "ERR_CANCELED") {
          setError(getErrorMessage(err));
        }
      })
      .finally(() => {
        setLoading(false);
      });
    return () => controller.abort();
  }, [reset]);

  const onSubmit = async (values) => {
    try {
      const res = await userService.updateProfile({ name: values.name.trim() });
      setProfile(res.user);
      setUser(res.user);
      reset({ name: res.user.name });
      toast.success("Profile updated successfully");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto space-y-5">
        <Skeleton className="h-36 rounded-2xl" />
        <Skeleton className="h-56 rounded-2xl" />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="max-w-3xl mx-auto">
        <ErrorState
          message={error || "Failed to load profile"}
          onRetry={() => loadProfile()}
        />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Profile Settings
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Manage your account details and appearance preferences.
        </p>
      </div>

      {/* Overview Card */}
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row items-center sm:items-start gap-5">
        <Avatar name={profile.name} src={profile.avatar} size="xl" />
        <div className="flex-1 text-center sm:text-left min-w-0">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              {profile.name}
            </h2>
            <RoleBadge role={profile.role} />
            <span
              className={`px-2 py-0.5 text-xs font-medium rounded-full border ${
                profile.isActive
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60"
                  : "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400"
              }`}
            >
              {profile.isActive ? "Active" : "Inactive"}
            </span>
          </div>

          <div className="mt-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-5 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center justify-center sm:justify-start gap-1.5">
              <Mail className="w-3.5 h-3.5" />
              {profile.email}
            </span>
            <span className="inline-flex items-center justify-center sm:justify-start gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              Joined {formatDate(profile.createdAt)}
            </span>
          </div>
        </div>
      </div>

      {/* Editable Form */}
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-5"
        noValidate
      >
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Account Information
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Full name"
            required
            error={errors.name?.message}
            {...register("name")}
          />
          <Input
            label="Email address"
            value={profile.email}
            disabled
            helperText="Email cannot be changed via profile API."
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Role"
            value={profile.role.charAt(0).toUpperCase() + profile.role.slice(1)}
            icon={Shield}
            disabled
            helperText="Managed by organization administrators."
          />
          <Input
            label="Account status"
            value={profile.isActive ? "Active" : "Inactive"}
            disabled
          />
        </div>

        <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
          <Button
            type="submit"
            loading={isSubmitting}
            disabled={!isDirty}
          >
            <Save className="w-4 h-4" />
            Save changes
          </Button>
        </div>
      </form>

      {/* Theme Preference */}
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Appearance
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Choose your preferred workspace theme. Stored locally in your
            browser.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 max-w-sm">
          <button
            type="button"
            onClick={() => setTheme("light")}
            className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl border text-sm font-medium transition-all ${
              theme === "light"
                ? "border-indigo-500 bg-indigo-50 text-indigo-700 ring-2 ring-indigo-500/20"
                : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
          >
            <Sun className="w-4 h-4" />
            Light
          </button>
          <button
            type="button"
            onClick={() => setTheme("dark")}
            className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl border text-sm font-medium transition-all ${
              theme === "dark"
                ? "border-indigo-500 bg-indigo-950/60 text-indigo-300 ring-2 ring-indigo-500/20"
                : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
          >
            <Moon className="w-4 h-4" />
            Dark
          </button>
        </div>
      </div>

      {/* Honest Missing Backend Features Notice */}
      <div className="p-4 rounded-xl bg-slate-100/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 flex items-start gap-3">
        <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          The current backend profile API (<code>PATCH /api/v1/users/me</code>)
          only supports updating your display name. Password change and custom
          avatar upload endpoints are not implemented yet, so those controls are
          intentionally omitted.
        </p>
      </div>
    </div>
  );
}
