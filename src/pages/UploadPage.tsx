
import React from "react";
import PageLayout from "@/components/layout/PageLayout";
import { BulkUpload } from "@/components/upload/BulkUpload";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { InfoIcon } from "lucide-react";

const UploadPage = () => {
  return (
    <PageLayout
      title="Bulk Upload & Auto Feed"
      description="Upload your property XML files or set up an automated SFTP feed."
    >
      <Alert className="mb-6 border-amber-200 bg-amber-50">
        <InfoIcon className="h-5 w-5 text-amber-600" />
        <AlertTitle className="text-amber-800 font-medium">Publishing Process</AlertTitle>
        <AlertDescription className="text-amber-700">
          The system only uses the latest uploaded or auto-fed XML file for publishing. All properties in this file will replace your existing published properties from previous uploads. Check "Current File Status" to monitor status.
        </AlertDescription>
      </Alert>
      
      <BulkUpload />
    </PageLayout>
  );
};

export default UploadPage;
