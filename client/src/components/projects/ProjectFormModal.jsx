import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Modal from "../common/Modal";
import Input from "../common/Input";
import Textarea from "../common/Textarea";
import Select from "../common/Select";
import Button from "../common/Button";

const createSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Project name must be at least 3 characters")
    .max(100, "Maximum 100 characters"),
  key: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{2,10}$/, "Use 2–10 uppercase letters or numbers"),
  description: z
    .string()
    .trim()
    .min(1, "Description is required")
    .max(1000, "Maximum 1000 characters"),
});

const editSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Project name must be at least 3 characters")
    .max(100, "Maximum 100 characters"),
  description: z
    .string()
    .trim()
    .min(1, "Description is required")
    .max(1000, "Maximum 1000 characters"),
  status: z.enum(["active", "completed"]),
});

export default function ProjectFormModal({
  isOpen,
  onClose,
  onSubmit,
  project = null,
  submitting = false,
}) {
  const isEditing = Boolean(project);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(isEditing ? editSchema : createSchema),
    defaultValues: {
      name: "",
      key: "",
      description: "",
      status: "active",
    },
  });

  useEffect(() => {
    if (isOpen) {
      if (project) {
        reset({
          name: project.name || "",
          key: project.key || "",
          description: project.description || "",
          status: project.status === "completed" ? "completed" : "active",
        });
      } else {
        reset({
          name: "",
          key: "",
          description: "",
          status: "active",
        });
      }
    }
  }, [isOpen, project, reset]);

  const handleFormSubmit = (values) => {
    if (isEditing) {
      onSubmit({
        name: values.name,
        description: values.description,
        status: values.status,
      });
    } else {
      onSubmit({
        name: values.name,
        key: values.key.toUpperCase(),
        description: values.description,
      });
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={submitting ? undefined : onClose}
      title={isEditing ? "Edit Project" : "Create New Project"}
      description={
        isEditing
          ? "Update project details and active status."
          : "Set up a new project workspace to start tracking bugs."
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="project-form"
            loading={submitting}
          >
            {isEditing ? "Save changes" : "Create project"}
          </Button>
        </>
      }
    >
      <form
        id="project-form"
        onSubmit={handleSubmit(handleFormSubmit)}
        className="space-y-4"
        noValidate
      >
        <Input
          label="Project name"
          placeholder="e.g., Customer Portal Redesign"
          required
          error={errors.name?.message}
          {...register("name")}
        />

        {!isEditing && (
          <Input
            label="Project key"
            placeholder="e.g., PORTAL"
            helperText="2–10 uppercase letters or digits (cannot be changed later)."
            required
            className="uppercase font-mono"
            error={errors.key?.message}
            {...register("key")}
          />
        )}

        <Textarea
          label="Description"
          placeholder="Describe the scope and goals of this project..."
          rows={4}
          required
          error={errors.description?.message}
          {...register("description")}
        />

        {isEditing && (
          <Select
            label="Project status"
            options={[
              { value: "active", label: "Active" },
              { value: "completed", label: "Completed" },
            ]}
            helperText="Use the Archive button on the project card to archive permanently."
            error={errors.status?.message}
            {...register("status")}
          />
        )}
      </form>
    </Modal>
  );
}
