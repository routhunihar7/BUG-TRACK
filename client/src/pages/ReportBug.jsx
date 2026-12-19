import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, AlertCircle, ImageOff, Send } from "lucide-react";
import toast from "react-hot-toast";
import { projectService } from "../services/projectService";
import { bugService } from "../services/bugService";
import { getErrorMessage } from "../services/api";
import Input from "../components/common/Input";
import Textarea from "../components/common/Textarea";
import Select from "../components/common/Select";
import Button from "../components/common/Button";
import EmptyState from "../components/common/EmptyState";
import { SEVERITY_OPTIONS, PRIORITY_OPTIONS } from "../utils/constants";
import { fromInputDateToISO } from "../utils/formatters";
import { FolderKanban } from "lucide-react";

const reportBugSchema = z.object({
  project: z.string().min(1, "Please select a project"),
  title: z
    .string()
    .trim()
    .min(5, "Title must contain at least 5 characters")
    .max(150, "Title cannot exceed 150 characters"),
  description: z
    .string()
    .trim()
    .min(1, "Description is required")
    .max(5000, "Description cannot exceed 5000 characters"),
  severity: z.enum(["critical", "high", "medium", "low"]),
  priority: z.enum(["P0", "P1", "P2", "P3"]),
  stepsToReproduce: z.string().max(5000).optional(),
  expectedResult: z.string().max(2000).optional(),
  actualResult: z.string().max(2000).optional(),
  environment: z.string().max(500, "Maximum 500 characters").optional(),
  dueDate: z.string().optional(),
});

export default function ReportBug() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [apiError, setApiError] = useState("");

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(reportBugSchema),
    defaultValues: {
      project: "",
      title: "",
      description: "",
      severity: "medium",
      priority: "P2",
      stepsToReproduce: "",
      expectedResult: "",
      actualResult: "",
      environment: "",
      dueDate: "",
    },
  });

  useEffect(() => {
    const controller = new AbortController();
    projectService
      .getProjects(controller.signal)
      .then((res) => {
        const active = (res.projects || []).filter((p) => p.status === "active");
        setProjects(active);
        if (active.length === 1) {
          setValue("project", active[0]._id);
        }
      })
      .catch((err) => {
        const msg = getErrorMessage(err);
        if (msg) setApiError(msg);
      })
      .finally(() => setLoadingProjects(false));
    return () => controller.abort();
  }, [setValue]);

  const onSubmit = async (values) => {
    setApiError("");
    try {
      const payload = {
        project: values.project,
        title: values.title,
        description: values.description,
        severity: values.severity,
        priority: values.priority,
        ...(values.stepsToReproduce?.trim()
          ? { stepsToReproduce: values.stepsToReproduce.trim() }
          : {}),
        ...(values.expectedResult?.trim()
          ? { expectedResult: values.expectedResult.trim() }
          : {}),
        ...(values.actualResult?.trim()
          ? { actualResult: values.actualResult.trim() }
          : {}),
        ...(values.environment?.trim()
          ? { environment: values.environment.trim() }
          : {}),
        ...(values.dueDate
          ? { dueDate: fromInputDateToISO(values.dueDate) }
          : {}),
      };

      const res = await bugService.createBug(payload);
      toast.success("Bug reported successfully!");
      navigate(`/bugs/${res.bug._id}`);
    } catch (err) {
      setApiError(getErrorMessage(err));
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <div>
        <Link
          to="/bugs"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to All Bugs
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Report a Bug
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Provide clear reproduction details so developers can triage and fix the
          issue quickly.
        </p>
      </div>

      {!loadingProjects && projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No active projects available"
          description="Bugs can only be reported inside active projects you belong to. Ask an admin to add you to an active project."
          action={
            <Button variant="secondary" onClick={() => navigate("/projects")}>
              Go to Projects
            </Button>
          }
        />
      ) : (
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6"
          noValidate
        >
          {apiError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-sm text-red-700 dark:text-red-300"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{apiError}</span>
            </div>
          )}

          {/* Core Info */}
          <div className="space-y-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 pb-2 border-b border-slate-100 dark:border-slate-800">
              Core Information
            </h2>

            <Input
              label="Bug title"
              placeholder="Concise summary of the defect (e.g., Checkout fails on expired card)"
              required
              error={errors.title?.message}
              {...register("title")}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Select
                label="Project"
                required
                placeholder={loadingProjects ? "Loading..." : "Select project"}
                options={projects.map((p) => ({
                  value: p._id,
                  label: `${p.key} — ${p.name}`,
                }))}
                error={errors.project?.message}
                disabled={loadingProjects}
                containerClassName="sm:col-span-2 lg:col-span-2"
                {...register("project")}
              />
              <Select
                label="Severity"
                options={SEVERITY_OPTIONS}
                error={errors.severity?.message}
                {...register("severity")}
              />
              <Select
                label="Priority"
                options={PRIORITY_OPTIONS}
                error={errors.priority?.message}
                {...register("priority")}
              />
            </div>

            <Textarea
              label="Description"
              placeholder="Describe what happened and its impact..."
              rows={4}
              required
              error={errors.description?.message}
              {...register("description")}
            />
          </div>

          {/* Reproduction Details */}
          <div className="space-y-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 pb-2 border-b border-slate-100 dark:border-slate-800">
              Reproduction & Environment
            </h2>

            <Textarea
              label="Steps to reproduce"
              placeholder={"1. Navigate to ...\n2. Click ...\n3. Observe ..."}
              rows={4}
              error={errors.stepsToReproduce?.message}
              {...register("stepsToReproduce")}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Textarea
                label="Expected result"
                placeholder="What should happen?"
                rows={3}
                error={errors.expectedResult?.message}
                {...register("expectedResult")}
              />
              <Textarea
                label="Actual result"
                placeholder="What actually happened?"
                rows={3}
                error={errors.actualResult?.message}
                {...register("actualResult")}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Environment"
                placeholder="e.g., Chrome 131 · Windows 11 · Staging"
                error={errors.environment?.message}
                {...register("environment")}
              />
              <Input
                label="Target due date"
                type="date"
                error={errors.dueDate?.message}
                {...register("dueDate")}
              />
            </div>
          </div>

          {/* Attachments Backend Notice */}
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-4 bg-slate-50/70 dark:bg-slate-800/30 flex items-start gap-3">
            <div className="p-2 rounded-lg bg-slate-200/70 dark:bg-slate-800 text-slate-500 dark:text-slate-400 shrink-0">
              <ImageOff className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Screenshot uploads are currently unavailable
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                The existing BugTrack backend schema supports attachments, but
                file upload routes (Multer / cloud storage) are not yet
                implemented on the server.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <Button
              variant="secondary"
              onClick={() => navigate("/bugs")}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              <Send className="w-4 h-4" />
              Submit Bug Report
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
