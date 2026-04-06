
import { useState } from "react";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { MainContent } from "@/components/layout/MainContent";
import { AddProperty } from "@/components/upload/AddProperty";
import { Card, CardContent } from "@/components/ui/card";
import { Wand2 } from "lucide-react";
import PropertyUrlExtractor from "@/components/upload/PropertyUrlExtractor";
import { toast } from "sonner";

const AddPropertyPage = () => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [extractedData, setExtractedData] = useState<any | null>(null);
  const [formHasData, setFormHasData] = useState(false);
  
  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  const handleExtractedData = (data: any) => {
    if (formHasData) {
      // If form already has data, ask user whether to replace or only fill empty fields
      toast(
        "Form already has data",
        {
          description: "What would you like to do with the extracted data?",
          action: {
            label: "Replace All",
            onClick: () => {
              setExtractedData(data);
              toast.success("All form data replaced with extracted data");
            },
          },
          cancel: {
            label: "Fill Empty Fields Only",
            onClick: () => {
              // In a real implementation, we'd merge only empty fields
              setExtractedData({...data, _fillEmptyOnly: true});
              toast.success("Only empty fields filled with extracted data");
            },
          },
        }
      );
    } else {
      setExtractedData(data);
      toast.success("Form populated with extracted data");
    }
  };

  const handleFormDataChange = () => {
    setFormHasData(true);
  };
  
  return (
    <div className="min-h-screen bg-gray-50">
      <Header toggleSidebar={toggleSidebar} isLoggedIn={true} showSearch={false} />
      <Sidebar isOpen={sidebarOpen} toggle={toggleSidebar} />
      <MainContent sidebarOpen={sidebarOpen}>
        <div className="mb-6">
          <h1 className="text-3xl font-medium text-gray-900">Add Property</h1>
          <p className="text-gray-600 mt-2">
            List a property on realestate.com.au/international. Add details manually or use our AI to extract from an existing URL.
          </p>
        </div>

        {/* URL extraction section always visible at the top */}
        <Card className="border-gray-200 shadow-sm mb-8">
          <CardContent className="p-6">
            <PropertyUrlExtractor onExtractedData={handleExtractedData} />
          </CardContent>
        </Card>
        
        <Card className="border-gray-200 shadow-sm">
          <CardContent className="p-0">
            <AddProperty 
              isInternational={true} 
              initialData={extractedData} 
              onFormDataChange={handleFormDataChange}
            />
          </CardContent>
        </Card>
      </MainContent>
    </div>
  );
};

export default AddPropertyPage;
