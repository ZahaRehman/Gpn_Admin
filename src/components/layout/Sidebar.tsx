import React from "react";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { LayoutDashboard, Building, Upload, FileText, AlertTriangle, Rocket, Users, CreditCard, Settings, ChevronLeft, ChevronRight, HelpCircle, MessagesSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocation } from "react-router-dom";
import SidebarItem from "./SidebarItem";
import SidebarSection from "./SidebarSection";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";
import path from "path";
interface SidebarProps {
  isOpen: boolean;
  toggle: () => void;
}
export const Sidebar = ({
  isOpen,
  toggle
}: SidebarProps) => {
  const location = useLocation();
  const pathname = location.pathname;
  const [userRole, setUserRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const isAdminRoute = pathname.startsWith('/admin');
  
  useEffect(() => {
    async function getUserRole() {
      try {
        const {
          data: userData,
          error: userError
        } = await supabase.auth.getUser();
        if (userError || !userData?.user) {
          console.error("Error fetching user:", userError);
          setLoading(false);
          return;
        }

        // Fetch role from admin_users table
        const { data: adminData, error: adminError } = await supabase
          .from('admin_users')
          .select('role')
          .eq('id', userData.user.id)
          .single();

        if (adminError) {
          console.error("Error fetching admin role:", adminError);
          setUserRole(null);
        } else {
          setUserRole(adminData?.role || null);
        }
      } catch (error) {
        console.error('Error fetching user role:', error);
        setUserRole(null);
      } finally {
        setLoading(false);
      }
    }
    getUserRole();
  }, []);
  
  const {
    data: userCount,
    isLoading: isCounting
  } = useQuery({
    queryKey: ["agency-user-count"],
    queryFn: async () => {
      const {
        count,
        error
      } = await supabase.from("agency_users").select("*", {
        count: "exact",
        head: true
      });
      if (error) {
        console.error("Failed to fetch agency user count:", error);
        return 0;
      }
      return count || 0;
    }
  });

  const {
    data: needsActionCount,
    isLoading: isCountingNeedsAction
  } = useQuery({
    queryKey: ["needs-action-count"],
    queryFn: async () => {
      const {
        count,
        error
      } = await supabase.from("listings").select("*", {
        count: "exact",
        head: true
      }).in("sanity_check_status", ["FIX", "FAIL"]);
      if (error) {
        console.error("Failed to fetch needs action count:", error);
        return 0;
      }
      return count || 0;
    }
  });

  // Admin items (without Admin User Management - moved to bottom)
  const adminItems = [{
    icon: LayoutDashboard,
    label: "Admin Dashboard",
    path: "/admin"
  }, {
    icon: Users,
    label: "Users",
    path: "/admin/users",
    badge: !isCounting ? String(userCount ?? "") : undefined
  }, {
    icon: Building,
    label: "Listings",
    path: "/admin/listings"
  }, {
    icon: AlertTriangle,
    label: "Need Action",
    path: "/admin/edit-listings",
    badge: !isCountingNeedsAction ? String(needsActionCount ?? "") : undefined
  }];

  // Admin User Management item (only for super-admin, shown at bottom)
  const adminManagementItem = userRole === 'gpn_super_admin' ? {
    icon: Users,
    label: "Admin User Management",
    path: "/admin/management"
  } : null;
  const helpItem = {
    icon: HelpCircle,
    label: "Help",
    path: "/help"
  };
  const mobileClickHandler = () => {
    if (window.innerWidth < 1024) {
      toggle();
    }
  };
  return <>
      {/* Mobile overlay */}
      {isOpen && <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-40 lg:hidden" onClick={toggle} />}

      {/* Sidebar */}
      <aside className={cn("fixed top-0 left-0 h-screen z-50 pt-20 transition-all duration-300 ease-in-out flex flex-col", isOpen ? "w-64 translate-x-0" : "w-[70px] -translate-x-0 lg:translate-x-0", "bg-white shadow-sm border-r border-rea-snowgun-100 dark:bg-rea-snowgun-800 dark:border-rea-snowgun-700")}>
        {/* Move the toggle button to the top */}
        <div className="absolute right-0 top-6 transition-opacity duration-300">
          <Button variant="ghost" size="icon" onClick={toggle} aria-label={isOpen ? "Close sidebar" : "Expand sidebar"} className="">
            {isOpen ? <ChevronLeft className="h-4 w-4 text-rea-snowgun-500" /> : <ChevronRight className="h-4 w-4 text-rea-snowgun-500" />}
          </Button>
        </div>

        <div className="px-3 overflow-y-auto flex-1 scrollbar-hidden">

          <SidebarSection title="ADMIN" collapsed={!isOpen}>
            {adminItems.map(item => <SidebarItem key={item.path} icon={item.icon} label={item.label} to={item.path} active={pathname === item.path} collapsed={!isOpen} badge={item.badge} onClick={mobileClickHandler} />)}
          </SidebarSection>

        </div>

        <div className="mt-auto mb-4 px-3">
          <div className={cn("rounded-lg p-3 text-rea-snowgun-600 transition-all")}>
            {adminManagementItem && (
              <SidebarItem 
                icon={adminManagementItem.icon} 
                label={adminManagementItem.label} 
                to={adminManagementItem.path} 
                active={pathname === adminManagementItem.path || pathname.startsWith('/admin/management')} 
                collapsed={!isOpen} 
                onClick={mobileClickHandler} 
              />
            )}
            <SidebarItem icon={HelpCircle} label={helpItem.label} to={helpItem.path} active={pathname === helpItem.path} collapsed={!isOpen} onClick={mobileClickHandler} />
          </div>
        </div>
      </aside>
    </>;
};
export default Sidebar;
