import React, { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import PageLayout from "@/components/layout/PageLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertTriangle, ChevronDown, ChevronUp, ExternalLink, ArrowRight, Check, X, Loader2, Edit2, Save, XCircle, Pencil } from "lucide-react";
import { toast } from "@/components/ui/use-toast";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

interface SuggestedFix {
  field_path: string;
  current_value: string;
  suggested_value: string;
  reason: string;
}

interface FailedField {
  field_path: string;
  xml_tag: string;
  reason: string;
}

interface SanityCheckResponse {
  overall_status: string;
  suggested_fixes: SuggestedFix[];
  failed_fields?: FailedField[];
  pricing_check?: {
    status: string;
    reasonableness: string;
    rationale: string;
    warnings: string[];
    failures: string[];
  };
  size_check?: {
    status: string;
    rationale: string;
    warnings: string[];
    failures: string[];
  };
  location_check?: {
    status: string;
    rationale: string;
    warnings: string[];
    failures: string[];
  };
  summary?: {
    all_warnings: string[];
    all_failures: string[];
    overall_rationale: string;
  };
}

interface Listing {
  id: string;
  created_at: string;
  transformation_status: string | null;
  is_active: boolean | null;
  agency_id: string;
  property_listing_id: string | null;
  feedback_message: string | null;
  sanity_check_status: string | null;
  sanity_check_response: string | null;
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

interface EditingField {
  listingId: string;
  fieldPath: string;
  xmlTag: string;
}

// Key format: `${listingId}:${fieldPath}`
type FieldValuesMap = Record<string, string>;

type StatusFilter = 'ALL' | 'FIX' | 'FAIL';

const EditListingPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [expandedListings, setExpandedListings] = useState<Set<string>>(new Set());
  const [processingListings, setProcessingListings] = useState<Set<string>>(new Set());
  const [editingField, setEditingField] = useState<EditingField | null>(null);
  const [fieldValues, setFieldValues] = useState<FieldValuesMap>({});
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');

  const getFieldKey = (listingId: string, fieldPath: string) => `${listingId}:${fieldPath}`;

  const { data, isLoading, error } = useQuery({
    queryKey: ['fix-listings'],
    queryFn: async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      const response = await supabase.functions.invoke('get-admin-listings', {
        body: {
          page: 1,
          pageSize: 100,
          sanityCheckFilter: 'FIX_OR_FAIL'
        }
      });

      if (response.error) throw response.error;
      return response.data as { listings: Listing[]; totalCount: number };
    }
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ listingId, action }: { listingId: string; action: 'approve' | 'reject' }) => {
      setProcessingListings(prev => new Set(prev).add(listingId));
      
      const response = await supabase.functions.invoke('update-listing-sanity-status', {
        body: { listingId, action }
      });

      if (response.error) throw response.error;
      return response.data;
    },
    onSuccess: (data, variables) => {
      setProcessingListings(prev => {
        const newSet = new Set(prev);
        newSet.delete(variables.listingId);
        return newSet;
      });
      
      toast({
        title: "Success",
        description: `Listing ${variables.action === 'approve' ? 'approved' : 'rejected'} successfully`
      });
      
      queryClient.invalidateQueries({ queryKey: ['fix-listings'] });
    },
    onError: (error, variables) => {
      setProcessingListings(prev => {
        const newSet = new Set(prev);
        newSet.delete(variables.listingId);
        return newSet;
      });
      
      toast({
        variant: "destructive",
        title: "Error",
        description: `Failed to ${variables.action} listing`
      });
    }
  });

  const updateContentMutation = useMutation({
    mutationFn: async ({ listingId, fieldUpdates }: { listingId: string; fieldUpdates: { field_path: string; xml_tag: string; new_value: string }[] }) => {
      setProcessingListings(prev => new Set(prev).add(listingId));
      
      const response = await supabase.functions.invoke('update-listing-content', {
        body: { listingId, fieldUpdates }
      });

      if (response.error) throw response.error;
      return response.data;
    },
    onSuccess: (data, variables) => {
      setProcessingListings(prev => {
        const newSet = new Set(prev);
        newSet.delete(variables.listingId);
        return newSet;
      });
      
      setEditingField(null);
      
      toast({
        title: "Success",
        description: "Field updated and listing approved"
      });
      
      queryClient.invalidateQueries({ queryKey: ['fix-listings'] });
    },
    onError: (error, variables) => {
      setProcessingListings(prev => {
        const newSet = new Set(prev);
        newSet.delete(variables.listingId);
        return newSet;
      });
      
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to update listing content"
      });
    }
  });

  const handleApprove = (listingId: string) => {
    updateStatusMutation.mutate({ listingId, action: 'approve' });
  };

  const handleReject = (listingId: string) => {
    updateStatusMutation.mutate({ listingId, action: 'reject' });
  };

  const startEditing = (listingId: string, fieldPath: string, xmlTag: string) => {
    setEditingField({
      listingId,
      fieldPath,
      xmlTag
    });
  };

  const cancelEditing = () => {
    setEditingField(null);
  };

  const saveFieldEdit = () => {
    if (!editingField) return;
    
    const fieldKey = getFieldKey(editingField.listingId, editingField.fieldPath);
    const value = fieldValues[fieldKey] || '';
    
    if (!value.trim()) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Please enter a value"
      });
      return;
    }

    updateContentMutation.mutate({
      listingId: editingField.listingId,
      fieldUpdates: [{
        field_path: editingField.fieldPath,
        xml_tag: editingField.xmlTag,
        new_value: value
      }]
    });
  };

  const toggleExpand = (listingId: string) => {
    setExpandedListings(prev => {
      const newSet = new Set(prev);
      if (newSet.has(listingId)) {
        newSet.delete(listingId);
      } else {
        newSet.add(listingId);
      }
      return newSet;
    });
  };

  const parseSanityResponse = (response: string | null): SanityCheckResponse | null => {
    if (!response) return null;
    try {
      return JSON.parse(response);
    } catch {
      return null;
    }
  };

  const getCheckStatusBadge = (status: string) => {
    if (status === 'PASS') {
      return <Badge className="bg-emerald-100 text-emerald-800">PASS</Badge>;
    }
    if (status === 'FIX') {
      return <Badge className="bg-amber-100 text-amber-800">FIX</Badge>;
    }
    if (status === 'FAIL') {
      return <Badge className="bg-red-100 text-red-800">FAIL</Badge>;
    }
    return <Badge className="bg-gray-100 text-gray-800">{status}</Badge>;
  };

  const getOverallStatusBadge = (status: string | null) => {
    if (status === 'FIX') {
      return (
        <Badge className="bg-amber-100 text-amber-800">
          <AlertTriangle className="h-3 w-3 mr-1" />
          Needs Fixes
        </Badge>
      );
    }
    if (status === 'FAIL') {
      return (
        <Badge className="bg-red-100 text-red-800">
          <XCircle className="h-3 w-3 mr-1" />
          Failed
        </Badge>
      );
    }
    return null;
  };

  if (error) {
    toast({
      variant: "destructive",
      title: "Error",
      description: "Failed to load listings"
    });
  }

  const allListings = data?.listings || [];
  
  const listings = useMemo(() => {
    if (statusFilter === 'ALL') return allListings;
    return allListings.filter(l => l.sanity_check_status === statusFilter);
  }, [allListings, statusFilter]);

  return (
    <PageLayout
      title="Edit Listings"
      description="Review and fix listings with sanity check issues"
      showSearch={false}
    >
      {/* Keep filter visible even when there are no results */}
      {!isLoading && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {listings.length} listing{listings.length !== 1 ? "s" : ""} need{listings.length === 1 ? "s" : ""} attention
          </p>
          <Select value={statusFilter} onValueChange={(value: StatusFilter) => setStatusFilter(value)}>
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent className="z-50 bg-popover">
              <SelectItem value="ALL">All</SelectItem>
              <SelectItem value="FIX">FIX Only</SelectItem>
              <SelectItem value="FAIL">FAIL Only</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : listings.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <div className="flex flex-col items-center gap-3">
              <div className="h-12 w-12 rounded-full bg-emerald-100 flex items-center justify-center">
                <Check className="h-6 w-6 text-emerald-600" />
              </div>
              <p className="text-muted-foreground">No listings require attention</p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {listings.map((listing) => {
            const sanityData = parseSanityResponse(listing.sanity_check_response);
            const isExpanded = expandedListings.has(listing.id);
            const details = listing.listing_details?.[0];
            const isFail = listing.sanity_check_status === 'FAIL';
            const failedFields = sanityData?.failed_fields || [];

            return (
              <Card key={listing.id} className={`overflow-hidden ${isFail ? 'border-red-200' : 'border-amber-200'}`}>
                <Collapsible open={isExpanded} onOpenChange={() => toggleExpand(listing.id)}>
                  <CollapsibleTrigger asChild>
                    <div className="p-4 cursor-pointer hover:bg-muted/50 transition-colors">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex gap-4 flex-1 min-w-0">
                          {details?.image ? (
                            <img 
                              src={details.image} 
                              alt={details.title || 'Property'} 
                              className="w-20 h-16 object-cover rounded-md border flex-shrink-0"
                            />
                          ) : (
                            <div className="w-20 h-16 bg-muted rounded-md border flex items-center justify-center flex-shrink-0">
                              <span className="text-xs text-muted-foreground">No img</span>
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <h3 className="font-medium truncate">
                              {details?.title || listing.property_listing_id || 'No title'}
                            </h3>
                            <p className="text-sm text-muted-foreground truncate">
                              {details?.address || 'No address'}
                            </p>
                            <div className="flex items-center gap-2 mt-1">
                              {getOverallStatusBadge(listing.sanity_check_status)}
                              {isFail && failedFields.length > 0 && (
                                <Badge variant="outline" className="text-red-600 border-red-300">
                                  {failedFields.length} failed field{failedFields.length !== 1 ? 's' : ''}
                                </Badge>
                              )}
                              {!isFail && sanityData?.suggested_fixes && (
                                <Badge variant="outline" className="text-amber-600 border-amber-300">
                                  {sanityData.suggested_fixes.length} fix{sanityData.suggested_fixes.length !== 1 ? 'es' : ''} needed
                                </Badge>
                              )}
                              <span className="text-xs text-muted-foreground">
                                {listing.agency_users?.name}
                              </span>
                            </div>
                          </div>
                        </div>
                        <Button variant="ghost" size="icon">
                          {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                        </Button>
                      </div>
                    </div>
                  </CollapsibleTrigger>

                  <CollapsibleContent>
                    <div className="border-t px-4 py-4 space-y-4 bg-muted/30">
                      {/* Feedback Message for FAIL cases */}
                      {isFail && listing.feedback_message && (
                        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                          <h4 className="font-medium text-red-800 mb-2 flex items-center gap-2">
                            <XCircle className="h-4 w-4" />
                            Failure Reason
                          </h4>
                          <p className="text-sm text-red-700">{listing.feedback_message}</p>
                        </div>
                      )}

                      {/* Failed Fields for FAIL cases */}
                      {isFail && failedFields.length > 0 && (
                        <div>
                          <h4 className="font-medium mb-3 flex items-center gap-2">
                            <XCircle className="h-4 w-4 text-red-500" />
                            Failed Fields - Edit Required
                          </h4>
                          <div className="space-y-3">
                            {failedFields.map((field, idx) => (
                              <div key={idx} className="bg-background rounded-lg p-4 border border-red-200">
                                <div className="flex items-start justify-between gap-4 mb-2">
                                  <code className="text-xs bg-red-50 text-red-700 px-2 py-1 rounded font-mono">
                                    {field.field_path}
                                  </code>
                                  {editingField?.listingId === listing.id && editingField?.fieldPath === field.field_path ? (
                                    <div className="flex gap-2">
                                      <Button
                                        size="sm"
                                        onClick={saveFieldEdit}
                                        disabled={processingListings.has(listing.id)}
                                        className="bg-emerald-600 hover:bg-emerald-700"
                                      >
                                        {processingListings.has(listing.id) ? (
                                          <Loader2 className="h-3 w-3 animate-spin" />
                                        ) : (
                                          <Save className="h-3 w-3" />
                                        )}
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={cancelEditing}
                                      >
                                        <X className="h-3 w-3" />
                                      </Button>
                                    </div>
                                  ) : (
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => startEditing(listing.id, field.field_path, field.xml_tag)}
                                    >
                                      <Edit2 className="h-3 w-3 mr-1" />
                                      Edit
                                    </Button>
                                  )}
                                </div>
                                
                                <div className="mb-3">
                                  <span className="text-xs text-muted-foreground block mb-1">XML Tag</span>
                                  <code className="text-xs bg-muted px-2 py-1 rounded font-mono">
                                    {field.xml_tag}
                                  </code>
                                </div>

                                {editingField?.listingId === listing.id && editingField?.fieldPath === field.field_path && (
                                  <div className="mb-3">
                                    <span className="text-xs text-muted-foreground block mb-1">New Value</span>
                                    <Input
                                      value={fieldValues[getFieldKey(listing.id, field.field_path)] || ''}
                                      onChange={(e) => setFieldValues(prev => ({
                                        ...prev,
                                        [getFieldKey(listing.id, field.field_path)]: e.target.value
                                      }))}
                                      placeholder="Enter the correct value"
                                      className="text-sm"
                                    />
                                  </div>
                                )}

                                <p className="text-sm text-red-600">{field.reason}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Suggested Fixes for FIX cases */}
                      {!isFail && sanityData?.suggested_fixes && sanityData.suggested_fixes.length > 0 && (
                        <div>
                          <h4 className="font-medium mb-3 flex items-center gap-2">
                            <AlertTriangle className="h-4 w-4 text-amber-500" />
                            Suggested Fixes
                          </h4>
                          <div className="space-y-3">
                            {sanityData.suggested_fixes.map((fix, idx) => (
                              <div key={idx} className="bg-background rounded-lg p-4 border">
                                <div className="flex items-start justify-between gap-4 mb-2">
                                  <code className="text-xs bg-muted px-2 py-1 rounded font-mono">
                                    {fix.field_path}
                                  </code>
                                </div>
                                <div className="flex items-center gap-3 mb-3">
                                  <div className="flex-1">
                                    <span className="text-xs text-muted-foreground block mb-1">Current</span>
                                    <span className="text-sm bg-red-50 text-red-700 px-2 py-1 rounded inline-block">
                                      {fix.current_value || '(empty)'}
                                    </span>
                                  </div>
                                  <ArrowRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                                  <div className="flex-1">
                                    <span className="text-xs text-muted-foreground block mb-1">Suggested</span>
                                    <span className="text-sm bg-emerald-50 text-emerald-700 px-2 py-1 rounded inline-block">
                                      {fix.suggested_value || '(empty)'}
                                    </span>
                                  </div>
                                </div>
                                <p className="text-sm text-muted-foreground">{fix.reason}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Summary for FAIL cases */}
                      {isFail && sanityData?.summary && (
                        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                          <h4 className="font-medium text-sm mb-2 text-red-800">Overall Summary</h4>
                          <p className="text-sm text-red-700">{sanityData.summary.overall_rationale}</p>
                          {sanityData.summary.all_failures && sanityData.summary.all_failures.length > 0 && (
                            <ul className="mt-2 text-xs text-red-600 list-disc list-inside">
                              {sanityData.summary.all_failures.map((f, i) => (
                                <li key={i}>{f}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}

                      {/* Checks Summary */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {sanityData?.pricing_check && (
                          <div className="bg-background rounded-lg p-4 border">
                            <div className="flex items-center justify-between mb-2">
                              <span className="font-medium text-sm">Pricing Check</span>
                              {getCheckStatusBadge(sanityData.pricing_check.status)}
                            </div>
                            <p className="text-xs text-muted-foreground">{sanityData.pricing_check.rationale}</p>
                            {sanityData.pricing_check.warnings.length > 0 && (
                              <ul className="mt-2 text-xs text-amber-600 list-disc list-inside">
                                {sanityData.pricing_check.warnings.map((w, i) => (
                                  <li key={i}>{w}</li>
                                ))}
                              </ul>
                            )}
                            {sanityData.pricing_check.failures.length > 0 && (
                              <ul className="mt-2 text-xs text-red-600 list-disc list-inside">
                                {sanityData.pricing_check.failures.map((f, i) => (
                                  <li key={i}>{f}</li>
                                ))}
                              </ul>
                            )}
                          </div>
                        )}

                        {sanityData?.size_check && (
                          <div className="bg-background rounded-lg p-4 border">
                            <div className="flex items-center justify-between mb-2">
                              <span className="font-medium text-sm">Size Check</span>
                              {getCheckStatusBadge(sanityData.size_check.status)}
                            </div>
                            <p className="text-xs text-muted-foreground">{sanityData.size_check.rationale}</p>
                            {sanityData.size_check.warnings.length > 0 && (
                              <ul className="mt-2 text-xs text-amber-600 list-disc list-inside">
                                {sanityData.size_check.warnings.map((w, i) => (
                                  <li key={i}>{w}</li>
                                ))}
                              </ul>
                            )}
                          </div>
                        )}

                        {sanityData?.location_check && (
                          <div className="bg-background rounded-lg p-4 border">
                            <div className="flex items-center justify-between mb-2">
                              <span className="font-medium text-sm">Location Check</span>
                              {getCheckStatusBadge(sanityData.location_check.status)}
                            </div>
                            <p className="text-xs text-muted-foreground">{sanityData.location_check.rationale}</p>
                          </div>
                        )}
                      </div>

                      {/* Summary for FIX cases */}
                      {!isFail && sanityData?.summary && (
                        <div className="bg-background rounded-lg p-4 border">
                          <h4 className="font-medium text-sm mb-2">Overall Summary</h4>
                          <p className="text-sm text-muted-foreground">{sanityData.summary.overall_rationale}</p>
                        </div>
                      )}

                      {/* Action Buttons */}
                      <div className="flex items-center gap-3 pt-2 border-t">
                        <Button
                          onClick={() => {
                            // If a FAIL listing is currently being edited, approving should also save the edit
                            const fieldKey = editingField ? getFieldKey(editingField.listingId, editingField.fieldPath) : '';
                            const fieldValue = fieldKey ? fieldValues[fieldKey] || '' : '';
                            if (
                              isFail &&
                              editingField?.listingId === listing.id &&
                              fieldValue.trim()
                            ) {
                              saveFieldEdit();
                              return;
                            }
                            handleApprove(listing.id);
                          }}
                          disabled={processingListings.has(listing.id)}
                          className="bg-emerald-600 hover:bg-emerald-700"
                        >
                          {processingListings.has(listing.id) ? (
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          ) : (
                            <Check className="h-4 w-4 mr-2" />
                          )}
                          Approve
                        </Button>
                        <Button
                          variant="destructive"
                          onClick={() => handleReject(listing.id)}
                          disabled={processingListings.has(listing.id)}
                        >
                          {processingListings.has(listing.id) ? (
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          ) : (
                            <X className="h-4 w-4 mr-2" />
                          )}
                          Reject
                        </Button>
                        
                        <Button
                          variant="outline"
                          onClick={() => navigate(`/admin/listings/${listing.id}/edit`)}
                        >
                          <Pencil className="h-4 w-4 mr-2" />
                          Edit XML
                        </Button>

                        {details?.listing_url && (
                          <a 
                            href={details.listing_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 text-primary hover:underline text-sm ml-auto"
                          >
                            View Live Listing
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              </Card>
            );
          })}
        </div>
      )}
    </PageLayout>
  );
};

export default EditListingPage;
