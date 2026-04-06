
import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import PageLayout from "@/components/layout/PageLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import {
  Users,
  CheckCircle,
  Clock,
  BarChart3,
  UserPlus,
  Shield,
  Building,
  XCircle,
  AlertTriangle,
  Upload,
  Info,
  CheckCircle2
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import AgencyUploadTable from "@/components/admin/AgencyUploadTable";

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [userRole, setUserRole] = React.useState<string | null>(null);
  const [timeframe, setTimeframe] = React.useState("7d");

  useEffect(() => {
    const checkUserRole = async () => {
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        toast.error("You must be logged in to access this page");
        navigate("/login");
        return;
      }

      // Check for admin status in the admin_users table
      const { data: adminData, error: adminError } = await supabase
        .from('admin_users')
        .select('role')
        .eq('id', session.user.id)
        .single();

      if (adminError || !adminData) {
        toast.error("Insufficient permissions to access admin dashboard");
        navigate("/");
        return;
      }

      const role = adminData.role;
      if (role !== 'gpn_admin' && role !== 'gpn_super_admin') {
        toast.error("Insufficient permissions to access admin dashboard");
        navigate("/");
        return;
      }

      setUserRole(role);
    };

    checkUserRole();
  }, [navigate]);

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['dashboard-stats', timeframe],
    queryFn: async () => {
      console.log("Fetching user statistics...");
      
      // Get all users first to count total and in-onboarding
      const { data: allUsers, error: allUsersError } = await supabase
        .from('agency_users')
        .select('*');

      if (allUsersError) {
        console.error("Error fetching all user statistics:", allUsersError);
        toast.error("Failed to load user statistics");
        return {
          totalUsers: 0,
          verifiedUsers: 0,
          pendingUsers: 0,
          inOnboardingUsers: 0,
          verificationRate: 0
        };
      }

      // Apply same filtering logic as Users page - filter out incomplete onboarding users
      const { data: filteredUsers, error: filteredError } = await supabase
        .from('agency_users')
        .select(`
          *,
          subscriptions!fk_subscriptions_agency_id(
            stripe_customer_id,
            setup_payment_intent_id,
            setup_paid_at
          )
        `)
        .not('documents_submitted', 'eq', false)
        .not('contact_email', 'is', null)
        .not('full_address', 'is', null)
        .not('country', 'is', null)
        .not('subscriptions.stripe_customer_id', 'is', null);

      if (filteredError) {
        console.error("Error fetching filtered user statistics:", filteredError);
        toast.error("Failed to load user statistics");
        return {
          totalUsers: 0,
          verifiedUsers: 0,
          pendingUsers: 0,
          inOnboardingUsers: 0,
          verificationRate: 0
        };
      }

      console.log("All users:", allUsers?.length);
      console.log("Filtered users (completed onboarding):", filteredUsers?.length);

      const totalUsers = allUsers?.length || 0;
      const completedOnboardingUsers = filteredUsers?.length || 0;
      const inOnboardingUsers = totalUsers - completedOnboardingUsers;
      const verifiedUsers = filteredUsers?.filter(user => user.status === 'verified').length || 0;
      const pendingUsers = filteredUsers?.filter(user => user.status === 'pending').length || 0;
      const verificationRate = completedOnboardingUsers > 0 ? Math.round((verifiedUsers / completedOnboardingUsers) * 100) : 0;

      console.log("Calculated user stats:", {
        totalUsers,
        verifiedUsers,
        pendingUsers,
        inOnboardingUsers,
        verificationRate
      });

      return {
        totalUsers,
        verifiedUsers,
        pendingUsers,
        inOnboardingUsers,
        verificationRate
      };
    },
    staleTime: 0,
    refetchOnMount: true
  });

  const { data: listingStats, isLoading: listingStatsLoading } = useQuery({
    queryKey: ['listing-stats'],
    queryFn: async () => {
      console.log("Fetching listing statistics...");
      
      try {
        const query = supabase
          .from('listings')
          .select('transformation_status, is_active');
        
        const { fetchAllRecords } = await import('@/utils/paginatedFetch');
        const listings = await fetchAllRecords(query);
        
        if (!listings) {
          return {
            totalSuccess: 0,
            totalPending: 0,
            totalFailed: 0,
            totalActive: 0,
            totalInactive: 0
          };
        }

        console.log("Listings data for stats:", listings);

        const totalSuccess = (listings as any[]).filter(listing => listing.transformation_status === 'success').length;
        const totalPending = (listings as any[]).filter(listing => listing.transformation_status === 'pending').length;
        const totalFailed = (listings as any[]).filter(listing => listing.transformation_status === 'failed').length;
        const totalActive = (listings as any[]).filter(listing => listing.is_active === true).length;
        const totalInactive = (listings as any[]).filter(listing => listing.is_active === false).length;

        console.log("Calculated listing stats:", {
          totalSuccess,
          totalPending,
          totalFailed,
          totalActive,
          totalInactive
        });

        return {
          totalSuccess,
          totalPending,
          totalFailed,
          totalActive,
          totalInactive
        };
      } catch (error) {
        console.error("Error fetching listings for stats:", error);
        return {
          totalSuccess: 0,
          totalPending: 0,
          totalFailed: 0,
          totalActive: 0,
          totalInactive: 0
        };
      }
    }
  });

  const { data: recentActivity, isLoading: activityLoading } = useQuery({
    queryKey: ['recent-activity'],
    queryFn: async () => {
      const oneWeekAgo = new Date();
      oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
      
      const { data: activities, error } = await supabase
        .from('processing_file_summary')
        .select('metrics, created_at, agency_id')
        .gte('created_at', oneWeekAgo.toISOString())
        .order('created_at', { ascending: false })
        .limit(1000);

      if (error) {
        console.error("Error fetching recent activity:", error);
        return null;
      }

      if (!activities || activities.length === 0) {
        return {
          totalNewListings: 0,
          totalUpdatedListings: 0,
          totalRejectedListings: 0,
          totalFailedToTransform: 0,
          totalInactivatedListings: 0,
          totalReactivatedListings: 0,
          activeAgencies: 0
        };
      }

      const totals = activities.reduce((acc, activity) => {
        const metrics = activity.metrics as any;
        if (metrics) {
          acc.totalNewListings += metrics.new_listings || 0;
          acc.totalUpdatedListings += metrics.updated_listings || 0;
          acc.totalRejectedListings += metrics.rejected_listings || 0;
          acc.totalFailedToTransform += metrics.failed_to_transform || 0;
          acc.totalInactivatedListings += metrics.inactivated_listings || 0;
          acc.totalReactivatedListings += metrics.reactivated_listings || 0;
        }
        return acc;
      }, {
        totalNewListings: 0,
        totalUpdatedListings: 0,
        totalRejectedListings: 0,
        totalFailedToTransform: 0,
        totalInactivatedListings: 0,
        totalReactivatedListings: 0
      });

      const uniqueAgencies = new Set(activities.map(a => a.agency_id));
      
      return {
        ...totals,
        activeAgencies: uniqueAgencies.size
      };
    }
  });

  const { data: fileUploadStats, isLoading: fileUploadStatsLoading } = useQuery({
    queryKey: ['file-upload-stats'],
    queryFn: async () => {
      console.log("Fetching file upload statistics...");
      
      try {
        // Get upload session data with agency info
        const { data: uploadSessions, error: uploadError } = await supabase
          .from('agency_product_uploadsession')
          .select(`
            upload_method, 
            status, 
            created_at,
            agency_id,
            agency_users!inner(name, email)
          `);

        if (uploadError) {
          console.error("Error fetching upload sessions:", uploadError);
          return {
            byAgency: [],
            byStatus: {},
            byMethod: {},
            recentUploads: 0,
            totalProcessedFiles: 0
          };
        }

        // Get processing metrics
        const { data: processingSummary, error: processingError } = await supabase
          .from('processing_file_summary')
          .select('metrics, created_at');

        if (processingError) {
          console.error("Error fetching processing summary:", processingError);
        }

        // Group by agency
        const byAgency = (uploadSessions || []).reduce((acc: any, session) => {
          const agencyName = (session as any).agency_users?.name || 'Unknown Agency';
          const agencyId = session.agency_id;
          
          if (!acc[agencyId]) {
            acc[agencyId] = {
              name: agencyName,
              total: 0,
              success: 0,
              pending: 0,
              failed: 0
            };
          }
          
          acc[agencyId].total += 1;
          if (session.status === 'success') acc[agencyId].success += 1;
          else if (session.status === 'pending') acc[agencyId].pending += 1;
          else if (session.status === 'failed') acc[agencyId].failed += 1;
          
          return acc;
        }, {});

        const agencyData = Object.values(byAgency).sort((a: any, b: any) => b.total - a.total);
        
        // Count by status
        const byStatus = (uploadSessions || []).reduce((acc: any, session) => {
          const status = session.status || 'unknown';
          acc[status] = (acc[status] || 0) + 1;
          return acc;
        }, {});

        // Count by upload method
        const byMethod = (uploadSessions || []).reduce((acc: any, session) => {
          const method = session.upload_method || 'unknown';
          acc[method] = (acc[method] || 0) + 1;
          return acc;
        }, {});

        // Count recent uploads (last 7 days)
        const oneWeekAgo = new Date();
        oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
        const recentUploads = (uploadSessions || []).filter(session => 
          new Date(session.created_at) >= oneWeekAgo
        ).length;

        // Process metrics from processing_file_summary
        const totalProcessedFiles = (processingSummary || []).reduce((total, summary) => {
          const metrics = summary.metrics as any;
          if (metrics) {
            return total + (metrics.total_files_processed || 0);
          }
          return total;
        }, 0);

        console.log("File upload stats:", {
          byAgency: agencyData,
          byStatus,
          byMethod,
          recentUploads,
          totalProcessedFiles
        });

        return {
          byAgency: agencyData,
          byStatus,
          byMethod,
          recentUploads,
          totalProcessedFiles
        };
      } catch (error) {
        console.error("Error calculating file upload stats:", error);
        return {
          byAgency: [],
          byStatus: {},
          byMethod: {},
          recentUploads: 0,
          totalProcessedFiles: 0
        };
      }
    }
  });

  const { data: inactiveAgencies, isLoading: inactiveLoading } = useQuery({
    queryKey: ['inactive-agencies'],
    queryFn: async () => {
      const { data: allAgencies, error: agenciesError } = await supabase
        .from('agency_users')
        .select('id, name, created_at, status')
        .eq('status', 'verified');

      if (agenciesError) {
        console.error("Error fetching agencies:", agenciesError);
        return [];
      }

      if (!allAgencies) return [];

      const { data: agenciesWithListings, error: listingsError } = await supabase
        .from('listings')
        .select('agency_id');

      if (listingsError) {
        console.error("Error fetching agencies with listings:", listingsError);
        return allAgencies; // Return all agencies if we can't check listings
      }

      const agencyIdsWithListings = new Set(
        agenciesWithListings?.filter(l => l.agency_id !== null).map(l => l.agency_id) || []
      );

      return allAgencies.filter(agency => !agencyIdsWithListings.has(agency.id));
    }
  });

  if (!userRole) return null;

  return (
    <PageLayout
      title="Admin Dashboard"
      description={`Welcome ${userRole === 'gpn_super_admin' ? 'Super Admin' : 'Admin'}`}
      showSearch={false}
    >
      <div className="space-y-6">
        <Alert className="bg-blue-50 border-blue-200">
          <Info className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-sm text-blue-900">
            <span className="font-medium">User statistics are filtered by:</span>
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
            <p className="mt-2 text-xs">Setup fee payment status does not affect these statistics.</p>
          </AlertDescription>
        </Alert>

        {/* User Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium">Total Users</CardTitle>
              <Users className="h-4 w-4 text-rea-snowgun-600" />
            </CardHeader>
            <CardContent>
              {statsLoading ? (
                <div className="h-8 w-1/2 bg-rea-snowgun-100 rounded animate-pulse"></div>
              ) : (
                <>
                  <div className="text-2xl font-bold">{stats?.totalUsers}</div>
                  <p className="text-xs text-rea-snowgun-500">
                    All registered users
                  </p>
                </>
              )}
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium">Verified Users</CardTitle>
              <CheckCircle className="h-4 w-4 text-emerald-500" />
            </CardHeader>
            <CardContent>
              {statsLoading ? (
                <div className="h-8 w-1/2 bg-rea-snowgun-100 rounded animate-pulse"></div>
              ) : (
                <>
                  <div className="text-2xl font-bold">{stats?.verifiedUsers}</div>
                  <p className="text-xs text-rea-snowgun-500">
                    {stats?.verificationRate}% verification rate
                  </p>
                </>
              )}
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium">Pending Verifications</CardTitle>
              <Clock className="h-4 w-4 text-amber-500" />
            </CardHeader>
            <CardContent>
              {statsLoading ? (
                <div className="h-8 w-1/2 bg-rea-snowgun-100 rounded animate-pulse"></div>
              ) : (
                <>
                  <div className="text-2xl font-bold">{stats?.pendingUsers}</div>
                  <p className="text-xs text-rea-snowgun-500">
                    Awaiting review
                  </p>
                </>
              )}
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium">In Onboarding</CardTitle>
              <UserPlus className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              {statsLoading ? (
                <div className="h-8 w-1/2 bg-rea-snowgun-100 rounded animate-pulse"></div>
              ) : (
                <>
                  <div className="text-2xl font-bold">{stats?.inOnboardingUsers}</div>
                  <p className="text-xs text-rea-snowgun-500">
                    Incomplete setup
                  </p>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Listing Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
          <Card className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium">Success</CardTitle>
              <CheckCircle className="h-4 w-4 text-emerald-500" />
            </CardHeader>
            <CardContent>
              {listingStatsLoading ? (
                <div className="h-8 w-1/2 bg-rea-snowgun-100 rounded animate-pulse"></div>
              ) : (
                <>
                  <div className="text-2xl font-bold">{listingStats?.totalSuccess}</div>
                  <p className="text-xs text-rea-snowgun-500">
                    Published listings
                  </p>
                </>
              )}
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium">Pending</CardTitle>
              <Clock className="h-4 w-4 text-amber-500" />
            </CardHeader>
            <CardContent>
              {listingStatsLoading ? (
                <div className="h-8 w-1/2 bg-rea-snowgun-100 rounded animate-pulse"></div>
              ) : (
                <>
                  <div className="text-2xl font-bold">{listingStats?.totalPending}</div>
                  <p className="text-xs text-rea-snowgun-500">
                    Pending listings
                  </p>
                </>
              )}
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium">Failed</CardTitle>
              <XCircle className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              {listingStatsLoading ? (
                <div className="h-8 w-1/2 bg-rea-snowgun-100 rounded animate-pulse"></div>
              ) : (
                <>
                  <div className="text-2xl font-bold">{listingStats?.totalFailed}</div>
                  <p className="text-xs text-rea-snowgun-500">
                    Failed listings
                  </p>
                </>
              )}
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium">Active</CardTitle>
              <Building className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              {listingStatsLoading ? (
                <div className="h-8 w-1/2 bg-rea-snowgun-100 rounded animate-pulse"></div>
              ) : (
                <>
                  <div className="text-2xl font-bold">{listingStats?.totalActive}</div>
                  <p className="text-xs text-rea-snowgun-500">
                    Active listings
                  </p>
                </>
              )}
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium">Inactive</CardTitle>
              <AlertTriangle className="h-4 w-4 text-rea-snowgun-400" />
            </CardHeader>
            <CardContent>
              {listingStatsLoading ? (
                <div className="h-8 w-1/2 bg-rea-snowgun-100 rounded animate-pulse"></div>
              ) : (
                <>
                  <div className="text-2xl font-bold">{listingStats?.totalInactive}</div>
                  <p className="text-xs text-rea-snowgun-500">
                    Inactive listings
                  </p>
                </>
              )}
            </CardContent>
          </Card>
        </div>


        {/* Agency Upload Activity Table */}
        <div className="w-full">
          <AgencyUploadTable />
        </div>
      </div>
    </PageLayout>
  );
};

export default AdminDashboard;
