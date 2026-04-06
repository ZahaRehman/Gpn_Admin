import React, { useState } from "react";
import { formatPrice } from "@/utils/formatPrice";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import PageLayout from "@/components/layout/PageLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Search, Filter, ExternalLink, ChevronDown, ChevronRight, ChevronLeft, ChevronsLeft, ChevronsRight, Pencil, PowerOff } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useNavigate } from "react-router-dom";
import { toast } from "@/components/ui/use-toast";

const PAGE_SIZE_OPTIONS = [25, 50, 100];

const AdminListings = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedAgency, setSelectedAgency] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [deactivatingId, setDeactivatingId] = useState<string | null>(null);

  const toggleRowExpansion = (listingId: string) => {
    const newExpanded = new Set(expandedRows);
    if (newExpanded.has(listingId)) {
      newExpanded.delete(listingId);
    } else {
      newExpanded.add(listingId);
    }
    setExpandedRows(newExpanded);
  };

  // Reset to page 1 when filters change
  const handleFilterChange = (setter: (value: string) => void, value: string) => {
    setter(value);
    setCurrentPage(1);
  };

  const { data: agencies, isLoading: agenciesLoading } = useQuery({
    queryKey: ['agencies'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('agency_users')
        .select('id, name')
        .order('name');

      if (error) {
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to load agencies"
        });
        return [];
      }

      return data;
    }
  });

  // Use edge function for optimized data fetching
  const { data: listingsData, isLoading: listingsLoading } = useQuery({
    queryKey: ['admin-listings', selectedAgency, statusFilter, currentPage, pageSize],
    queryFn: async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        
        if (!session) {
          throw new Error('Not authenticated');
        }

        const response = await supabase.functions.invoke('get-admin-listings', {
          body: {
            page: currentPage,
            pageSize,
            agencyId: selectedAgency,
            statusFilter,
          },
        });

        if (response.error) {
          console.error('Edge function error:', response.error);
          throw new Error(response.error.message || 'Failed to fetch listings');
        }

        return response.data;
      } catch (error) {
        console.error('Error fetching listings:', error);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to load listings"
        });
        return { listings: [], totalCount: 0 };
      }
    }
  });

  const listings = listingsData?.listings || [];
  const totalCount = listingsData?.totalCount || 0;

  // Client-side search filter (only on current page)
  const filteredListings = listings.filter((listing: any) => {
    if (!searchQuery) return true;
    
    const searchLower = searchQuery.toLowerCase();
    const agencyName = listing.agency_users?.name?.toLowerCase() || '';
    const listingTitle = listing.listing_details?.[0]?.title?.toLowerCase() || '';
    const listingAddress = listing.listing_details?.[0]?.address?.toLowerCase() || '';
    
    return agencyName.includes(searchLower) || 
           listingTitle.includes(searchLower) || 
           listingAddress.includes(searchLower);
  });

  const totalPages = Math.ceil(totalCount / pageSize);
  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalCount);

  const getStatusBadge = (status: string) => {
    // Treat inconsistent_state as success for display purposes
    const displayStatus = status === 'inconsistent_state' ? 'success' : status;
    
    const statusColors = {
      success: "bg-emerald-100 text-emerald-800",
      pending: "bg-amber-100 text-amber-800",
      failed: "bg-red-100 text-red-800",
      not_processed: "bg-gray-100 text-gray-800",
    };

    return (
      <Badge className={statusColors[displayStatus as keyof typeof statusColors] || "bg-gray-100 text-gray-800"}>
        {displayStatus}
      </Badge>
    );
  };

  const getActiveBadge = (isActive: boolean) => {
    return (
      <Badge className={isActive ? "bg-blue-100 text-blue-800" : "bg-gray-100 text-gray-800"}>
        {isActive ? "Active" : "Inactive"}
      </Badge>
    );
  };

  const getSanityCheckBadge = (status: string | null) => {
    if (!status) {
      return <Badge className="bg-gray-100 text-gray-800">Not Checked</Badge>;
    }
    const statusUpper = status.toUpperCase();
    if (statusUpper === 'PASS') {
      return <Badge className="bg-emerald-100 text-emerald-800">PASS</Badge>;
    }
    if (statusUpper === 'FIX') {
      return <Badge className="bg-amber-100 text-amber-800">FIX</Badge>;
    }
    return <Badge className="bg-gray-100 text-gray-800">{status}</Badge>;
  };

  const handleDeactivate = async (listingId: string) => {
    setDeactivatingId(listingId);
    try {
      const response = await supabase.functions.invoke('deactivate-listing', {
        body: { listingId }
      });
      
      if (response.error) {
        throw new Error(response.error.message || 'Failed to deactivate listing');
      }
      
      toast({ 
        title: "Success", 
        description: "Listing deactivated successfully" 
      });
      
      // Refetch listings to update the table
      queryClient.invalidateQueries({ queryKey: ['admin-listings'] });
    } catch (error) {
      console.error('Deactivation error:', error);
      toast({ 
        variant: "destructive", 
        title: "Error", 
        description: "Failed to deactivate listing" 
      });
    } finally {
      setDeactivatingId(null);
    }
  };

  return (
    <PageLayout
      title="Listings Management"
      description="View and manage all listings across agencies"
      showSearch={false}
    >
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search current page..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            
            <Select value={selectedAgency} onValueChange={(v) => handleFilterChange(setSelectedAgency, v)}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by agency" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Agencies</SelectItem>
                {agencies?.map((agency) => (
                  <SelectItem key={agency.id} value={agency.id}>
                    {agency.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={statusFilter} onValueChange={(v) => handleFilterChange(setStatusFilter, v)}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="success">Success</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
                <SelectItem value="inconsistent_state">Inconsistent State</SelectItem>
                <SelectItem value="not_processed">Not Processed</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>

            <div className="flex items-center">
              <div className="text-sm text-muted-foreground">
                {totalCount !== undefined ? `${totalCount.toLocaleString()} total listings` : 'Loading...'}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Property</TableHead>
                  <TableHead>Agency</TableHead>
                  <TableHead>Transformation Status</TableHead>
                  <TableHead>Sanity Check</TableHead>
                  <TableHead>Active Status</TableHead>
                  <TableHead>Details</TableHead>
                  <TableHead>Listing URL</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {listingsLoading || agenciesLoading ? (
                <TableRow>
                    <TableCell colSpan={9} className="text-center py-8">
                      Loading listings...
                    </TableCell>
                  </TableRow>
                ) : filteredListings?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                      No listings found matching the current filters.
                    </TableCell>
                  </TableRow>
                 ) : (
                  filteredListings?.map((listing: any) => {
                    const detail = listing.listing_details?.[0];
                    const agencyUser = listing.agency_users;
                    const isExpanded = expandedRows.has(listing.id);
                    const feedbackMessage = listing.feedback_message;
                    const shouldTruncate = feedbackMessage && feedbackMessage.length > 100;
                    
                    return (
                      <TableRow key={listing.id}>
                        <TableCell>
                          <div className="flex items-start gap-3">
                            {detail?.image ? (
                              <img 
                                src={detail.image} 
                                alt={detail.title || 'Property'} 
                                className="w-16 h-12 object-cover rounded border"
                              />
                            ) : (
                              <div className="w-16 h-12 bg-muted rounded border flex items-center justify-center">
                                <span className="text-xs text-muted-foreground">No image</span>
                              </div>
                            )}
                            <div className="space-y-1">
                              <div className="font-medium">
                                {detail?.title || listing.property_listing_id || 'No title'}
                              </div>
                              <div className="text-sm text-muted-foreground">
                                {detail?.address || 'No address'}
                              </div>
                              {detail?.price && (
                                <div className="text-sm font-medium text-emerald-600">
                                  {formatPrice(detail.price)}
                                </div>
                              )}
                              {detail?.type && (
                                <div className="text-xs text-muted-foreground">
                                  {detail.type}
                                </div>
                              )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <div className="font-medium">
                              {agencyUser?.name}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              {agencyUser?.email}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          {getStatusBadge(listing.transformation_status || 'unknown')}
                        </TableCell>
                        <TableCell>
                          {getSanityCheckBadge(listing.sanity_check_status)}
                        </TableCell>
                        <TableCell>
                          {getActiveBadge(listing.is_active || false)}
                        </TableCell>
                        <TableCell>
                          <div className="max-w-xs">
                            {feedbackMessage ? (
                              <div className="space-y-2">
                                <div className="text-sm text-muted-foreground">
                                  {isExpanded || !shouldTruncate 
                                    ? feedbackMessage 
                                    : `${feedbackMessage.substring(0, 100)}...`
                                  }
                                </div>
                                {shouldTruncate && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => toggleRowExpansion(listing.id)}
                                    className="h-6 px-2 text-xs text-primary hover:text-primary/80"
                                  >
                                    {isExpanded ? (
                                      <>
                                        <ChevronRight className="h-3 w-3 mr-1" />
                                        Show less
                                      </>
                                    ) : (
                                      <>
                                        <ChevronDown className="h-3 w-3 mr-1" />
                                        Show more
                                      </>
                                    )}
                                  </Button>
                                )}
                              </div>
                            ) : (
                              <span className="text-muted-foreground text-sm">No details</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          {detail?.listing_url ? (
                            <a 
                              href={detail.listing_url} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="text-primary hover:text-primary/80 flex items-center gap-1 text-sm"
                            >
                              View Listing
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          ) : (
                            <span className="text-muted-foreground text-sm">No URL</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <span className="text-sm text-muted-foreground">
                            {new Date(listing.created_at).toLocaleDateString()}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => navigate(`/admin/listings/${listing.id}/edit`)}
                              className="h-8 w-8 p-0"
                              title="Edit listing"
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            {listing.is_active && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDeactivate(listing.id)}
                                disabled={deactivatingId === listing.id}
                                className="h-8 w-8 p-0 text-destructive hover:text-destructive/80"
                                title="Deactivate listing"
                              >
                                <PowerOff className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination Controls */}
          <div className="flex items-center justify-between px-4 py-4 border-t">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Rows per page:</span>
                <Select 
                  value={pageSize.toString()} 
                  onValueChange={(v) => {
                    setPageSize(Number(v));
                    setCurrentPage(1);
                  }}
                >
                  <SelectTrigger className="w-[70px] h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PAGE_SIZE_OPTIONS.map((size) => (
                      <SelectItem key={size} value={size.toString()}>
                        {size}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <span className="text-sm text-muted-foreground">
                {totalCount ? `${startItem}-${endItem} of ${totalCount.toLocaleString()}` : '0 items'}
              </span>
            </div>

            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(1)}
                disabled={currentPage === 1}
                className="h-8 w-8 p-0"
              >
                <ChevronsLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="h-8 w-8 p-0"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              
              <span className="text-sm px-3">
                Page {currentPage} of {totalPages || 1}
              </span>
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage >= totalPages}
                className="h-8 w-8 p-0"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(totalPages)}
                disabled={currentPage >= totalPages}
                className="h-8 w-8 p-0"
              >
                <ChevronsRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </PageLayout>
  );
};

export default AdminListings;
