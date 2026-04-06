import React, { useState, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import PageLayout from "@/components/layout/PageLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Save, Loader2, ExternalLink, Check, X, AlertTriangle, Eye, SendHorizontal, History } from "lucide-react";
import { toast } from "@/components/ui/use-toast";
import XMLPropertyViewer from "@/components/admin/XMLPropertyViewer";
import StatusTimeline from "@/components/admin/StatusTimeline";

interface FieldEdit {
  xmlTag: string;
  fieldPath: string;
  newValue: string;
}

interface Listing {
  id: string;
  created_at: string;
  updated_at?: string;
  transformation_status: string | null;
  is_active: boolean | null;
  agency_id: string;
  property_listing_id: string | null;
  feedback_message: string | null;
  sanity_check_status: string | null;
  sanity_check_response: string | null;
  raw_content: string | null;
  formatted_content: string | null;
  structural_validation_status?: string | null;
  semantic_completion_status?: string | null;
  planning_strategy_status?: string | null;
  price_extraction_status?: string | null;
  needs_rea_resubmission?: boolean;
  source?: string | null;
  agency_users?: { name: string; email: string };
  listing_details?: Array<{
    title: string;
    address: string;
    price: string;
    type: string;
    image: string;
    listing_url: string;
  }>;
}

const ListingEditPage = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [formattedContent, setFormattedContent] = useState<string>("");
  const [hasChanges, setHasChanges] = useState(false);

  const { data: listing, isLoading, error } = useQuery({
    queryKey: ['listing-edit', id],
    queryFn: async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      // Fetch single listing via edge function
      const response = await supabase.functions.invoke('get-admin-listings', {
        body: {
          page: 1,
          pageSize: 1000,
        }
      });

      if (response.error) throw response.error;
      
      const listings = response.data?.listings as Listing[];
      const foundListing = listings?.find(l => l.id === id);
      
      if (!foundListing) throw new Error('Listing not found');
      
      setFormattedContent(foundListing.formatted_content || '');
      return foundListing;
    },
    enabled: !!id
  });

  const updateContentMutation = useMutation({
    mutationFn: async (content: string) => {
      const { error } = await supabase
        .from('listings')
        .update({ 
          formatted_content: content,
          transformation_status: 'pending',
          updated_at: new Date().toISOString()
        })
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Listing content updated successfully"
      });
      setHasChanges(false);
      queryClient.invalidateQueries({ queryKey: ['listing-edit', id] });
      queryClient.invalidateQueries({ queryKey: ['fix-listings'] });
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to update listing content"
      });
      console.error('Update error:', error);
    }
  });

  // Mutation for visual editor field updates
  const updateFieldMutation = useMutation({
    mutationFn: async (fieldUpdates: FieldEdit[]) => {
      const response = await supabase.functions.invoke('update-listing-content', {
        body: {
          listingId: id,
          fieldUpdates: fieldUpdates.map(f => ({
            field_path: f.fieldPath,
            xml_tag: f.xmlTag,
            new_value: f.newValue
          }))
        }
      });

      if (response.error) throw response.error;
      return response.data;
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Field updated successfully"
      });
      queryClient.invalidateQueries({ queryKey: ['listing-edit', id] });
      queryClient.invalidateQueries({ queryKey: ['fix-listings'] });
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to update field"
      });
      console.error('Field update error:', error);
    }
  });

  const handleFieldUpdate = useCallback((updates: FieldEdit[]) => {
    updateFieldMutation.mutate(updates);
  }, [updateFieldMutation]);

  const updateStatusMutation = useMutation({
    mutationFn: async (action: 'approve' | 'reject') => {
      const response = await supabase.functions.invoke('update-listing-sanity-status', {
        body: { listingId: id, action }
      });

      if (response.error) throw response.error;
      return response.data;
    },
    onSuccess: (_, action) => {
      toast({
        title: "Success",
        description: `Listing ${action === 'approve' ? 'approved' : 'rejected'} successfully`
      });
      queryClient.invalidateQueries({ queryKey: ['listing-edit', id] });
      queryClient.invalidateQueries({ queryKey: ['fix-listings'] });
    },
    onError: (error, action) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: `Failed to ${action} listing`
      });
    }
  });

  // Mutation for submitting listing for approval (sets status to pending)
  const submitForApprovalMutation = useMutation({
    mutationFn: async () => {
      const response = await supabase.functions.invoke('update-listing-content', {
        body: {
          listingId: id,
          submitForApproval: true
        }
      });

      if (response.error) throw response.error;
      return response.data;
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Listing submitted for approval"
      });
      queryClient.invalidateQueries({ queryKey: ['listing-edit', id] });
      queryClient.invalidateQueries({ queryKey: ['fix-listings'] });
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to submit listing for approval"
      });
      console.error('Submit for approval error:', error);
    }
  });

  const handleContentChange = (value: string) => {
    setFormattedContent(value);
    setHasChanges(value !== (listing?.formatted_content || ''));
  };

  const handleSave = () => {
    updateContentMutation.mutate(formattedContent);
  };

  const getStatusBadge = (status: string | null) => {
    switch (status) {
      case 'success':
        return <Badge className="bg-emerald-100 text-emerald-800">Success</Badge>;
      case 'pending':
        return <Badge className="bg-amber-100 text-amber-800">Pending</Badge>;
      case 'failed':
        return <Badge className="bg-red-100 text-red-800">Failed</Badge>;
      default:
        return <Badge variant="outline">{status || 'Unknown'}</Badge>;
    }
  };

  const getSanityBadge = (status: string | null) => {
    switch (status) {
      case 'PASS':
        return <Badge className="bg-emerald-100 text-emerald-800">PASS</Badge>;
      case 'FIX':
        return <Badge className="bg-amber-100 text-amber-800">FIX</Badge>;
      case 'FAIL':
        return <Badge className="bg-red-100 text-red-800">FAIL</Badge>;
      default:
        return <Badge variant="outline">{status || 'N/A'}</Badge>;
    }
  };

  if (error) {
    return (
      <PageLayout title="Edit Listing" showSearch={false}>
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-destructive">Failed to load listing</p>
            <Button variant="outline" className="mt-4" onClick={() => navigate('/admin/listings')}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Go Back
            </Button>
          </CardContent>
        </Card>
      </PageLayout>
    );
  }

  const details = listing?.listing_details?.[0];

  return (
    <PageLayout title="Edit Listing" showSearch={false}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" onClick={() => navigate('/admin/listings')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex-1">
            <h2 className="text-lg font-semibold">
              {isLoading ? <Skeleton className="h-6 w-48" /> : (details?.title || listing?.property_listing_id || 'Listing')}
            </h2>
            {!isLoading && details?.address && (
              <p className="text-sm text-muted-foreground">{details.address}</p>
            )}
          </div>
          {hasChanges && (
            <Button onClick={handleSave} disabled={updateContentMutation.isPending}>
              {updateContentMutation.isPending ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Save className="h-4 w-4 mr-2" />
              )}
              Save Changes
            </Button>
          )}
          <Button 
            onClick={() => submitForApprovalMutation.mutate()} 
            disabled={submitForApprovalMutation.isPending}
            className="bg-primary hover:bg-primary/90"
          >
            {submitForApprovalMutation.isPending ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <SendHorizontal className="h-4 w-4 mr-2" />
            )}
            Submit for Approval
          </Button>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        ) : (
          <>
            {/* Overview Card */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Listing Overview</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <span className="text-sm text-muted-foreground block">Transformation Status</span>
                    {getStatusBadge(listing?.transformation_status)}
                  </div>
                  <div>
                    <span className="text-sm text-muted-foreground block">Sanity Check</span>
                    {getSanityBadge(listing?.sanity_check_status)}
                  </div>
                  <div>
                    <span className="text-sm text-muted-foreground block">Active</span>
                    <Badge variant={listing?.is_active ? "default" : "secondary"}>
                      {listing?.is_active ? 'Yes' : 'No'}
                    </Badge>
                  </div>
                  <div>
                    <span className="text-sm text-muted-foreground block">Agency</span>
                    <span className="text-sm font-medium">{listing?.agency_users?.name || 'Unknown'}</span>
                  </div>
                </div>

                {/* Sanity Check Actions */}
                {(listing?.sanity_check_status === 'FIX' || listing?.sanity_check_status === 'FAIL') && (
                  <div className="mt-4 pt-4 border-t flex items-center gap-3">
                    <AlertTriangle className="h-4 w-4 text-amber-500" />
                    <span className="text-sm text-muted-foreground">Sanity check requires action:</span>
                    <Button
                      size="sm"
                      onClick={() => updateStatusMutation.mutate('approve')}
                      disabled={updateStatusMutation.isPending}
                      className="bg-emerald-600 hover:bg-emerald-700"
                    >
                      {updateStatusMutation.isPending ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Check className="h-3 w-3 mr-1" />
                      )}
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => updateStatusMutation.mutate('reject')}
                      disabled={updateStatusMutation.isPending}
                    >
                      {updateStatusMutation.isPending ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <X className="h-3 w-3 mr-1" />
                      )}
                      Reject
                    </Button>
                  </div>
                )}

                {details?.listing_url && (
                  <div className="mt-4 pt-4 border-t">
                    <a 
                      href={details.listing_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-primary hover:underline text-sm"
                    >
                      View Live Listing
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Content Tabs */}
            <Tabs defaultValue="visual" className="w-full">
              <TabsList>
                <TabsTrigger value="visual" className="flex items-center gap-1.5">
                  <Eye className="h-3.5 w-3.5" />
                  Visual Preview
                </TabsTrigger>
                <TabsTrigger value="timeline" className="flex items-center gap-1.5">
                  <History className="h-3.5 w-3.5" />
                  Status Timeline
                </TabsTrigger>
                <TabsTrigger value="raw">Raw Content</TabsTrigger>
                <TabsTrigger value="sanity">Sanity Check Response</TabsTrigger>
              </TabsList>

              <TabsContent value="visual">
                {listing?.formatted_content ? (
                  <XMLPropertyViewer 
                    xmlContent={listing.formatted_content} 
                    editable={true}
                    onFieldUpdate={handleFieldUpdate}
                  />
                ) : (
                  <Card>
                    <CardContent className="py-12 text-center">
                      <p className="text-muted-foreground">No formatted content available</p>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>

              <TabsContent value="timeline">
                <StatusTimeline listing={listing} />
              </TabsContent>
              <TabsContent value="raw">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Raw Content (Read-only)</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Textarea
                      value={listing?.raw_content || ''}
                      readOnly
                      className="font-mono text-xs min-h-[500px] resize-y bg-muted"
                      placeholder="No raw content available"
                    />
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="sanity">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Sanity Check Response</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <pre className="font-mono text-xs bg-muted p-4 rounded-lg overflow-auto max-h-[500px] whitespace-pre-wrap">
                      {listing?.sanity_check_response 
                        ? JSON.stringify(JSON.parse(listing.sanity_check_response), null, 2) 
                        : 'No sanity check response available'}
                    </pre>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </>
        )}
      </div>
    </PageLayout>
  );
};

export default ListingEditPage;
