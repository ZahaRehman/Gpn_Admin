
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { CheckCircle, Eye, Building, Mail, Phone, Globe, MapPin, Calendar, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { UserVerificationStatus } from "@/types/status";
import DocumentViewer from "./DocumentViewer";

interface DocumentUrlObject {
  url: string;
  path: string;
  expiresAt: string;
  publicUrl?: string;
}

interface UserDetailsDialogProps {
  user: {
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
  } | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onVerifyUser: (userId: string) => void;
  onDownloadDocuments: (userId: string) => void;
}

export const UserDetailsDialog = ({
  user,
  open,
  onOpenChange,
  onVerifyUser,
  onDownloadDocuments,
}: UserDetailsDialogProps) => {
  if (!user) return null;

  const statusColors = {
    pending: "bg-amber-100 text-amber-800",
    verified: "bg-emerald-100 text-emerald-800",
  };

  // Check if document_urls is not null and has at least one key
  const hasDocuments = user.documents_submitted && 
    user.document_urls && 
    Object.keys(user.document_urls).length > 0;
    
  console.log("User document_urls in UserDetailsDialog:", user.document_urls);
  
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Agency Details</DialogTitle>
          <DialogDescription>
            Review agency information and verification status
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6 py-4">
          {/* Status Section */}
          <div className="flex items-center justify-between">
            <Badge className={`${statusColors[user.status]} capitalize px-3 py-1 text-sm`}>
              {user.status}
            </Badge>
            {user.status === "pending" && (
              <Button 
                onClick={() => onVerifyUser(user.id)}
                className="bg-rea-red hover:bg-rea-red/90 text-white"
              >
                <CheckCircle className="mr-2 h-4 w-4" />
                Verify Agency
              </Button>
            )}
          </div>
          
          <Separator />
          
          {/* Agency Information */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-rea-snowgun-600">
              <Building className="h-4 w-4" />
              <span className="font-medium">{user.name}</span>
            </div>

            <div className="flex items-center gap-2 text-rea-snowgun-600">
              <Globe className="h-4 w-4" />
              <span>{user.website || 'No website provided'}</span>
            </div>
            
            <div className="flex items-center gap-2 text-rea-snowgun-600">
              <User className="h-4 w-4" />
              <span>Contact: {user.contact_name}</span>
            </div>

            <div className="flex items-center gap-2 text-rea-snowgun-600">
              <Phone className="h-4 w-4" />
              <span>{user.phone_number || 'No phone number provided'}</span>
            </div>
            
            <div className="flex items-center gap-2 text-rea-snowgun-600">
              <Mail className="h-4 w-4" />
              <span>{user.contact_email}</span>
            </div>
            
            <div className="flex items-center gap-2 text-rea-snowgun-600">
              <MapPin className="h-4 w-4" />
              <div className="space-y-1">
                <p>{user.full_address}</p>
                <p className="text-sm text-rea-snowgun-500">{user.country}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-2 text-rea-snowgun-600">
              <Calendar className="h-4 w-4" />
              <span>Registered on {new Date(user.registered_date).toLocaleDateString()}</span>
            </div>
          </div>
          
          <Separator />
          
          {/* Documents Section */}
          <div className="space-y-4">
            <h4 className="font-medium text-rea-snowgun-800">Submitted Documents</h4>
            {hasDocuments ? (
              <>
                <p className="text-sm text-rea-snowgun-600 mb-4">
                  The following documents were submitted by the agency:
                </p>
                <DocumentViewer documentUrls={user.document_urls} />
              </>
            ) : (
              <div className="text-center py-4">
                {user.documents_submitted ? 
                  <p>Document URLs are not available.</p> :
                  <p>No documents have been submitted yet.</p>
                }
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default UserDetailsDialog;
