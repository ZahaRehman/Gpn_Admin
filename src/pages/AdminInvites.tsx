
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import PageLayout from "@/components/layout/PageLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { UserPlus, Copy, Check } from "lucide-react";

interface InviteCode {
  id: string;
  code: string;
  role: string;
  created_at: string;
  is_used: boolean;
  used_by: string | null;
  created_by: string | null;
}

const AdminInvites = () => {
  const [loading, setLoading] = useState(false);
  const [selectedRole, setSelectedRole] = useState("gpn_admin");
  const [currentUserRole, setCurrentUserRole] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  
  // Get current user role
  useEffect(() => {
    const checkUserRole = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (session?.user) {
        const { data, error } = await supabase
          .from("admin_users")
          .select("role")
          .eq("id", session.user.id)
          .single();
          
        if (data) {
          setCurrentUserRole(data.role);
        }
        
        if (error) {
          console.error("Error fetching user role:", error);
        }
      }
    };
    
    checkUserRole();
  }, []);

  // Fetch all invite codes
  const { data: inviteCodes = [], refetch } = useQuery({
    queryKey: ['invite-codes'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('admin_registration_codes')
        .select('*')
        .order('created_at', { ascending: false });
        
      if (error) {
        toast.error("Failed to fetch invite codes");
        return [];
      }
      
      return data as InviteCode[];
    },
  });
  
  const generateRandomCode = () => {
    return Math.random().toString(36).substring(2, 10).toUpperCase();
  };
  
  const handleCreateInvite = async () => {
    if (currentUserRole !== 'gpn_super_admin') {
      toast.error("Only super admins can create invite codes");
      return;
    }
    
    setLoading(true);
    
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        toast.error("You must be logged in to create invite codes");
        setLoading(false);
        return;
      }
      
      const newCode = generateRandomCode();
      
      const { error } = await supabase
        .from('admin_registration_codes')
        .insert([
          { 
            code: newCode, 
            role: selectedRole,
            created_by: session.user.id
          }
        ]);
        
      if (error) {
        toast.error("Failed to create invite code");
        console.error(error);
      } else {
        toast.success(`Invite code created: ${newCode}`);
        refetch();
      }
    } catch (error) {
      console.error("Error creating invite:", error);
      toast.error("An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };
  
  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    toast.success("Code copied to clipboard");
    
    setTimeout(() => {
      setCopiedCode(null);
    }, 2000);
  };

  return (
    <PageLayout
      title="Admin Invitations"
      description="Create and manage admin invitation codes"
      showSearch={false}
    >
      {currentUserRole !== 'gpn_super_admin' && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 p-4 rounded-md mb-6">
          <p>You do not have permission to create new invite codes. Only super admins can perform this action.</p>
        </div>
      )}
      
      <Card className="mb-8">
        <CardHeader className="pb-3">
          <CardTitle>Create New Admin Invite</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4 items-end">
            <div className="flex-1 space-y-2">
              <label htmlFor="role-select" className="text-sm font-medium text-rea-snowgun-700">
                Admin Role
              </label>
              <Select
                value={selectedRole}
                onValueChange={setSelectedRole}
                disabled={currentUserRole !== 'gpn_super_admin'}
              >
                <SelectTrigger id="role-select" className="w-full">
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="gpn_admin">GPN Admin</SelectItem>
                  <SelectItem value="gpn_super_admin">GPN Super Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Button 
                onClick={handleCreateInvite}
                disabled={loading || currentUserRole !== 'gpn_super_admin'}
                className="bg-rea-red hover:bg-rea-red/90 text-white"
              >
                <UserPlus className="mr-2 h-4 w-4" />
                {loading ? "Creating..." : "Generate Invite Code"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader className="pb-3">
          <CardTitle>Invite Codes</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invite Code</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-24"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {inviteCodes.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-6 text-rea-snowgun-500">
                      No invite codes found.
                    </TableCell>
                  </TableRow>
                ) : (
                  inviteCodes.map((inviteCode) => (
                    <TableRow key={inviteCode.id}>
                      <TableCell className="font-mono text-sm">{inviteCode.code}</TableCell>
                      <TableCell>
                        <span className="capitalize">{inviteCode.role.replace('gpn_', '')}</span>
                      </TableCell>
                      <TableCell>{new Date(inviteCode.created_at).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          inviteCode.is_used 
                            ? 'bg-rea-snowgun-100 text-rea-snowgun-700' 
                            : 'bg-green-100 text-green-700'
                        }`}>
                          {inviteCode.is_used ? 'Used' : 'Available'}
                        </span>
                      </TableCell>
                      <TableCell>
                        {!inviteCode.is_used && (
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="h-8 w-8 p-0"
                            onClick={() => copyCode(inviteCode.code)}
                          >
                            {copiedCode === inviteCode.code ? (
                              <Check className="h-4 w-4 text-green-600" />
                            ) : (
                              <Copy className="h-4 w-4" />
                            )}
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </PageLayout>
  );
};

export default AdminInvites;
