import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Modal from "../common/Modal";
import Input from "../common/Input";
import Textarea from "../common/Textarea";
import Select from "../common/Select";
import Button from "../common/Button";
import { SEVERITY_OPTIONS, PRIORITY_OPTIONS } from "../../utils/constants";
import { fromInputDateToISO, toInputDate } from "../../utils/formatters";

const editBugSchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, "Title must be at least 5 characters")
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

export default function BugEditModal({
  isOpen,
  onClose,
  bug,
  onSubmit,
  submitting = false,
}) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(editBugSchema),
  });

  useEffect(() => {
    if (isOpen && bug) {
      reset({
        title: bug.title || "",
        description: bug.description || "",
        severity: bug.severity || "medium",
        priority: bug.priority || "P2",
        stepsToReproduce: bug.stepsToReproduce || "",
        expectedResult: bug.expectedResult || "",
        actualResult: bug.actualResult || "",
        environment: bug.environment || "",
        dueDate: toInputDate(bug.dueDate),
      });
    }
  }, [isOpen, bug, reset]);

  const handleFormSubmit = (values) => {
    onSubmit({
      title: values.title,
      description: values.description,
      severity: values.severity,
      priority: values.priority,
      stepsToReproduce: values.stepsToReproduce || "",
      expectedResult: values.expectedResult || "",
      actualResult: values.actualResult || "",
      environment: values.environment || "",
      dueDate: fromInputDateToISO(values.dueDate),
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={submitting ? undefined : onClose}
      title="Edit Bug Details"
      description="Update the issue metadata and reproduction details."
      size="2xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="edit-bug-form" loading={submitting}>
            Save changes
          </Button>
        </>
      }
    >
      <form
        id="edit-bug-form"
        onSubmit={handleSubmit(handleFormSubmit)}
        className="space-y-4"
        noValidate
      >
        <Input
          label="Bug title"
          required
          error={errors.title?.message}
          {...register("title")}
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
          <Input
            label="Due date"
            type="date"
            error={errors.dueDate?.message}
            {...register("dueDate")}
          />
        </div>

        <Textarea
          label="Description"
          rows={4}
          required
          error={errors.description?.message}
          {...register("description")}
        />

        <Textarea
          label="Steps to reproduce"
          rows={3}
          error={errors.stepsToReproduce?.message}
          {...register("stepsToReproduce")}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Textarea
            label="Expected result"
            rows={2}
            error={errors.expectedResult?.message}
            {...register("expectedResult")}
          />
          <Textarea
            label="Actual result"
            rows={2}
            error={errors.actualResult?.message}
            {...register("actualResult")}
          />
        </div>

        <Input
          label="Environment"
          placeholder="e.g., Chrome 131 · Windows 11 · Production"
          error={errors.environment?.message}
          {...register("environment")}
        />
      </form>
    </Modal>
  );
}
