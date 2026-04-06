
import { cn } from "@/lib/utils";
import { ReactNode } from "react";

interface SidebarSectionProps {
  title?: string;
  collapsed: boolean;
  children: ReactNode;
}

const SidebarSection = ({ title, collapsed, children }: SidebarSectionProps) => {
  return (
    <div className="mb-4">
      {title && (
        <div 
          className={cn(
            "text-xs font-medium text-rea-snowgun-500 mb-2",
            collapsed ? "mx-2" : "mx-3",
            collapsed && "text-center"
          )}
        >
          {!collapsed ? title : "•••"}
        </div>
      )}
      <div>{children}</div>
    </div>
  );
};

export default SidebarSection;
