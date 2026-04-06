
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import PageLayout from "@/components/layout/PageLayout";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { User, Mail, Building, MapPin, Phone, Calendar } from "lucide-react";

interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: string;
  created_at: string;
}

const UserProfilePage = () => {
  const [profile, setProfile] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const { data: authData } = await supabase.auth.getUser();
        if (!authData?.user) {
          toast.error("Not authenticated");
          return;
        }

        const user = authData.user;
        const userMetadata = user.user_metadata || {};
        const profile = {
          id: user.id,
          email: user.email,
          name: userMetadata.name || "Unnamed User",
          role: userMetadata.role || "gpn_user",
          created_at: user.created_at
        };

        setProfile(profile);
        setName(profile.name);


      } catch (error) {
        console.error("Exception when fetching profile:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const handleSaveProfile = async () => {
    if (!profile) return;
    
    try {
      const { error } = await supabase.auth.updateUser({
        data: { name }
      });
  
      if (error) {
        toast.error("Failed to update profile");
        return;
      }
  
      // Update the local profile state
      setProfile({ ...profile, name });
      setEditing(false);
      toast.success("Profile updated successfully");
    } catch (error) {
      console.error("Error updating profile:", error);
      toast.error("An unexpected error occurred");
    }
  };
  

  const getRoleDisplayName = (role: string) => {
    return role
      .replace('gpn_', '')
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const getRoleBadgeColor = (role: string) => {
    if (role.includes('super_admin')) return "bg-purple-100 text-purple-800";
    if (role.includes('admin')) return "bg-blue-100 text-blue-800";
    return "bg-gray-100 text-gray-800";
  };

  if (loading) {
    return (
      <PageLayout title="Profile" description="Your account information" showSearch={false}>
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 animate-pulse">
            <div className="h-32 bg-gray-200 rounded-md"></div>
          </div>
        </div>
      </PageLayout>
    );
  }

  if (!profile) {
    return (
      <PageLayout title="Profile Not Found" description="Your profile information could not be loaded" showSearch={false}>
        <Card>
          <CardContent className="pt-6">
            <p>We couldn't load your profile information. Please try logging in again.</p>
          </CardContent>
        </Card>
      </PageLayout>
    );
  }

  return (
    <PageLayout title="My Profile" description="View and edit your account information" showSearch={false}>
      <div className="max-w-4xl mx-auto">
        <Card>
          <CardHeader className="pb-6 relative">
            <div className="absolute top-6 right-6">
              <Badge className={getRoleBadgeColor(profile.role)}>
                {getRoleDisplayName(profile.role)}
              </Badge>
            </div>
            <div className="flex flex-col md:flex-row gap-6 items-center">
              <Avatar className="h-24 w-24">
                <AvatarImage src="" alt={profile.name} />
                <AvatarFallback className="text-2xl bg-blue-100 text-blue-600">
                  {profile.name?.charAt(0) || profile.email?.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="space-y-1 text-center md:text-left">
                <CardTitle className="text-2xl">{profile.name || "Unnamed User"}</CardTitle>
                <p className="text-gray-500">{profile.email}</p>
              </div>
            </div>
          </CardHeader>
          <Separator />
          <CardContent className="pt-6">
            <div className="space-y-6">
              <div className="space-y-4">
                <h3 className="text-lg font-medium">Personal Information</h3>

                {editing ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 gap-4">
                      <div>
                        <Label htmlFor="name">Name</Label>
                        <Input
                          id="name"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Enter your name"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center">
                      <User className="h-4 w-4 mr-3 text-gray-400" />
                      <span className="font-medium w-32">Name</span>
                      <span>{profile.name || "Not provided"}</span>
                    </div>
                    <div className="flex items-center">
                      <Mail className="h-4 w-4 mr-3 text-gray-400" />
                      <span className="font-medium w-32">Email</span>
                      <span>{profile.email}</span>
                    </div>
                    <div className="flex items-center">
                      <Building className="h-4 w-4 mr-3 text-gray-400" />
                      <span className="font-medium w-32">Role</span>
                      <Badge className={getRoleBadgeColor(profile.role)}>
                        {getRoleDisplayName(profile.role)}
                      </Badge>
                    </div>
                    <div className="flex items-center">
                      <Calendar className="h-4 w-4 mr-3 text-gray-400" />
                      <span className="font-medium w-32">Member Since</span>
                      <span>{new Date(profile.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
          <CardFooter className="flex justify-end border-t pt-6">
            {editing ? (
              <div className="space-x-2">
                <Button variant="outline" onClick={() => setEditing(false)}>
                  Cancel
                </Button>
                <Button onClick={handleSaveProfile}>
                  Save Changes
                </Button>
              </div>
            ) : (
              <Button onClick={() => setEditing(true)}>
                Edit Profile
              </Button>
            )}
          </CardFooter>
        </Card>
      </div>
    </PageLayout>
  );
};

export default UserProfilePage;
