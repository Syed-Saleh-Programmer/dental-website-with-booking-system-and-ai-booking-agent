export const STATUS_STYLES: Record<
  string,
  { pill: string; dot: string }
> = {
  confirmed: {
    pill: "bg-emerald-50 text-emerald-800 border-emerald-200",
    dot: "bg-emerald-600",
  },
  requested: {
    pill: "bg-amber-50 text-amber-800 border-amber-200",
    dot: "bg-amber-500",
  },
  arrived: {
    pill: "bg-sky-50 text-sky-800 border-sky-200",
    dot: "bg-sky-600",
  },
  completed: {
    pill: "bg-slate-100 text-slate-800 border-slate-300",
    dot: "bg-slate-600",
  },
  cancelled: {
    pill: "bg-rose-50 text-rose-800 border-rose-200",
    dot: "bg-rose-600",
  },
  declined: {
    pill: "bg-rose-50 text-rose-800 border-rose-200",
    dot: "bg-rose-600",
  },
  no_show: {
    pill: "bg-orange-50 text-orange-800 border-orange-200",
    dot: "bg-orange-500",
  },
};

export function StatusBadge({ status }: { status: string }) {
  const style = STATUS_STYLES[status] ?? {
    pill: "bg-slate-100 text-slate-800 border-slate-200",
    dot: "bg-slate-500",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold capitalize leading-none ${style.pill}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {status.replace("_", " ")}
    </span>
  );
}

export function getPatientInitials(name: string | null | undefined): string {
  if (!name) return "PT";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return parts[0].slice(0, 2).toUpperCase();
}

export function formatClinicDateTime(
  iso: string,
  timeZone = "America/Los_Angeles"
): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone,
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function formatClinicDayKey(
  iso: string,
  timeZone = "America/Los_Angeles"
): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}
