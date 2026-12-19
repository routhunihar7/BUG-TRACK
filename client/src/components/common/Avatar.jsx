import { getInitials } from "../../utils/formatters";

const palette = [
  "bg-indigo-600 text-white",
  "bg-violet-600 text-white",
  "bg-sky-600 text-white",
  "bg-emerald-600 text-white",
  "bg-amber-600 text-white",
  "bg-rose-600 text-white",
  "bg-teal-600 text-white",
];

function getColorClass(name = "") {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return palette[Math.abs(hash) % palette.length];
}

const sizes = {
  xs: "w-6 h-6 text-[10px]",
  sm: "w-7 h-7 text-xs",
  md: "w-9 h-9 text-sm",
  lg: "w-12 h-12 text-base",
  xl: "w-16 h-16 text-xl",
};

export default function Avatar({
  name = "",
  src = "",
  size = "md",
  className = "",
  title,
}) {
  const sizeClass = sizes[size] || sizes.md;

  if (src) {
    return (
      <img
        src={src}
        alt={name || "User avatar"}
        title={title || name}
        className={`${sizeClass} rounded-full object-cover shrink-0 ring-2 ring-white dark:ring-slate-900 ${className}`}
      />
    );
  }

  return (
    <div
      title={title || name}
      aria-label={name || "User avatar"}
      className={`${sizeClass} ${getColorClass(
        name
      )} rounded-full flex items-center justify-center font-semibold shrink-0 select-none ${className}`}
    >
      {getInitials(name)}
    </div>
  );
}
