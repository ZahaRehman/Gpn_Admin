
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Check, Clock, AlertTriangle } from "lucide-react";

interface StatusBadgeProps {
  status: "published" | "pending" | "failed";
  className?: string;
}

export const StatusBadge = ({ status, className }: StatusBadgeProps) => {
  const statusConfig = {
    published: {
      icon: Check,
      label: "Published",
      variant: "bg-emerald-50 text-emerald-600 border-emerald-200 hover:bg-emerald-100",
    },
    pending: {
      icon: Clock,
      label: "Pending",
      variant: "bg-amber-50 text-amber-600 border-amber-200 hover:bg-amber-100",
    },
    failed: {
      icon: AlertTriangle,
      label: "Failed",
      variant: "bg-red-50 text-red-600 border-red-200 hover:bg-red-100",
    },
  };

  const { icon: Icon, label, variant } = statusConfig[status];

  return (
    <Badge
      variant="outline"
      className={cn(
        "px-2 py-1 flex items-center gap-1 font-medium",
        variant,
        className
      )}
    >
      <Icon className="h-3 w-3" />
      <span>{label}</span>
    </Badge>
  );
};

export default StatusBadge;
