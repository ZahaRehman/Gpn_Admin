
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, UserPlus, Users } from "lucide-react";
import { toast } from "sonner";
import PageLayout from "@/components/layout/PageLayout";
import { supabase } from "@/integrations/supabase/client";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useNavigate } from "react-router-dom";

interface AdminUser {
  id: string;
  email: string;
  name?: string;
  role: string;
  created_at: string;
  updated_at: string;
}

const AdminManagementPage = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const navigate = useNavigate();
  
  const { data: adminUsers = [], isLoading } = useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => {
      try {
        // We need to use functions.invoke to access auth.users since we can't query it directly
        const { data, error } = await supabase.functions.invoke("get-admin-users", {
          body: { filter: "all" }
        });
        
        if (error) {
          console.error("Error fetching admin users:", error);
          toast.error("Failed to fetch admin users");
          return [];
        }
        
        console.log("Fetched admin users:", data);
        return data as AdminUser[];
      } catch (err) {
        console.error("Exception when fetching admin users:", err);
        toast.error("An unexpected error occurred while fetching admin users");
        return [];
      }
    },
  });

  const filteredUsers = adminUsers.filter(user => 
    user.email?.toLowerCase().includes(searchQuery.toLowerCase()) || 
    user.name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleCreateAdmin = () => {
    navigate('/admin/invites/new');
  };

  return (
    <PageLayout 
      title="Admin Management" 
      description="Manage admin users and permissions"
      showSearch={false}
    >
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row gap-4 justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search administrators..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 border-gray-300"
            />
          </div>
          
          <Button 
            className="bg-blue-600 hover:bg-blue-700 text-white gap-2"
            onClick={handleCreateAdmin}
          >
            <UserPlus className="h-4 w-4" />
            Add Admin
          </Button>
        </div>

        {isLoading ? (
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
            <div className="h-12 w-full bg-gray-100 rounded animate-pulse mb-4"></div>
            <div className="h-16 w-full bg-gray-100 rounded animate-pulse mb-2"></div>
            <div className="h-16 w-full bg-gray-100 rounded animate-pulse mb-2"></div>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
            <div className="text-center py-8">
              <Users className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-lg font-medium text-gray-900">No admin users found</h3>
              <p className="mt-1 text-gray-500">
                {searchQuery ? 
                  "Try adjusting your search criteria" : 
                  "Start by adding your first admin user"}
              </p>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Created</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.map((user) => (
                  <TableRow key={user.id}>
                     <TableCell className="font-medium">
                       {user.name || "Unknown"}
                     </TableCell>
                     <TableCell>{user.email}</TableCell>
                     <TableCell>
                       <Badge 
                         className={
                           user.role === 'gpn_super_admin' 
                             ? 'bg-purple-100 text-purple-800' 
                             : 'bg-blue-100 text-blue-800'
                         }
                       >
                         {user.role === 'gpn_super_admin' ? 'GPN Super Admin' : 
                          user.role === 'gpn_admin' ? 'GPN Admin' : user.role}
                       </Badge>
                     </TableCell>
                    <TableCell>
                      {new Date(user.created_at).toLocaleDateString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </PageLayout>
  );
};

export default AdminManagementPage;
