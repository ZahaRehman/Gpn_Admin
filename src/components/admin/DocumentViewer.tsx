
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { FileImage, ZoomIn, X, AlertTriangle, File } from "lucide-react";

interface DocumentUrlObject {
  url: string;
  path: string;
  expiresAt: string;
  publicUrl?: string;
}

interface DocumentViewerProps {
  documentUrls: Record<string, DocumentUrlObject> | null;
}

const DocumentViewer = ({ documentUrls }: DocumentViewerProps) => {
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<{type: string, url: string} | null>(null);
  const [loadingError, setLoadingError] = useState<string | null>(null);
  
  if (!documentUrls || Object.keys(documentUrls).length === 0) {
    return (
      <div className="text-center py-8">
        <FileImage className="mx-auto h-12 w-12 text-rea-snowgun-300 mb-3" />
        <h3 className="font-medium text-lg mb-1">No Documents Available</h3>
        <p className="text-rea-snowgun-500">No document URLs were found for this user.</p>
      </div>
    );
  }
  
  // Extract valid documents with URLs
  const documents = Object.entries(documentUrls).map(([type, urlObj]) => {
    if (!urlObj) return null;
    
    // Make sure we have a valid URL to use - either url or publicUrl
    const documentUrl = urlObj.url || '';
    
    return {
      type,
      documentUrl,
      path: urlObj.path || '',
      expiresAt: urlObj.expiresAt || ''
    };
  }).filter(Boolean);
  
  const handleViewDocument = (docType: string, docUrl: string) => {
    setLoadingError(null);
    
    if (!docUrl) {
      setLoadingError("Document URL is missing");
      return;
    }
    
    // For PDFs, always open in modal for better reading experience
    if (isPdfUrl(docUrl)) {
      setSelectedDocument({
        type: docType,
        url: docUrl
      });
      setIsPreviewOpen(true);
    } else {
      // For images, we already show a preview, but allow fullscreen viewing
      setSelectedDocument({
        type: docType,
        url: docUrl
      });
      setIsPreviewOpen(true);
    }
  };
  
  const isPdfUrl = (url: string): boolean => {
    return url.toLowerCase().endsWith('.pdf') || 
           url.toLowerCase().includes('.pdf?') ||
           url.toLowerCase().includes('content-type=application%2fpdf');
  };
  
  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {documents.length > 0 ? (
          documents.map((doc, index) => {
            if (!doc) return null;
            
            // Extract filename from path safely
            const pathParts = doc.path ? doc.path.split('/') : [];
            const filename = pathParts.length > 0 ? pathParts[pathParts.length - 1] : 'document';
            const docType = doc.type.replace(/_/g, ' ');
            const isPdf = isPdfUrl(doc.documentUrl);
            
            return (
              <Card key={index} className="overflow-hidden">
                <CardContent className="p-4">
                  <h3 className="font-medium capitalize mb-2">{docType}</h3>
                  <p className="text-sm text-rea-snowgun-500 truncate mb-3">
                    {filename}
                  </p>
                  
                  <div className="relative w-full h-56 bg-rea-snowgun-50 rounded-md overflow-hidden">
                    {isPdf ? (
                      <div className="w-full h-full flex flex-col items-center justify-center">
                        <File className="h-16 w-16 text-rea-snowgun-300 mb-2" />
                        <p className="text-sm text-rea-snowgun-500">PDF Document</p>
                      </div>
                    ) : (
                      <img 
                        src={doc.documentUrl}
                        alt={`${docType} document`}
                        className="w-full h-full object-contain"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.src = 'https://placehold.co/600x400?text=Preview+Unavailable';
                        }}
                      />
                    )}
                  </div>
                </CardContent>
                <CardFooter className="p-4 pt-1">
                  <Button 
                    className="w-full"
                    onClick={() => handleViewDocument(docType, doc.documentUrl)}
                  >
                    <ZoomIn className="h-4 w-4 mr-2" />
                    View {isPdf ? "PDF" : "Fullscreen"}
                  </Button>
                </CardFooter>
              </Card>
            );
          })
        ) : (
          <div className="col-span-2 text-center py-6">
            <AlertTriangle className="mx-auto h-8 w-8 text-amber-500 mb-2" />
            <p className="text-rea-snowgun-600">Document URLs are available but file paths are missing.</p>
          </div>
        )}
      </div>
      
      <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="capitalize">
              {selectedDocument?.type} Document
            </DialogTitle>
          </DialogHeader>
          <div className="flex flex-col items-center">
            {loadingError ? (
              <div className="bg-red-50 border border-red-200 rounded-md p-4 my-4 text-center">
                <AlertTriangle className="mx-auto h-8 w-8 text-red-500 mb-2" />
                <p className="text-red-700">{loadingError}</p>
              </div>
            ) : selectedDocument?.url ? (
              isPdfUrl(selectedDocument.url) ? (
                <div className="relative w-full h-[70vh] overflow-hidden flex justify-center">
                  <iframe
                    src={selectedDocument.url}
                    className="w-full h-full border-0"
                    title={`${selectedDocument.type} document preview`}
                    onError={() => {
                      setLoadingError("Failed to load PDF document");
                      console.error("Failed to load PDF:", selectedDocument.url);
                    }}
                  />
                </div>
              ) : (
                <div className="relative w-full max-h-[70vh] overflow-hidden flex justify-center">
                  <img 
                    src={selectedDocument.url} 
                    alt={`${selectedDocument.type} document`}
                    className="max-w-full max-h-[70vh] object-contain"
                    onError={(e) => {
                      console.error(`Failed to load document image:`, selectedDocument.url);
                      const target = e.target as HTMLImageElement;
                      target.src = 'https://placehold.co/600x400?text=Document+Preview+Unavailable';
                      setLoadingError("Failed to load document image");
                    }}
                  />
                </div>
              )
            ) : (
              <div className="bg-rea-snowgun-100 rounded-md p-8 my-4 text-center">
                <FileImage className="mx-auto h-12 w-12 text-rea-snowgun-400 mb-3" />
                <p>Loading document preview...</p>
              </div>
            )}
            <div className="mt-4 flex gap-2">
              {selectedDocument?.url && !loadingError && (
                <Button asChild>
                  <a 
                    href={selectedDocument.url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="inline-flex items-center"
                  >
                    <ZoomIn className="h-4 w-4 mr-2" />
                    Open Full Size
                  </a>
                </Button>
              )}
              <Button variant="ghost" onClick={() => setIsPreviewOpen(false)}>
                <X className="h-4 w-4 mr-2" />
                Close
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default DocumentViewer;
