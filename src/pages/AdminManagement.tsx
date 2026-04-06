
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import PageLayout from "@/components/layout/PageLayout";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import {
  Users,
  UserPlus,
  Trash2
} from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import DeleteUserDialog from "@/components/admin/DeleteUserDialog";
import ChangeRoleDialog from "@/components/admin/ChangeRoleDialog";

type AdminUser = {
  id: string;
  email: string;
  name?: string;
  role: string;
  created_at: string;
  updated_at?: string;
};

const ROLES: string[] = ["gpn_admin", "gpn_super_admin"];

const AdminManagement = () => {
  const navigate = useNavigate();
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [newUserEmail, setNewUserEmail] = useState("");
  const [selectedRole, setSelectedRole] = useState<string>("gpn_admin");
  const [currentUserRole, setCurrentUserRole] = useState<string | null>(null);
  const [isInviting, setIsInviting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  
  // Dialog states
  const [deleteDialog, setDeleteDialog] = useState<{
    isOpen: boolean;
    user: AdminUser | null;
  }>({ isOpen: false, user: null });
  
  const [roleDialog, setRoleDialog] = useState<{
    isOpen: boolean;
    user: AdminUser | null;
  }>({ isOpen: false, user: null });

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
        toast.error("Insufficient permissions");
        navigate("/");
        return;
      }

      const role = adminData.role;
      if (role !== "gpn_super_admin") {
        toast.error("Insufficient permissions");
        navigate("/");
        return;
      }

      setCurrentUserRole(role);
      fetchAdminUsers();
    };

    checkUserRole();
  }, [navigate]);

  const fetchAdminUsers = async () => {
    try {
      setIsLoading(true);
      
      const { data, error } = await supabase.functions.invoke("get-admin-users", {
        body: { filter: "all" }
      });
      
      if (error) {
        console.error("Error fetching admin users:", error);
        toast.error("Failed to fetch admin users");
        return;
      }
      
      console.log("Fetched admin users:", data);
      setAdminUsers(data || []);
    } catch (error) {
      console.error("Exception when fetching admin users:", error);
      toast.error("An unexpected error occurred while fetching admin users");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteUser = async (user: AdminUser) => {
    setDeleteDialog({ isOpen: true, user });
  };

  const confirmDeleteUser = async () => {
    if (!deleteDialog.user) return;
    
    try {
      const { error } = await supabase.functions.invoke("delete-admin-user", {
        body: { userId: deleteDialog.user.id }
      });
      
      if (error) {
        console.error("Error deleting user:", error);
        toast.error("Failed to delete user");
        return;
      }
      
      toast.success("User deleted successfully");
      await fetchAdminUsers();
    } catch (err) {
      console.error("Exception when deleting user:", err);
      toast.error("An unexpected error occurred");
    } finally {
      setDeleteDialog({ isOpen: false, user: null });
    }
  };

  const handleChangeRole = async (user: AdminUser) => {
    if (currentUserRole !== "gpn_super_admin") {
      toast.error("Only super admins can change user roles");
      return;
    }
    setRoleDialog({ isOpen: true, user });
  };

  const confirmChangeRole = async (newRole: string) => {
    if (!roleDialog.user) return;
    
    try {
      const { error } = await supabase.functions.invoke("update-admin-role", {
        body: { 
          userId: roleDialog.user.id,
          newRole: newRole
        }
      });
      
      if (error) {
        console.error("Error updating user role:", error);
        toast.error("Failed to update role");
        return;
      }
      
      toast.success("User role updated successfully");
      await fetchAdminUsers();
    } catch (err) {
      console.error("Exception when updating role:", err);
      toast.error("An unexpected error occurred");
    } finally {
      setRoleDialog({ isOpen: false, user: null });
    }
  };

  const handleInviteUser = async () => {
    setIsInviting(true);
    const { data: { user } } = await supabase.auth.getUser();
    const newCode = Math.random().toString(36).substring(2, 10).toUpperCase();

    const { error: codeError } = await supabase
      .from("admin_registration_codes")
      .insert({
        code: newCode,
        role: selectedRole,
        created_by: user?.id,
      });

    if (codeError) {
      toast.error("Failed to generate invitation code");
      setIsInviting(false);
      return;
    }

    try {
      const { data, error } = await supabase.functions.invoke("send-admin-invite", {
        body: {
          email: newUserEmail,
          code: newCode,
          role: selectedRole,
          invited_by: user?.email ?? "",
        },
      });
      
      if (error) {
        throw new Error(error.message || "Could not send invitation email");
      }
      
      toast.success(`Invitation code generated and sent to ${newUserEmail}`);
      setNewUserEmail("");
    } catch (e: any) {
      toast.error(`Failed to send invitation email: ${e.message}`);
    }
    setIsInviting(false);
  };

  if (currentUserRole !== "gpn_super_admin") return null;

  return (
    <PageLayout
      title="Admin User Management"
      description="Manage admin users and roles"
      showSearch={false}
    >
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Invite New Admin</CardTitle>
        </CardHeader>
        <CardContent className="flex gap-4">
          <Input
            placeholder="Email to invite"
            value={newUserEmail}
            onChange={e => setNewUserEmail(e.target.value)}
            className="flex-grow"
          />
          <Select
            value={selectedRole}
            onValueChange={value => setSelectedRole(value)}
          >
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Select Role" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="gpn_admin">GPN Admin</SelectItem>
              <SelectItem value="gpn_super_admin">GPN Super Admin</SelectItem>
            </SelectContent>
          </Select>
          <Button
            onClick={handleInviteUser}
            disabled={!newUserEmail || isInviting}
            className="bg-rea-red hover:bg-rea-red/90"
          >
            {isInviting ? (
              <span className="animate-pulse">Sending...</span>
            ) : (
              <>
                <UserPlus className="mr-2 h-4 w-4" /> Invite
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Current Admin Users</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4">
              <div className="h-12 w-full bg-gray-100 rounded animate-pulse"></div>
              <div className="h-16 w-full bg-gray-100 rounded animate-pulse"></div>
              <div className="h-16 w-full bg-gray-100 rounded animate-pulse"></div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {adminUsers.map(user => (
                  <TableRow key={user.id}>
                    <TableCell>{user.name || "Unknown"}</TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>
                      <span
                        className={`
                          px-2 py-1 rounded-full text-xs font-medium cursor-pointer
                          ${user.role === "gpn_super_admin"
                            ? "bg-purple-100 text-purple-800"
                            : user.role === "gpn_admin"
                              ? "bg-blue-100 text-blue-800"
                              : "bg-green-100 text-green-800"}
                        `}
                        onClick={() => handleChangeRole(user)}
                        title="Click to change role"
                      >
                        {user.role === "gpn_super_admin" ? "GPN Super Admin" : 
                         user.role === "gpn_admin" ? "GPN Admin" : user.role}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleDeleteUser(user)}
                        className="mr-2"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleChangeRole(user)}
                        disabled={currentUserRole !== "gpn_super_admin"}
                      >
                        Edit Roles
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Delete Confirmation Dialog */}
      <DeleteUserDialog
        isOpen={deleteDialog.isOpen}
        onClose={() => setDeleteDialog({ isOpen: false, user: null })}
        onConfirm={confirmDeleteUser}
        userName={deleteDialog.user?.name || ""}
        userEmail={deleteDialog.user?.email || ""}
      />

      {/* Role Change Confirmation Dialog */}
      <ChangeRoleDialog
        isOpen={roleDialog.isOpen}
        onClose={() => setRoleDialog({ isOpen: false, user: null })}
        onConfirm={confirmChangeRole}
        userName={roleDialog.user?.name || ""}
        userEmail={roleDialog.user?.email || ""}
        currentRole={roleDialog.user?.role || "gpn_user"}
      />
    </PageLayout>
  );
};

export default AdminManagement;
