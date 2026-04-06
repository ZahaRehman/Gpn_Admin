
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { MainContent } from "@/components/layout/MainContent";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Users, 
  Search, 
  Plus, 
  UserPlus,
  Mail,
  Shield,
  MoreHorizontal,
  UserCheck,
  UserX,
  Settings,
  Info,
  CheckCircle2,
  Filter
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import UsersTable from "@/components/admin/UsersTable";
import { UserVerificationStatus } from "@/types/status";

// Define User interface
interface User {
  id: string;
  name: string;
  email: string;
  status: UserVerificationStatus;
  registered_date: string;
  country: string;
  documents_submitted: boolean;
  document_urls: Record<string, DocumentUrlObject> | null;
  website: string | null;
  contact_name: string;
  phone_number: string | null;
  contact_email: string;
  full_address: string;
  subscriptions?: {
    stripe_customer_id: string | null;
    setup_payment_intent_id: string | null;
    setup_paid_at: string | null;
    setup_paid: boolean | null;
  };
}

interface DocumentUrlObject {
  url: string;
  path: string;
  expiresAt: string;
  publicUrl: string;
}

const UsersPage = () => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const navigate = useNavigate();
  const [filterStatus, setFilterStatus] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showOnlyQualified, setShowOnlyQualified] = useState(false);
  
  const { data: users = [], isLoading, refetch } = useQuery({
    queryKey: ['agency-users'],
    queryFn: async () => {
      try {
        // Fetch all users with their subscription data
        const { data, error } = await supabase
          .from('agency_users')
          .select(`
            *,
            subscriptions!fk_subscriptions_agency_id(
              stripe_customer_id,
              setup_payment_intent_id,
              setup_paid_at,
              setup_paid
            )
          `);
        
        if (error) {
          console.error("Error fetching users:", error);
          toast.error("Failed to fetch users");
          return [];
        }

        console.log("Fetched filtered users:", data);
        return data as User[];
      } catch (err) {
        console.error("Exception when fetching users:", err);
        toast.error("An unexpected error occurred while fetching users");
        return [];
      }
    },
  });

  const filteredUsers = users.filter((user) => {
    const matchesSearch = 
      user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.email.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = 
      filterStatus === "all" || user.status === filterStatus;

    // Apply qualified filter if enabled
    if (showOnlyQualified) {
      const isQualified = 
        user.documents_submitted &&
        user.contact_email &&
        user.full_address &&
        user.country &&
        user.subscriptions?.stripe_customer_id;
      
      return matchesSearch && matchesStatus && isQualified;
    }

    return matchesSearch && matchesStatus;
  });

  const handleVerifyUser = async (userId: string) => {
    const { error } = await supabase
      .from('agency_users')
      .update({ status: 'verified' })
      .eq('id', userId);

    if (error) {
      toast.error("Failed to verify user");
      return;
    }
    
    toast.success("User verified successfully");
    refetch();
  };

  const handleViewDetails = (user: User) => {
    navigate(`/admin/users/${user.id}`);
  };

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header toggleSidebar={toggleSidebar} isLoggedIn={true} />
      <Sidebar isOpen={sidebarOpen} toggle={toggleSidebar} />
      <MainContent sidebarOpen={sidebarOpen}>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-medium text-gray-900">Users & Permissions</h1>
            <p className="text-gray-600 mt-2">
              Manage team members and their access controls
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
              <Input 
                placeholder="Search users..." 
                className="pl-10 w-full md:w-[250px] border-gray-300"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <Button 
              variant={showOnlyQualified ? "default" : "outline"}
              onClick={() => setShowOnlyQualified(!showOnlyQualified)}
              className="gap-2"
            >
              <Filter className="h-4 w-4" />
              {showOnlyQualified ? "Showing Qualified" : "Show All"}
            </Button>
            <Button className="bg-blue-600 hover:bg-blue-700 text-white gap-2">
              <UserPlus className="h-4 w-4" />
              Invite User
            </Button>
          </div>
        </div>

        {showOnlyQualified && (
          <Alert className="mb-6 bg-blue-50 border-blue-200">
            <Info className="h-4 w-4 text-blue-600" />
            <AlertDescription className="text-sm text-blue-900">
              <span className="font-medium">Showing qualified users who meet all criteria:</span>
              <ul className="mt-2 space-y-1 ml-4">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
                  <span>Documents submitted</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
                  <span>Contact email, full address, and country provided</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
                  <span>Stripe customer account created</span>
                </li>
              </ul>
              <p className="mt-2 text-xs">Setup fee payment status is shown in the table.</p>
            </AlertDescription>
          </Alert>
        )}
        
        <div className="rounded-xl border border-gray-200 shadow-sm overflow-hidden bg-white p-6">
          {isLoading ? (
            <div className="space-y-4">
              <div className="h-12 w-full bg-gray-100 rounded animate-pulse"></div>
              <div className="h-16 w-full bg-gray-100 rounded animate-pulse"></div>
              <div className="h-16 w-full bg-gray-100 rounded animate-pulse"></div>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="text-center py-8">
              <Users className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-lg font-medium text-gray-900">No users found</h3>
              <p className="mt-1 text-gray-500">
                {searchQuery || filterStatus !== "all" ? 
                  "Try adjusting your search or filter criteria" : 
                  "No users meeting the required criteria were found"}
              </p>
            </div>
          ) : (
            <UsersTable 
              users={filteredUsers} 
              onViewDetails={handleViewDetails}
              onVerifyUser={handleVerifyUser}
            />
          )}
        </div>
      </MainContent>
    </div>
  );
};

export default UsersPage;
