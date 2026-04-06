
import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface ChangeRoleDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (newRole: string) => void;
  userName: string;
  userEmail: string;
  currentRole: string;
}

const ROLES = [
  { value: "gpn_admin", label: "GPN Admin" },
  { value: "gpn_super_admin", label: "GPN Super Admin" },
];

const ChangeRoleDialog: React.FC<ChangeRoleDialogProps> = ({
  isOpen,
  onClose,
  onConfirm,
  userName,
  userEmail,
  currentRole,
}) => {
  const [selectedRole, setSelectedRole] = useState(currentRole);

  const handleConfirm = () => {
    if (selectedRole && selectedRole !== currentRole) {
      onConfirm(selectedRole);
    }
  };

  const currentRoleLabel = ROLES.find(role => role.value === currentRole)?.label || currentRole;
  const newRoleLabel = ROLES.find(role => role.value === selectedRole)?.label || selectedRole;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Change User Role</DialogTitle>
          <DialogDescription>
            You are about to change the role of{" "}
            <strong>{userName || "Unknown"}</strong> ({userEmail}) from{" "}
            <strong>{currentRoleLabel}</strong> to{" "}
            <strong>{newRoleLabel}</strong>.
          </DialogDescription>
        </DialogHeader>
        
        <div className="py-4">
          <label className="text-sm font-medium mb-2 block">Select New Role:</label>
          <Select value={selectedRole} onValueChange={setSelectedRole}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ROLES.map((role) => (
                <SelectItem key={role.value} value={role.value}>
                  {role.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button 
            onClick={handleConfirm}
            disabled={selectedRole === currentRole}
            className="bg-blue-600 hover:bg-blue-700"
          >
            Change Role
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ChangeRoleDialog;
