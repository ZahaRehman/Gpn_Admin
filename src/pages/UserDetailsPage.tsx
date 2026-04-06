
import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import PageLayout from "@/components/layout/PageLayout";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ArrowLeft,
  User,
  Mail,
  Phone,
  Globe,
  MapPin,
  Calendar,
  Shield,
  Check,
  FileText,
  Loader2
} from "lucide-react";
import { verifyAgencyUser } from "@/utils/verifyAgency";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { UserVerificationStatus } from "@/types/status";
import DocumentViewer from "@/components/admin/DocumentViewer";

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
  estimated_property_volume?: string;
  subscriptions?: {
    stripe_customer_id: string | null;
    setup_payment_intent_id: string | null;
    setup_paid_at: string | null;
    setup_paid: boolean | null;
  };
}

const UserDetailsPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isVerifying, setIsVerifying] = useState(false);

  useEffect(() => {
    const fetchUserDetails = async () => {
      if (!id) return;

      try {
        const { data, error } = await supabase
          .from("agency_users")
          .select(`
            *,
            subscriptions!fk_subscriptions_agency_id(
              stripe_customer_id,
              setup_payment_intent_id,
              setup_paid_at,
              setup_paid
            )
          `)
          .eq("id", id)
          .single();

        if (error) {
          toast.error("Failed to fetch user details");
          console.error("Error fetching user details:", error);
          return;
        }

        setUser(data as User);
      } catch (error) {
        console.error("Exception when fetching user details:", error);
        toast.error("An unexpected error occurred");
      } finally {
        setLoading(false);
      }
    };

    fetchUserDetails();
  }, [id]);


const handleVerifyUser = async () => {
  if (!user) {
    console.warn("User is not available.");
    return;
  }

  // Hard guard: never allow verification unless setup fee is paid
  if (user.subscriptions?.setup_paid !== true) {
    toast.error("Setup fee is unpaid. This user cannot be verified yet.");
    return;
  }

  console.log("Starting verification for user:", user);
  setIsVerifying(true);

  try {
    const result = await verifyAgencyUser(user);

    if (!result.success) {
      console.error("Verification failed:", result);
      toast.error(result.message || "Failed to verify user");
      return;
    }

    toast.success(result.message || "User successfully verified");

    // Optimistically update local UI
    setUser((prev) => prev ? { ...prev, status: "verified" } : null);

    console.log("User successfully verified");
  } catch (error) {
    console.error("Unexpected error during verification:", error);
    toast.error("An unexpected error occurred during verification");
  } finally {
    setIsVerifying(false);
  }
};



  const statusColors = {
    pending: "bg-amber-100 text-amber-800",
    verified: "bg-emerald-100 text-emerald-800",
  };

  if (loading) {
    return (
      <PageLayout title="User Details" description="Loading user information..." showSearch={false}>
        <div className="space-y-6">
          <Skeleton className="w-full h-40" />
          <Skeleton className="w-full h-72" />
        </div>
      </PageLayout>
    );
  }

  if (!user) {
    return (
      <PageLayout title="User Not Found" description="The requested user could not be found" showSearch={false}>
        <Card>
          <CardContent className="pt-6 text-center">
            <p className="mb-4">We couldn't find the user you're looking for.</p>
            <Button onClick={() => navigate("/admin/users")}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Users
            </Button>
          </CardContent>
        </Card>
      </PageLayout>
    );
  }

  return (
    <PageLayout
      title={user.name}
      description="View and manage user details"
      showSearch={false}
    >
      <Button
        variant="outline"
        onClick={() => navigate("/admin/users")}
        className="mb-6"
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back to Users
      </Button>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Agency Details</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center">
                <User className="h-4 w-4 mr-2 text-rea-snowgun-400" />
                <span className="font-medium text-gray-900">{user.name}</span>
              </div>
              <div className="flex items-center">
                <Mail className="h-4 w-4 mr-2 text-rea-snowgun-400" />
                <a href={`mailto:${user.email}`} className="text-blue-600 hover:underline">
                  {user.email}
                </a>
              </div>
              {user.website && (
                <div className="flex items-center">
                  <Globe className="h-4 w-4 mr-2 text-rea-snowgun-400" />
                  <a href={user.website} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                    {user.website.replace(/^https?:\/\//, '')}
                  </a>
                </div>
              )}
              <div className="flex items-center">
                <MapPin className="h-4 w-4 mr-2 text-rea-snowgun-400" />
                <span>{user.full_address}</span>
              </div>
              {user.country && (
                <div className="flex items-center">
                  <Globe className="h-4 w-4 mr-2 text-rea-snowgun-400" />
                  <span>{user.country}</span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Contact Information</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center">
                <User className="h-4 w-4 mr-2 text-rea-snowgun-400" />
                <span className="font-medium">{user.contact_name}</span>
              </div>
              <div className="flex items-center">
                <Mail className="h-4 w-4 mr-2 text-rea-snowgun-400" />
                <a href={`mailto:${user.contact_email}`} className="text-blue-600 hover:underline">
                  {user.contact_email}
                </a>
              </div>
              {user.phone_number && (
                <div className="flex items-center">
                  <Phone className="h-4 w-4 mr-2 text-rea-snowgun-400" />
                  <a href={`tel:${user.phone_number}`} className="text-blue-600 hover:underline">
                    {user.phone_number}
                  </a>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Account Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center">
                <Shield className="h-4 w-4 mr-2 text-rea-snowgun-400" />
                <span className="mr-2">Status:</span>
                <Badge className={`${statusColors[user.status]} capitalize`}>
                  {user.status}
                </Badge>
              </div>
              <div className="flex items-center">
                <Calendar className="h-4 w-4 mr-2 text-rea-snowgun-400" />
                <span>Registered: {new Date(user.registered_date).toLocaleDateString()}</span>
              </div>
              <div className="flex items-center">
                <FileText className="h-4 w-4 mr-2 text-rea-snowgun-400" />
                <span>Documents submitted: {user.documents_submitted ? 'Yes' : 'No'}</span>
              </div>
              {user.estimated_property_volume && (
                <div className="flex items-start">
                  <FileText className="h-4 w-4 mr-2 mt-1 text-rea-snowgun-400" />
                  <div>
                    <span className="font-medium block">Estimated Property Volume</span>
                    <span>{user.estimated_property_volume}</span>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
          {user.status === "pending" && (
            <CardFooter className="pt-2 pb-4">
              <Button 
                onClick={handleVerifyUser} 
                className="w-full"
                disabled={isVerifying || user.subscriptions?.setup_paid !== true}
              >
                {isVerifying ? (
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Verifying User...
                  </div>
                ) : user.subscriptions?.setup_paid !== true ? (
                  <span>Setup fee unpaid</span>
                ) : (
                  <>
                    <Check className="h-4 w-4 mr-2" />
                    Verify User
                  </>
                )}
              </Button>
            </CardFooter>
          )}
        </Card>
      </div>

      <Tabs defaultValue="documents" className="w-full">
        <TabsList className="grid grid-cols-3 mb-6">
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="activity">Activity Log</TabsTrigger>
          <TabsTrigger value="notes">Admin Notes</TabsTrigger>
        </TabsList>

        <TabsContent value="documents">
          <Card>
            <CardHeader>
              <CardTitle>Verification Documents</CardTitle>
            </CardHeader>
            <CardContent>
              {user.documents_submitted ? (
                <DocumentViewer documentUrls={user.document_urls} />
              ) : (
                <div className="text-center py-8">
                  <FileText className="mx-auto h-12 w-12 text-rea-snowgun-300 mb-3" />
                  <h3 className="font-medium text-lg mb-1">No Documents Submitted</h3>
                  <p className="text-rea-snowgun-500">This user has not uploaded any verification documents yet.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="activity">
          <Card>
            <CardHeader>
              <CardTitle>Activity Log</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8">
                <Calendar className="mx-auto h-12 w-12 text-rea-snowgun-300 mb-3" />
                <h3 className="font-medium text-lg mb-1">Activity Tracking Coming Soon</h3>
                <p className="text-rea-snowgun-500">User activity logs will be available in a future update.</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notes">
          <Card>
            <CardHeader>
              <CardTitle>Admin Notes</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8">
                <FileText className="mx-auto h-12 w-12 text-rea-snowgun-300 mb-3" />
                <h3 className="font-medium text-lg mb-1">Notes Feature Coming Soon</h3>
                <p className="text-rea-snowgun-500">The ability to add admin notes will be available in a future update.</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </PageLayout>
  );
};

export default UserDetailsPage;
