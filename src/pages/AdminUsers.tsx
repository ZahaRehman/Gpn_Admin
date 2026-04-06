import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Search,
  Filter,
  Users,
  Info,
  CheckCircle2,
  FilterX,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import PageLayout from "@/components/layout/PageLayout";
import UsersTable from "@/components/admin/UsersTable";
import UserDetailsDialog from "@/components/admin/UserDetailsDialog";
import { supabase } from "@/integrations/supabase/client";
import { UserVerificationStatus } from "@/types/status";

interface DocumentUrlObject {
  url: string;
  path: string;
  expiresAt: string;
  publicUrl: string;
}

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

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

const AdminUsers = () => {
  const [filterStatus, setFilterStatus] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showOnlyQualified, setShowOnlyQualified] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const {
    data: users = [],
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["agency-users"],
    queryFn: async () => {
      try {
        const { data, error } = await supabase
          .from("agency_users")
          .select(
            `
            *,
            subscriptions!fk_subscriptions_agency_id(
              stripe_customer_id,
              setup_payment_intent_id,
              setup_paid_at,
              setup_paid
            )
          `,
          )
          .order("registered_date", { ascending: false });

        if (error) {
          console.error("Error fetching users:", error);
          toast.error("Failed to fetch users");
          return [];
        }
        console.log("Users Data", data);

        // NOTE: Supabase returns joined relations as arrays by default.
        // Our UI expects a single subscription object per agency.
        const transformedData = (data ?? []).map((user: any) => ({
          ...user,
          subscriptions: user.subscriptions ?? null,
        }));

        console.log("Fetched filtered agency users:", transformedData);
        return transformedData as User[];
      } catch (err) {
        console.error("Exception when fetching users:", err);
        toast.error("An unexpected error occurred while fetching users");
        return [];
      }
    },
  });

  // Reset to page 1 when filters change
  const handleFilterChange = (value: string) => {
    setFilterStatus(value);
    setCurrentPage(1);
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
  };

  const handleQualifiedToggle = () => {
    setShowOnlyQualified(!showOnlyQualified);
    setCurrentPage(1);
  };

  const handlePageSizeChange = (value: string) => {
    setPageSize(parseInt(value));
    setCurrentPage(1);
  };

  const filteredUsers = users.filter((user) => {
    const matchesStatus = filterStatus === "all" || user.status === filterStatus;
    const matchesSearch =
      user.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.contact_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.contact_email?.toLowerCase().includes(searchQuery.toLowerCase());

    // Apply qualified filter if enabled
    if (showOnlyQualified) {
      const isQualified =
        user.documents_submitted &&
        user.contact_email &&
        user.full_address &&
        user.country &&
        user.subscriptions?.stripe_customer_id;

      return matchesStatus && matchesSearch && isQualified;
    }

    return matchesStatus && matchesSearch;
  });

  // Pagination calculations
  const totalCount = filteredUsers.length;
  const totalPages = Math.ceil(totalCount / pageSize);
  const startItem = totalCount === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalCount);

  // Get paginated users for current page
  const paginatedUsers = filteredUsers.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const handleVerifyUser = async (userId: string) => {
    if (isVerifying) return;

    try {
      setIsVerifying(true);

      const { error } = await supabase.from("agency_users").update({ status: "verified" }).eq("id", userId);

      if (error) {
        toast.error("Failed to verify user");
        return;
      }

      await refetch();
      toast.success("User verified successfully");

      if (selectedUser?.id === userId) {
        setIsDetailsOpen(false);
        setSelectedUser(null);
      }
    } catch (error) {
      console.error("Error updating user status:", error);
      toast.error("Failed to update user status");
    } finally {
      setIsVerifying(false);
    }
  };

  const handleViewDocuments = (userId: string) => {
    toast.info("Document viewer opened", {
      description: "This would display the user's documents in a viewer in a real application.",
    });
  };

  const handleViewDetails = (user: User) => {
    setSelectedUser(user);
    setIsDetailsOpen(true);
  };

  return (
    <PageLayout title="User Management" description="Review and manage user verifications" showSearch={false}>
      <div className="space-y-6">
        {/* Filters Card */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Filter className="h-5 w-5" />
              Filters
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by name or email..."
                  value={searchQuery}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  className="pl-9"
                />
              </div>

              <Select value={filterStatus} onValueChange={handleFilterChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="verified">Verified</SelectItem>
                </SelectContent>
              </Select>

              <Button
                variant={showOnlyQualified ? "default" : "outline"}
                onClick={handleQualifiedToggle}
                className="gap-2"
              >
                {showOnlyQualified ? <FilterX className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
                {showOnlyQualified ? "Show All" : "Qualified Only"}
              </Button>

              <div className="flex items-center justify-end text-sm text-muted-foreground">
                {totalCount.toLocaleString()} total users
              </div>
            </div>
          </CardContent>
        </Card>

        {showOnlyQualified && (
          <Alert className="bg-blue-50 border-blue-200">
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

        {/* Users Table Card */}
        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6">
                <div className="h-12 w-full bg-muted rounded animate-pulse mb-4"></div>
                <div className="h-16 w-full bg-muted rounded animate-pulse mb-2"></div>
                <div className="h-16 w-full bg-muted rounded animate-pulse mb-2"></div>
                <div className="h-16 w-full bg-muted rounded animate-pulse"></div>
              </div>
            ) : paginatedUsers.length === 0 ? (
              <div className="p-6">
                <div className="text-center py-12">
                  <Users className="mx-auto h-12 w-12 text-muted-foreground" />
                  <h3 className="mt-4 text-lg font-medium">No users found</h3>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {searchQuery || filterStatus !== "all" || showOnlyQualified
                      ? "Try adjusting your search or filter criteria"
                      : "No users meeting the required criteria were found"}
                  </p>
                </div>
              </div>
            ) : (
              <UsersTable
                users={paginatedUsers}
                onViewDetails={handleViewDetails}
                onVerifyUser={handleVerifyUser}
                isVerifying={isVerifying}
              />
            )}
          </CardContent>
        </Card>

        {/* Pagination */}
        {totalCount > 0 && (
          <Card>
            <CardContent className="py-4">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">Rows per page:</span>
                    <Select value={pageSize.toString()} onValueChange={handlePageSizeChange}>
                      <SelectTrigger className="w-[70px] h-8">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {PAGE_SIZE_OPTIONS.map((size) => (
                          <SelectItem key={size} value={size.toString()}>
                            {size}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Showing {startItem} - {endItem} of {totalCount.toLocaleString()}
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => setCurrentPage(1)}
                    disabled={currentPage === 1}
                  >
                    <ChevronsLeft className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => setCurrentPage(currentPage - 1)}
                    disabled={currentPage === 1}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>

                  <div className="flex items-center gap-1 px-2">
                    <span className="text-sm font-medium">Page {currentPage}</span>
                    <span className="text-sm text-muted-foreground">of {totalPages || 1}</span>
                  </div>

                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => setCurrentPage(currentPage + 1)}
                    disabled={currentPage >= totalPages}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => setCurrentPage(totalPages)}
                    disabled={currentPage >= totalPages}
                  >
                    <ChevronsRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <UserDetailsDialog
        user={selectedUser}
        open={isDetailsOpen}
        onOpenChange={setIsDetailsOpen}
        onVerifyUser={handleVerifyUser}
        onDownloadDocuments={handleViewDocuments}
      />
    </PageLayout>
  );
};

export default AdminUsers;
