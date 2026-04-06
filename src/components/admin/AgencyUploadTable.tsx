import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fetchAllRecords } from "@/utils/paginatedFetch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface AgencyUploadStats {
  agencyId: string;
  agencyName: string;
  totalFilesUploaded: number;
  successfulUploads: number;
  pendingUploads: number;
  failedUploads: number;
  rejectedUploads: number;
  mainRejectionReasons: string[];
}

interface AgencyListingStats {
  agencyId: string;
  agencyName: string;
  totalListings: number;
  activeListings: number;
  inactiveListings: number;
  pendingListings: number;
  rejectedListings: number;
  mainRejectionReasons: string[];
}

type TimeFilter = 'today' | 'week' | 'month' | 'all';

const getDateFilter = (timeFilter: TimeFilter) => {
  const now = new Date();
  
  switch (timeFilter) {
    case 'today':
      const startOfDay = new Date(now);
      startOfDay.setHours(0, 0, 0, 0);
      return startOfDay.toISOString();
    case 'week':
      const startOfWeek = new Date(now);
      startOfWeek.setDate(now.getDate() - 7);
      return startOfWeek.toISOString();
    case 'month':
      const startOfMonth = new Date(now);
      startOfMonth.setMonth(now.getMonth() - 1);
      return startOfMonth.toISOString();
    case 'all':
      return null;
    default:
      return null;
  }
};

const AgencyUploadTable = () => {
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('all');
  
  const { data: uploadStats, isLoading: isLoadingUploads } = useQuery({
    queryKey: ['agency-upload-stats', timeFilter],
    queryFn: async () => {
      console.log("Fetching agency upload statistics...");
      
      try {
        const dateFilter = getDateFilter(timeFilter);
        
        // Fetch all upload sessions using pagination to bypass 1000 record limit
        let allUploadSessions: any[] = [];
        let from = 0;
        const pageSize = 1000;
        let hasMore = true;

        while (hasMore) {
          let query = supabase
            .from('agency_product_uploadsession')
            .select(`
              upload_method, 
              status, 
              created_at,
              agency_id
            `)
            .range(from, from + pageSize - 1);
          
          if (dateFilter) {
            query = query.gte('created_at', dateFilter);
          }

          const { data: uploadSessions, error: uploadError } = await query;

          if (uploadError) {
            console.error("Error fetching upload sessions:", uploadError);
            break;
          }

          if (uploadSessions && uploadSessions.length > 0) {
            allUploadSessions = allUploadSessions.concat(uploadSessions);
            hasMore = uploadSessions.length === pageSize;
            from += pageSize;
          } else {
            hasMore = false;
          }
        }

        console.log(`Fetched ${allUploadSessions.length} total upload sessions`);

        // Fetch agency names separately
        const agencyIds = [...new Set(allUploadSessions.map(s => s.agency_id).filter(Boolean))];
        const { data: agencies } = await supabase
          .from('agency_users')
          .select('id, name')
          .in('id', agencyIds);

        const agencyNameMap = new Map((agencies || []).map(a => [a.id, a.name]));

        // Get processing file summary for rejection reasons
        const { data: processingSummary, error: processingError } = await supabase
          .from('processing_file_summary')
          .select('agency_id, metrics, created_at');

        if (processingError) {
          console.error("Error fetching processing summary:", processingError);
        }

        // Group data by agency
        const agencyMap = new Map<string, AgencyUploadStats>();

        // Process upload sessions
        allUploadSessions.forEach((session) => {
          const agencyId = session.agency_id;
          const agencyName = agencyNameMap.get(agencyId) || 'Unknown Agency';
          
          if (!agencyMap.has(agencyId)) {
            agencyMap.set(agencyId, {
              agencyId,
              agencyName,
              totalFilesUploaded: 0,
              successfulUploads: 0,
              pendingUploads: 0,
              failedUploads: 0,
              rejectedUploads: 0,
              mainRejectionReasons: []
            });
          }

          const stats = agencyMap.get(agencyId)!;
          stats.totalFilesUploaded += 1;

          // Fixed status mapping based on your requirements
          switch (session.status) {
            case 'processed': // Success = "processed"
            case 'validated': // Also treat validated as success
              stats.successfulUploads += 1;
              break;
            case 'pending':
              stats.pendingUploads += 1;
              break;
            case 'failed':
              stats.failedUploads += 1;
              break;
            case 'rejected':
              stats.rejectedUploads += 1;
              break;
          }
        });

        // Process processing summary for rejection reasons
        (processingSummary || []).forEach((summary) => {
          if (!summary.agency_id) return;
          
          // Apply time filter to processing summary if needed
          if (dateFilter) {
            const summaryDate = new Date(summary.created_at);
            const filterDate = new Date(dateFilter);
            if (summaryDate < filterDate) return;
          }
          
          const stats = agencyMap.get(summary.agency_id);
          if (!stats) return;

          const metrics = summary.metrics as any;
          if (metrics && metrics.rejection_reasons) {
            const reasons = Array.isArray(metrics.rejection_reasons) 
              ? metrics.rejection_reasons 
              : [metrics.rejection_reasons];
            
            reasons.forEach((reason: string) => {
              const shortReason = reason.substring(0, 50) + "...";
              if (!stats.mainRejectionReasons.includes(shortReason)) {
                stats.mainRejectionReasons.push(shortReason);
              }
            });
          }
        });

        const result = Array.from(agencyMap.values())
          .sort((a, b) => b.totalFilesUploaded - a.totalFilesUploaded);

        console.log("Agency upload stats:", result);
        return result;
      } catch (error) {
        console.error("Error calculating agency upload stats:", error);
        return [];
      }
    }
  });

  const { data: listingStats, isLoading: isLoadingListings } = useQuery({
    queryKey: ['agency-listing-stats', timeFilter],
    queryFn: async () => {
      console.log("Fetching agency listing statistics...");
      
      try {
        const dateFilter = getDateFilter(timeFilter);
        
        // Fetch all listings using pagination to bypass 1000 record limit
        let allListings: any[] = [];
        let from = 0;
        const pageSize = 1000;
        let hasMore = true;

        while (hasMore) {
          let query = supabase
            .from('listings')
            .select(`
              agency_id, 
              transformation_status, 
              is_active, 
              feedback_message, 
              created_at
            `)
            .range(from, from + pageSize - 1);
          
          if (dateFilter) {
            query = query.gte('created_at', dateFilter);
          }

          const { data: listings, error: listingsError } = await query;

          if (listingsError) {
            console.error("Error fetching listings:", listingsError);
            break;
          }

          if (listings && listings.length > 0) {
            allListings = allListings.concat(listings);
            hasMore = listings.length === pageSize;
            from += pageSize;
          } else {
            hasMore = false;
          }
        }

        console.log(`Fetched ${allListings.length} total listings`);

        // Fetch agency names separately
        const agencyIds = [...new Set(allListings.map(l => l.agency_id).filter(Boolean))];
        const { data: agencies } = await supabase
          .from('agency_users')
          .select('id, name')
          .in('id', agencyIds);

        const agencyNameMap = new Map((agencies || []).map(a => [a.id, a.name]));

        // Group data by agency
        const agencyMap = new Map<string, AgencyListingStats>();

        // Process listings data
        allListings.forEach((listing) => {
          if (!listing.agency_id) return;
          
          const agencyId = listing.agency_id;
          const agencyName = agencyNameMap.get(agencyId) || 'Unknown Agency';
          
          if (!agencyMap.has(agencyId)) {
            agencyMap.set(agencyId, {
              agencyId,
              agencyName,
              totalListings: 0,
              activeListings: 0,
              inactiveListings: 0,
              pendingListings: 0,
              rejectedListings: 0,
              mainRejectionReasons: []
            });
          }

          const stats = agencyMap.get(agencyId)!;
          stats.totalListings += 1;

          // Active/Inactive based on is_active boolean
          if (listing.is_active === true) {
            stats.activeListings += 1;
          } else if (listing.is_active === false) {
            stats.inactiveListings += 1;
          }

          // Pending/Rejected based on transformation_status
          if (listing.transformation_status === 'pending') {
            stats.pendingListings += 1;
          } else if (listing.transformation_status === 'failed') {
            stats.rejectedListings += 1;
            
            // Extract rejection reasons from feedback
            if (listing.feedback_message) {
              const reason = listing.feedback_message.substring(0, 50) + "...";
              if (!stats.mainRejectionReasons.includes(reason)) {
                stats.mainRejectionReasons.push(reason);
              }
            }
          }
        });

        const result = Array.from(agencyMap.values())
          .sort((a, b) => b.totalListings - a.totalListings);

        console.log("Agency listing stats:", result);
        return result;
      } catch (error) {
        console.error("Error calculating agency listing stats:", error);
        return [];
      }
    }
  });

  const isLoading = isLoadingUploads || isLoadingListings;

  const TimeFilterSelect = () => (
    <div className="flex items-center gap-2 mb-4">
      <span className="text-sm text-muted-foreground">Time Period:</span>
      <Select value={timeFilter} onValueChange={(value: TimeFilter) => setTimeFilter(value)}>
        <SelectTrigger className="w-[180px] bg-background">
          <SelectValue placeholder="Select time period" />
        </SelectTrigger>
        <SelectContent className="bg-background border z-50">
          <SelectItem value="today">Today</SelectItem>
          <SelectItem value="week">This Week</SelectItem>
          <SelectItem value="month">This Month</SelectItem>
          <SelectItem value="all">All Time</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Upload Activity by Agency</CardTitle>
        </CardHeader>
        <CardContent>
          <TimeFilterSelect />
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Upload Activity by Agency</CardTitle>
      </CardHeader>
      <CardContent>
        <TimeFilterSelect />
        
        <Tabs defaultValue="uploads" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="uploads">Upload Activity</TabsTrigger>
            <TabsTrigger value="listings">Listing Status</TabsTrigger>
          </TabsList>
          
          <TabsContent value="uploads" className="mt-6">
            {!uploadStats || uploadStats.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No upload data available for the selected time period
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Agency Name</TableHead>
                      <TableHead className="text-center">Total Files</TableHead>
                      <TableHead className="text-center">Successful</TableHead>
                      <TableHead className="text-center">Pending</TableHead>
                      <TableHead className="text-center">Failed</TableHead>
                      <TableHead className="text-center">Rejected</TableHead>
                      <TableHead>Main Rejection Reasons</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {uploadStats.map((agency) => (
                      <TableRow key={agency.agencyId}>
                        <TableCell className="font-medium">
                          {agency.agencyName}
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="outline">{agency.totalFilesUploaded}</Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="default" className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100">
                            {agency.successfulUploads}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="default" className="bg-amber-100 text-amber-800 hover:bg-amber-100">
                            {agency.pendingUploads}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="default" className="bg-red-100 text-red-800 hover:bg-red-100">
                            {agency.failedUploads}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="default" className="bg-orange-100 text-orange-800 hover:bg-orange-100">
                            {agency.rejectedUploads}
                          </Badge>
                        </TableCell>
                        <TableCell className="max-w-xs">
                          {agency.mainRejectionReasons.length > 0 ? (
                            <div className="space-y-1">
                              {agency.mainRejectionReasons.slice(0, 2).map((reason, index) => (
                                <div key={index} className="text-xs text-muted-foreground truncate">
                                  {reason}
                                </div>
                              ))}
                              {agency.mainRejectionReasons.length > 2 && (
                                <div className="text-xs text-muted-foreground">
                                  +{agency.mainRejectionReasons.length - 2} more
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="listings" className="mt-6">
            {!listingStats || listingStats.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No listing data available for the selected time period
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Agency Name</TableHead>
                      <TableHead className="text-center">Total Listings</TableHead>
                      <TableHead className="text-center">Active</TableHead>
                      <TableHead className="text-center">Inactive</TableHead>
                      <TableHead className="text-center">Pending</TableHead>
                      <TableHead className="text-center">Rejected</TableHead>
                      <TableHead>Main Rejection Reasons</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {listingStats.map((agency) => (
                      <TableRow key={agency.agencyId}>
                        <TableCell className="font-medium">
                          {agency.agencyName}
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="outline">{agency.totalListings}</Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="default" className="bg-blue-100 text-blue-800 hover:bg-blue-100">
                            {agency.activeListings}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="default" className="bg-gray-100 text-gray-800 hover:bg-gray-100">
                            {agency.inactiveListings}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="default" className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">
                            {agency.pendingListings}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="default" className="bg-red-100 text-red-800 hover:bg-red-100">
                            {agency.rejectedListings}
                          </Badge>
                        </TableCell>
                        <TableCell className="max-w-xs">
                          {agency.mainRejectionReasons.length > 0 ? (
                            <div className="space-y-1">
                              {agency.mainRejectionReasons.slice(0, 2).map((reason, index) => (
                                <div key={index} className="text-xs text-muted-foreground truncate">
                                  {reason}
                                </div>
                              ))}
                              {agency.mainRejectionReasons.length > 2 && (
                                <div className="text-xs text-muted-foreground">
                                  +{agency.mainRejectionReasons.length - 2} more
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};

export default AgencyUploadTable;