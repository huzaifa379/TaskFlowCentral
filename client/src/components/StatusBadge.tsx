import { Badge } from "@/components/ui/badge";

interface StatusBadgeProps {
  status: "pending" | "approved" | "rejected";
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const variants = {
    pending: "bg-amber-100 text-amber-800 border-amber-200",
    approved: "bg-green-100 text-green-800 border-green-200",
    rejected: "bg-slate-200 text-slate-700 border-slate-300",
  };

  const labels = {
    pending: "Pending",
    approved: "Approved",
    rejected: "Rejected",
  };

  return (
    <Badge
      variant="outline"
      className={`${variants[status]} font-medium`}
      data-testid={`badge-status-${status}`}
    >
      {labels[status]}
    </Badge>
  );
}
