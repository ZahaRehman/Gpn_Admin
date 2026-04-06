
import React, { useState } from "react";
import PageLayout from "@/components/layout/PageLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ListingGrid } from "@/components/listings/ListingGrid";
import { ListingList } from "@/components/listings/ListingList";
import { Download, Grid, List, Search } from "lucide-react";

const ListingsPage = () => {
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [searchQuery, setSearchQuery] = useState("");
  
  return (
    <PageLayout
      title="Active Listings"
      description="Manage and monitor your property listings currently published on REA Group's portals"
      showSearch={true}
    >
      <div className="bg-white p-6 rounded-xl shadow-sm border border-rea-snowgun-100">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-rea-snowgun-400" />
            <Input 
              placeholder="Search listings..." 
              className="pl-9"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-3">
            <div className="border rounded-md p-1 flex">
              <Button 
                variant={viewMode === "grid" ? "default" : "ghost"} 
                size="sm"
                onClick={() => setViewMode("grid")}
                className="h-8 w-8 p-0"
              >
                <Grid className="h-4 w-4" />
              </Button>
              <Button 
                variant={viewMode === "list" ? "default" : "ghost"} 
                size="sm"
                onClick={() => setViewMode("list")}
                className="h-8 w-8 p-0"
              >
                <List className="h-4 w-4" />
              </Button>
            </div>
            <Button variant="outline" size="sm" className="h-8 gap-1">
              <Download className="h-4 w-4" />
              Export
            </Button>
          </div>
        </div>
        
        <Tabs defaultValue="all" className="mb-6">
          <TabsList>
            <TabsTrigger value="all">All Listings</TabsTrigger>
            <TabsTrigger value="success">Success</TabsTrigger>
            <TabsTrigger value="pending">Pending</TabsTrigger>
            <TabsTrigger value="failed">Failed</TabsTrigger>
            <TabsTrigger value="inconsistent_state">Inconsistent State</TabsTrigger>
            <TabsTrigger value="not_processed">Not Processed</TabsTrigger>
          </TabsList>
        </Tabs>
        
        <div className="mb-4">
          <div className="text-sm text-rea-snowgun-500">
            Showing <span className="font-medium text-rea-snowgun-700">124</span> active listings
          </div>
        </div>
        
        {viewMode === "grid" ? (
          <ListingGrid />
        ) : (
          <ListingList />
        )}
      </div>
    </PageLayout>
  );
};

export default ListingsPage;
