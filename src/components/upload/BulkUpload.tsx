import { useState } from "react";
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@/components/ui/table";
import { toast } from "sonner";
import { 
  AlertCircle,
  AlertTriangle,
  CheckCircle2, 
  ChevronDown, 
  Clock, 
  Download, 
  Eye, 
  File, 
  HelpCircle,
  InfoIcon,
  RefreshCw, 
  Trash2, 
  Upload,
  XCircle
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export const BulkUpload = () => {
  const [dragActive, setDragActive] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<
    Array<{
      name: string;
      time: Date;
      status: "processing" | "success" | "failed";
      processed?: number;
      total?: number;
    }>
  >([
    {
      name: "properties-march-2023.xml",
      time: new Date(2023, 2, 15, 10, 30),
      status: "success",
      processed: 42,
      total: 42
    },
    {
      name: "properties-april-2023.xml",
      time: new Date(2023, 3, 10, 14, 15),
      status: "failed",
      processed: 38,
      total: 45
    }
  ]);

  const handleDrag = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    const files = e.dataTransfer.files;
    
    if (files && files[0]) {
      // Check if file is XML
      if (!files[0].name.endsWith('.xml')) {
        toast.error('Please upload XML files only');
        return;
      }
      
      // Add file to the list
      const newFile = {
        name: files[0].name,
        time: new Date(),
        status: "processing" as const,
      };
      
      setUploadedFiles([newFile, ...uploadedFiles]);
      
      // Simulate processing
      setTimeout(() => {
        setUploadedFiles(prev => {
          const updated = [...prev];
          const fileIndex = updated.findIndex(f => f.name === newFile.name && f.time === newFile.time);
          
          if (fileIndex !== -1) {
            updated[fileIndex] = {
              ...updated[fileIndex],
              status: "success",
              processed: 28,
              total: 28
            };
          }
          
          return updated;
        });
        
        toast.success(`${files[0].name} processed successfully`);
      }, 3000);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    
    const files = e.target.files;
    
    if (files && files[0]) {
      // Check if file is XML
      if (!files[0].name.endsWith('.xml')) {
        toast.error('Please upload XML files only');
        return;
      }
      
      // Add file to the list
      const newFile = {
        name: files[0].name,
        time: new Date(),
        status: "processing" as const,
      };
      
      setUploadedFiles([newFile, ...uploadedFiles]);
      
      // Simulate processing
      setTimeout(() => {
        setUploadedFiles(prev => {
          const updated = [...prev];
          const fileIndex = updated.findIndex(f => f.name === newFile.name && f.time === newFile.time);
          
          if (fileIndex !== -1) {
            updated[fileIndex] = {
              ...updated[fileIndex],
              status: "success",
              processed: 15,
              total: 15
            };
          }
          
          return updated;
        });
        
        toast.success(`${files[0].name} processed successfully`);
      }, 3000);
    }
  };

  const deleteFile = (fileName: string, time: Date) => {
    setUploadedFiles(prev => prev.filter(file => !(file.name === fileName && file.time === time)));
    toast.success(`${fileName} deleted`);
  };

  const retryFile = (fileName: string, time: Date) => {
    setUploadedFiles(prev => {
      const updated = [...prev];
      const fileIndex = updated.findIndex(f => f.name === fileName && f.time === time);
      
      if (fileIndex !== -1) {
        updated[fileIndex] = {
          ...updated[fileIndex],
          status: "processing"
        };
      }
      
      return updated;
    });
    
    // Simulate processing
    setTimeout(() => {
      setUploadedFiles(prev => {
        const updated = [...prev];
        const fileIndex = updated.findIndex(f => f.name === fileName && f.time === time);
        
        if (fileIndex !== -1) {
          updated[fileIndex] = {
            ...updated[fileIndex],
            status: "success",
            processed: updated[fileIndex].total,
            total: updated[fileIndex].total
          };
        }
        
        return updated;
      });
      
      toast.success(`${fileName} processed successfully`);
    }, 2000);
  };

  return (
    <div className="space-y-8">
      <Tabs defaultValue="manual" className="w-full">
        <TabsList className="mb-6">
          <TabsTrigger value="manual">Manual Upload</TabsTrigger>
          <TabsTrigger value="sftp">SFTP Auto Feed</TabsTrigger>
          <TabsTrigger value="status">Current File Status</TabsTrigger>
        </TabsList>
        
        <TabsContent value="manual">
          <Card className="border-rea-snowgun-200">
            <CardHeader>
              <CardTitle>Upload XML File</CardTitle>
              <CardDescription>
                Upload your property XML file for processing. Max file size: 50MB.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <Alert className="border-amber-200 bg-amber-50 mb-4">
                <InfoIcon className="h-5 w-5 text-amber-600" />
                <AlertTitle className="text-amber-800 font-medium">Important</AlertTitle>
                <AlertDescription className="text-amber-700">
                  Your uploaded listings will replace your existing active listings. Make sure your XML file contains all properties you want to be live.
                </AlertDescription>
              </Alert>
              
              <div 
                className={`border-2 ${dragActive ? 'border-rea-red bg-rea-red/5' : 'border-dashed border-rea-snowgun-200'} rounded-lg p-8 text-center transition-colors`}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
              >
                <div className="flex flex-col items-center justify-center">
                  <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 ${dragActive ? 'bg-rea-red/10' : 'bg-rea-snowgun-50'}`}>
                    <Upload className={`h-8 w-8 ${dragActive ? 'text-rea-red' : 'text-rea-snowgun-400'}`} />
                  </div>
                  
                  <h3 className="text-lg font-medium text-rea-snowgun-700 mb-2">
                    Drag & Drop XML File Here
                  </h3>
                  
                  <p className="text-sm text-rea-snowgun-500 mb-4">
                    or click to browse from your computer
                  </p>
                  
                  <Label 
                    htmlFor="file-upload" 
                    className="bg-rea-red hover:bg-rea-red/90 text-white px-4 py-2 rounded-md cursor-pointer inline-flex items-center gap-2"
                  >
                    <Upload className="h-4 w-4" />
                    Browse Files
                  </Label>
                  <Input
                    id="file-upload"
                    type="file"
                    className="hidden"
                    accept=".xml"
                    onChange={handleFileInput}
                  />
                  
                  <p className="mt-4 text-xs text-rea-snowgun-500">
                    Supported format: .XML only (max 50MB)
                  </p>
                </div>
              </div>
              
              <div className="mt-8">
                <h3 className="text-lg font-medium text-rea-snowgun-700 mb-4">Upload History</h3>
                
                <div className="border rounded-md overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>File Name</TableHead>
                        <TableHead>Upload Time</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Processed</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {uploadedFiles.map((file, index) => (
                        <TableRow key={index}>
                          <TableCell className="font-medium flex items-center gap-2">
                            <File className="h-4 w-4 text-rea-snowgun-400" />
                            {file.name}
                          </TableCell>
                          <TableCell>
                            {file.time.toLocaleString()}
                          </TableCell>
                          <TableCell>
                            {file.status === "processing" && (
                              <div className="flex items-center gap-1">
                                <Clock className="h-4 w-4 text-rea-snowgun-500" /> 
                                <span className="text-rea-snowgun-500">Processing</span>
                              </div>
                            )}
                            {file.status === "success" && (
                              <div className="flex items-center gap-1">
                                <CheckCircle2 className="h-4 w-4 text-green-500" /> 
                                <span className="text-green-500">Success</span>
                              </div>
                            )}
                            {file.status === "failed" && (
                              <div className="flex items-center gap-1">
                                <AlertCircle className="h-4 w-4 text-red-500" /> 
                                <span className="text-red-500">Failed</span>
                              </div>
                            )}
                          </TableCell>
                          <TableCell>
                            {file.processed !== undefined && file.total !== undefined && (
                              <span>{file.processed}/{file.total} properties</span>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              {file.status === "failed" && (
                                <Button 
                                  size="sm" 
                                  variant="outline" 
                                  onClick={() => retryFile(file.name, file.time)}
                                  className="h-8 gap-1"
                                >
                                  <RefreshCw className="h-3 w-3" />
                                  Retry
                                </Button>
                              )}
                              
                              {file.status === "failed" && (
                                <Button 
                                  size="sm" 
                                  variant="outline" 
                                  className="h-8 gap-1"
                                >
                                  <Eye className="h-3 w-3" />
                                  Errors
                                </Button>
                              )}
                              
                              <Button 
                                size="sm" 
                                variant="outline" 
                                onClick={() => deleteFile(file.name, file.time)}
                                className="h-8 text-red-500 hover:text-red-600 hover:bg-red-50"
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                      
                      {uploadedFiles.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center py-6 text-rea-snowgun-500">
                            No files uploaded yet
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="sftp">
          <Card className="border-rea-snowgun-200">
            <CardHeader>
              <CardTitle>Auto Feed (SFTP Setup)</CardTitle>
              <CardDescription>
                Configure your property management system to automatically upload listings via SFTP.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <Alert className="border-blue-200 bg-blue-50 mb-4">
                <InfoIcon className="h-5 w-5 text-blue-600" />
                <AlertTitle className="text-blue-800 font-medium">Auto Feed Setup (SFTP)</AlertTitle>
                <AlertDescription className="text-blue-700">
                  Connect your property management software directly to our SFTP server for automated publishing. This replaces manual uploads with an automated feed that keeps your listings up to date.
                </AlertDescription>
              </Alert>
              
              <div className="bg-rea-snowgun-50 p-6 rounded-lg border border-rea-snowgun-200">
                <h3 className="text-lg font-medium text-rea-snowgun-700 mb-4">Your SFTP Credentials</h3>
                
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <Label className="text-rea-snowgun-500 text-sm">Host</Label>
                      <div className="flex items-center gap-2 mt-1">
                        <div className="bg-white border border-rea-snowgun-200 rounded px-3 py-2 flex-1 font-mono text-sm">
                          sftp.realestate.com
                        </div>
                        <Button variant="ghost" size="sm" className="h-9 w-9 p-0">
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M8 7H5C3.9 7 3 7.9 3 9V18C3 19.1 3.9 20 5 20H16C17.1 20 18 19.1 18 18V15M11 3H16M16 3V8M16 3L6 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        </Button>
                      </div>
                    </div>
                    
                    <div>
                      <Label className="text-rea-snowgun-500 text-sm">Username</Label>
                      <div className="flex items-center gap-2 mt-1">
                        <div className="bg-white border border-rea-snowgun-200 rounded px-3 py-2 flex-1 font-mono text-sm">
                          agency_53872
                        </div>
                        <Button variant="ghost" size="sm" className="h-9 w-9 p-0">
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M8 7H5C3.9 7 3 7.9 3 9V18C3 19.1 3.9 20 5 20H16C17.1 20 18 19.1 18 18V15M11 3H16M16 3V8M16 3L6 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        </Button>
                      </div>
                    </div>
                    
                    <div>
                      <Label className="text-rea-snowgun-500 text-sm">Password</Label>
                      <div className="flex items-center gap-2 mt-1">
                        <div className="bg-white border border-rea-snowgun-200 rounded px-3 py-2 flex-1 font-mono text-sm">
                          ••••••••••••••••
                        </div>
                        <Button variant="ghost" size="sm" className="h-9 w-9 p-0">
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M15 12C15 13.6569 13.6569 15 12 15C10.3431 15 9 13.6569 9 12C9 10.3431 10.3431 9 12 9C13.6569 9 15 10.3431 15 12Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                            <path d="M2.45825 12C3.73253 7.94288 7.52281 5 12.0004 5C16.4781 5 20.2684 7.94291 21.5426 12C20.2684 16.0571 16.4781 19 12.0005 19C7.52281 19 3.73251 16.0571 2.45825 12Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        </Button>
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <Label className="text-rea-snowgun-500 text-sm">Port</Label>
                    <div className="flex items-center gap-2 mt-1">
                      <div className="bg-white border border-rea-snowgun-200 rounded px-3 py-2 w-24 font-mono text-sm">
                        22
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="space-y-4">
                <h3 className="text-lg font-medium text-rea-snowgun-700">Integration Instructions</h3>
                
                <div className="bg-white border border-rea-snowgun-200 rounded-lg p-4">
                  <h4 className="font-medium text-rea-snowgun-700 mb-2">1. Configure Your CRM/Property System</h4>
                  <p className="text-sm text-rea-snowgun-600 mb-2">
                    Set up your property management system to export listings to our SFTP server using the credentials above.
                  </p>
                  
                  <details className="mt-2">
                    <summary className="text-sm text-rea-red font-medium cursor-pointer">
                      View detailed instructions for popular CRMs
                    </summary>
                    <div className="mt-3 pl-4 text-sm text-rea-snowgun-600 space-y-2">
                      <p><strong>RealEstate CRM:</strong> Settings → Integrations → Add SFTP Export → Enter credentials</p>
                      <p><strong>PropertyBase:</strong> Admin Panel → Data Export → SFTP Configuration → Enter credentials</p>
                      <p><strong>SalesForce:</strong> Setup → Data Management → SFTP Settings → Add New Connection</p>
                    </div>
                  </details>
                </div>
                
                <div className="bg-white border border-rea-snowgun-200 rounded-lg p-4">
                  <h4 className="font-medium text-rea-snowgun-700 mb-2">2. Schedule Export Frequency</h4>
                  <p className="text-sm text-rea-snowgun-600">
                    We recommend setting your system to export properties daily. Files should follow the REA XML format.
                  </p>
                  
                  <div className="mt-4">
                    <Label htmlFor="export-frequency" className="text-sm">Export Schedule</Label>
                    <select 
                      id="export-frequency"
                      className="flex h-10 w-full rounded-md border border-input bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 mt-1"
                    >
                      <option value="daily">Daily (Recommended)</option>
                      <option value="weekly">Weekly</option>
                      <option value="custom">Custom Schedule</option>
                    </select>
                  </div>
                </div>
                
                <div className="bg-white border border-rea-snowgun-200 rounded-lg p-4">
                  <h4 className="font-medium text-rea-snowgun-700 mb-2">3. XML Format Requirements</h4>
                  <p className="text-sm text-rea-snowgun-600 mb-3">
                    Your XML file must follow the REA Property Data Schema. Download our sample file for reference.
                  </p>
                  
                  <div className="flex gap-4">
                    <Button variant="outline" className="text-sm gap-2">
                      <Download className="h-4 w-4" />
                      Download Sample XML
                    </Button>
                    
                    <Button variant="outline" className="text-sm gap-2">
                      <Download className="h-4 w-4" />
                      XML Schema Documentation
                    </Button>
                  </div>
                </div>
              </div>
              
              <Alert className="border-amber-200 bg-amber-50">
                <InfoIcon className="h-5 w-5 text-amber-600" />
                <AlertTitle className="text-amber-800 font-medium">Note</AlertTitle>
                <AlertDescription className="text-amber-700">
                  To check the status of your SFTP feed files, please go to the "Current File Status" tab. The system always uses the most recently uploaded or auto-fed file for publishing.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="status">
          <Card className="border-rea-snowgun-200">
            <CardContent className="p-6 space-y-6">
              <div>
                <h2 className="text-2xl font-bold mb-1">Current Active File</h2>
                <p className="text-rea-snowgun-500">This is the current XML file being used for publishing</p>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-sm text-rea-snowgun-500 mb-1">Active File</h3>
                  <p className="text-xl font-semibold">properties_batch_0621.xml</p>
                </div>
                <div>
                  <h3 className="text-sm text-rea-snowgun-500 mb-1">Upload Date</h3>
                  <p className="text-xl font-semibold">21/6/2023, 3:30:45 pm</p>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-sm text-rea-snowgun-500 mb-1">Status</h3>
                  <div className="inline-flex items-center px-3 py-1 rounded-full bg-green-100 text-green-700 text-sm">
                    <CheckCircle2 className="h-4 w-4 mr-1" />
                    Success
                  </div>
                </div>
                <div>
                  <h3 className="text-sm text-rea-snowgun-500 mb-1">Properties</h3>
                  <p className="text-xl font-semibold">124</p>
                </div>
              </div>
              
              <div className="bg-rea-snowgun-50 p-6 rounded-lg">
                <h3 className="text-lg font-medium mb-4">Understanding Status Types</h3>
                
                <div className="space-y-5">
                  <div className="flex gap-3">
                    <div className="mt-0.5">
                      <Clock className="h-5 w-5 text-rea-snowgun-500" />
                    </div>
                    <div>
                      <h4 className="font-medium text-rea-snowgun-800">Pending</h4>
                      <p className="text-rea-snowgun-500">File has been received but not yet processed</p>
                    </div>
                  </div>
                  
                  <div className="flex gap-3">
                    <div className="mt-0.5">
                      <AlertTriangle className="h-5 w-5 text-amber-500" />
                    </div>
                    <div>
                      <h4 className="font-medium text-rea-snowgun-800">Processing</h4>
                      <p className="text-rea-snowgun-500">AI is performing data validation, transformation, and cleaning</p>
                    </div>
                  </div>
                  
                  <div className="flex gap-3">
                    <div className="mt-0.5">
                      <CheckCircle2 className="h-5 w-5 text-green-500" />
                    </div>
                    <div>
                      <h4 className="font-medium text-rea-snowgun-800">Success</h4>
                      <p className="text-rea-snowgun-500">All properties successfully published</p>
                    </div>
                  </div>
                  
                  <div className="flex gap-3">
                    <div className="mt-0.5">
                      <AlertTriangle className="h-5 w-5 text-amber-500" />
                    </div>
                    <div>
                      <h4 className="font-medium text-rea-snowgun-800">Partial Success</h4>
                      <p className="text-rea-snowgun-500">Some properties published, some failed or being retried</p>
                    </div>
                  </div>
                  
                  <div className="flex gap-3">
                    <div className="mt-0.5">
                      <XCircle className="h-5 w-5 text-red-500" />
                    </div>
                    <div>
                      <h4 className="font-medium text-rea-snowgun-800">Failed</h4>
                      <p className="text-rea-snowgun-500">File could not be processed or all properties failed validation</p>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="flex items-center gap-2 text-rea-snowgun-500 text-sm">
                <HelpCircle className="h-4 w-4" />
                <p>The system always uses the most recently uploaded or auto-fed file for publishing</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};
