
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Eye, CheckCircle, MoreVertical, Loader2, Building2, Mail, MapPin, Calendar, FileCheck, CreditCard } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { verifyAgencyUser } from "@/utils/verifyAgency";
import { Badge } from "@/components/ui/badge";
import { UserVerificationStatus, User, DocumentUrlObject } from "@/types/status";
import { toast } from "@/components/ui/use-toast";
import { supabase } from "@/integrations/supabase/client";


interface UsersTableProps {
  users: User[];
  onViewDetails: (user: User) => void;
  onVerifyUser: (userId: string) => Promise<void>;
  isVerifying?: boolean;
}

export const UsersTable = ({ 
  users,
  onViewDetails,
  onVerifyUser,
  isVerifying = false
}: UsersTableProps) => {
  const navigate = useNavigate();
  const [isVerifyDialogOpen, setIsVerifyDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [processingUserId, setProcessingUserId] = useState<string | null>(null);
  const [verificationError, setVerificationError] = useState<{ message: string, step: string } | null>(null);
  
  const getStatusBadge = (status: UserVerificationStatus) => {
    const statusConfig = {
      pending: { className: "bg-amber-100 text-amber-800 hover:bg-amber-100", label: "Pending" },
      verified: { className: "bg-emerald-100 text-emerald-800 hover:bg-emerald-100", label: "Verified" },
    };
    const config = statusConfig[status] || statusConfig.pending;
    return <Badge className={config.className}>{config.label}</Badge>;
  };

  const getSetupFeeBadge = (isPaid: boolean | null | undefined) => {
    return (
      <Badge className={isPaid ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-100" : "bg-gray-100 text-gray-800 hover:bg-gray-100"}>
        {isPaid ? "Paid" : "Unpaid"}
      </Badge>
    );
  };

  const getDocumentsBadge = (submitted: boolean) => {
    return (
      <Badge className={submitted ? "bg-blue-100 text-blue-800 hover:bg-blue-100" : "bg-gray-100 text-gray-800 hover:bg-gray-100"}>
        {submitted ? "Submitted" : "Not Submitted"}
      </Badge>
    );
  };

  const handleVerifyClick = (user: User, e: React.MouseEvent) => {
    e.stopPropagation();

    // Hard guard: never allow verification unless setup fee is paid
    if (user.subscriptions?.setup_paid !== true) {
      toast({
        variant: "destructive",
        title: "Setup fee required",
        description: "This user cannot be verified until the setup fee is paid.",
      });
      return;
    }

    setSelectedUser(user);
    setVerificationError(null);
    setIsVerifyDialogOpen(true);
  };

  const handleCloseDialog = () => {
    if (!isLoading) {
      setIsVerifyDialogOpen(false);
      // Small delay to ensure smooth closing before resetting selected user
      setTimeout(() => {
        setSelectedUser(null);
        setVerificationError(null);
      }, 100);
    }
  };

  const getErrorMessage = (step: string, details: string) => {
    switch(step) {
      case 'create_user':
        return `Failed to create user account: ${details}`;
      case 'send_email':
        return `User account created but failed to send welcome email: ${details}`;
      case 'update_status':
        return `User account created and email sent, but failed to update status in database: ${details}`;
      default:
        return `Verification failed: ${details}`;
    }
  };

  
const handleVerifyConfirm = async () => {
  if (!selectedUser) return;

  // Double guard in case UI state is stale
  if (selectedUser.subscriptions?.setup_paid !== true) {
    toast({
      variant: "destructive",
      title: "Setup fee required",
      description: "This user cannot be verified until the setup fee is paid.",
    });
    return;
  }

  try {
    setIsLoading(true);
    setProcessingUserId(selectedUser.id);
    setVerificationError(null);

    const result = await verifyAgencyUser(selectedUser);

    if (!result.success) {
      setVerificationError({
        message: result.message,
        step: result.step || "unknown"
      });

      toast({
        variant: "destructive",
        title: "Verification Error",
        description: result.message
      });
      return;
    }

    toast({
      title: "Success",
      description: result.message
    });

    await onVerifyUser(selectedUser.id);
  } catch (error) {
    console.error('Verification error:', error);
    setVerificationError({
      message: "An unexpected error occurred",
      step: "unknown"
    });
    toast({
      variant: "destructive",
      title: "Unexpected error",
      description: "An unexpected error occurred while verifying the user"
    });
  } finally {
    setIsLoading(false);
    setIsVerifyDialogOpen(false);

    setTimeout(() => {
      setProcessingUserId(null);
      setSelectedUser(null);
    }, 300);
  }
};
  const handleRowClick = (user: User) => {
    // Prevent navigation if we're in the middle of processing a user
    if (processingUserId === null) {
      navigate(`/admin/users/${user.id}`);
    }
  };

  const getStepActionMessage = (step: string) => {
    switch(step) {
      case 'create_user':
        return "Please check if the user already exists or if there are issues with the SFTP API.";
      case 'send_email':
        return "Check email service configuration and try again.";
      case 'update_status':
        return "The verification email was sent, but the database couldn't be updated. Check database permissions.";
      default:
        return "Please try again or contact technical support.";
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="font-semibold">Agency</TableHead>
              <TableHead className="font-semibold">Contact</TableHead>
              <TableHead className="font-semibold">Location</TableHead>
              <TableHead className="font-semibold">Registered</TableHead>
              <TableHead className="font-semibold">Status</TableHead>
              <TableHead className="font-semibold">Setup Fee</TableHead>
              <TableHead className="font-semibold">Documents</TableHead>
              <TableHead className="text-right font-semibold">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                  No users found matching the current filters.
                </TableCell>
              </TableRow>
            ) : (
              users.map((user) => (
                <TableRow 
                  key={user.id} 
                  className={`${processingUserId === user.id ? 'opacity-60' : 'hover:bg-muted/50 cursor-pointer'} transition-colors`} 
                  onClick={() => handleRowClick(user)}
                >
                  <TableCell>
                    <div className="flex items-start gap-3">
                      <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                        {processingUserId === user.id ? (
                          <Loader2 className="h-5 w-5 animate-spin text-primary" />
                        ) : (
                          <Building2 className="h-5 w-5 text-primary" />
                        )}
                      </div>
                      <div className="space-y-1 min-w-0">
                        <div className="font-medium truncate">{user.name}</div>
                        <div className="text-sm text-muted-foreground truncate flex items-center gap-1">
                          <Mail className="h-3 w-3 flex-shrink-0" />
                          {user.email}
                        </div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <div className="font-medium text-sm">{user.contact_name}</div>
                      <div className="text-sm text-muted-foreground">{user.contact_email}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      <MapPin className="h-3.5 w-3.5 flex-shrink-0" />
                      <span>{user.country || 'Not specified'}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      <Calendar className="h-3.5 w-3.5 flex-shrink-0" />
                      <span>{formatDate(user.registered_date)}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {getStatusBadge(user.status)}
                  </TableCell>
                  <TableCell>
                    {getSetupFeeBadge(user.subscriptions?.setup_paid)}
                  </TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    {user.documents_submitted ? (
                      <Button 
                        variant="ghost" 
                        size="sm"
                        className="text-primary hover:text-primary/80 gap-1.5 -ml-2"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/admin/users/${user.id}`);
                        }}
                        disabled={processingUserId !== null}
                      >
                        <FileCheck className="h-4 w-4" />
                        View
                      </Button>
                    ) : (
                      <span className="text-sm text-muted-foreground">
                        Not submitted
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="h-8 w-8 p-0" 
                          onClick={(e) => e.stopPropagation()}
                          disabled={processingUserId !== null}
                        >
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={(e) => {
                          e.stopPropagation();
                          if (processingUserId === null) {
                            navigate(`/admin/users/${user.id}`);
                          }
                        }}>
                          <Eye className="mr-2 h-4 w-4" />
                          View Details
                        </DropdownMenuItem>
                        {user.status === "pending" && (
                          <>
                            <DropdownMenuSeparator />
                            {user.subscriptions?.setup_paid ? (
                              <DropdownMenuItem onClick={(e) => handleVerifyClick(user, e)}>
                                <CheckCircle className="mr-2 h-4 w-4" />
                                Verify User
                              </DropdownMenuItem>
                            ) : (
                              <DropdownMenuItem 
                                disabled 
                                className="opacity-50 cursor-not-allowed"
                              >
                                <CheckCircle className="mr-2 h-4 w-4" />
                                <span className="flex flex-col items-start">
                                  <span>Verify User</span>
                                  <span className="text-xs text-muted-foreground">Setup fee unpaid</span>
                                </span>
                              </DropdownMenuItem>
                            )}
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <AlertDialog open={isVerifyDialogOpen} onOpenChange={handleCloseDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Verify Agency User</AlertDialogTitle>
            <AlertDialogDescription>
              {verificationError ? (
                <div className="space-y-2">
                  <p className="text-red-500 font-medium">{verificationError.message}</p>
                  <p className="text-sm">Recommended action: {getStepActionMessage(verificationError.step)}</p>
                </div>
              ) : (
                `Are you sure you want to verify ${selectedUser?.name}? This action cannot be undone.`
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isLoading}>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={(e) => {
                e.preventDefault();
                handleVerifyConfirm();
              }} 
              disabled={isLoading}
              className={isLoading ? "opacity-70 cursor-not-allowed" : ""}
            >
              {isLoading ? (
                <div className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Verifying...
                </div>
              ) : (
                "Verify User"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default UsersTable;
