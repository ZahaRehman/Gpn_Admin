import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  CheckCircle2, 
  XCircle, 
  Clock, 
  AlertTriangle,
  FileText,
  Cog,
  Search,
  Shield,
  Upload,
  RefreshCw,
  Info,
  ChevronDown,
  ChevronUp
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

interface StatusTimelineProps {
  listing: {
    created_at: string;
    updated_at?: string;
    transformation_status: string | null;
    sanity_check_status: string | null;
    sanity_check_response: string | null;
    structural_validation_status?: string | null;
    semantic_completion_status?: string | null;
    planning_strategy_status?: string | null;
    price_extraction_status?: string | null;
    needs_rea_resubmission?: boolean;
    source?: string | null;
    is_active?: boolean | null;
    feedback_message?: string | null;
    property_listing_id?: string | null;
  };
}

interface TimelineEvent {
  id: string;
  label: string;
  status: 'success' | 'pending' | 'failed' | 'warning' | 'not_started';
  icon: React.ReactNode;
  description: string;
  details?: string[];
  timestamp?: string;
  rawStatus?: string | null;
}

const getStatusFromValue = (value: string | null | undefined): 'success' | 'pending' | 'failed' | 'warning' | 'not_started' => {
  if (!value) return 'not_started';
  const lower = value.toLowerCase();
  if (lower === 'success' || lower === 'pass' || lower === 'completed' || lower === 'valid') return 'success';
  if (lower === 'pending' || lower === 'processing' || lower === 'in_progress') return 'pending';
  if (lower === 'failed' || lower === 'fail' || lower === 'error' || lower === 'rejected' || lower === 'dropped') return 'failed';
  if (lower === 'fix' || lower === 'warning' || lower === 'inconsistent_state') return 'warning';
  return 'pending';
};

const getStatusDescription = (stage: string, status: string | null | undefined): string => {
  if (!status) return 'Not yet processed';
  
  const statusMap: Record<string, Record<string, string>> = {
    upload: {
      default: 'Listing uploaded to the system'
    },
    structural_validation: {
      success: 'XML structure validated successfully - all required fields present',
      valid: 'XML structure validated successfully - all required fields present',
      pending: 'Validating XML structure and required fields...',
      failed: 'XML structure validation failed - missing required fields or invalid format',
      default: 'Checking required fields and format'
    },
    price_extraction: {
      success: 'Price information extracted and normalized',
      pending: 'Extracting and normalizing price data...',
      failed: 'Could not extract price information from listing',
      default: 'Parsing pricing details from content'
    },
    semantic_completion: {
      success: 'Content enriched with enhanced descriptions',
      pending: 'Enhancing listing content and descriptions...',
      failed: 'Content enrichment failed - using original content',
      default: 'Improving listing descriptions and details'
    },
    planning_strategy: {
      success: 'Processing strategy optimized for this listing type',
      pending: 'Determining optimal processing strategy...',
      failed: 'Strategy determination failed - using default processing',
      default: 'Planning listing workflow based on content'
    },
    sanity_check: {
      pass: 'All quality checks passed - listing ready for publication',
      fix: 'Minor issues found that require admin review',
      fail: 'Quality check failed - manual intervention required',
      pending: 'Running quality and consistency checks...',
      default: 'Verifying listing quality and data accuracy'
    },
    transformation: {
      success: 'Listing transformed and ready for publishing',
      pending: 'Processing and preparing final listing format...',
      failed: 'Transformation failed - check listing data',
      rejected: 'Listing was rejected during processing',
      dropped: 'Listing was dropped due to processing errors',
      inconsistent_state: 'Inconsistent state detected - requires review',
      not_processed: 'Listing has not been processed yet',
      default: 'Preparing final output format'
    }
  };

  const stageMap = statusMap[stage] || {};
  const statusLower = status?.toLowerCase() || 'default';
  return stageMap[statusLower] || stageMap['default'] || status || 'Processing';
};

// Parse sanity check response to extract human-readable issues
const parseSanityCheckIssues = (response: string | null): string[] => {
  if (!response) return [];
  
  try {
    const parsed = JSON.parse(response);
    const issues: string[] = [];
    
    // Check for overall status issues
    if (parsed.overall_status && parsed.overall_status !== 'PASS') {
      if (parsed.overall_status === 'FIX') {
        issues.push('Issues detected that can be fixed');
      } else if (parsed.overall_status === 'FAIL') {
        issues.push('Critical issues require manual review');
      }
    }
    
    // Extract suggested fixes
    if (parsed.suggested_fixes && Array.isArray(parsed.suggested_fixes)) {
      parsed.suggested_fixes.forEach((fix: { field?: string; issue?: string; suggestion?: string }) => {
        if (fix.field && fix.issue) {
          issues.push(`${fix.field}: ${fix.issue}`);
        } else if (fix.suggestion) {
          issues.push(fix.suggestion);
        }
      });
    }
    
    // Extract failed fields
    if (parsed.failed_fields && Array.isArray(parsed.failed_fields)) {
      parsed.failed_fields.forEach((field: string | { field?: string; reason?: string }) => {
        if (typeof field === 'string') {
          issues.push(`Field validation failed: ${field}`);
        } else if (field.field && field.reason) {
          issues.push(`${field.field}: ${field.reason}`);
        }
      });
    }
    
    // Check pricing validation
    if (parsed.pricing_check && parsed.pricing_check.status !== 'PASS') {
      if (parsed.pricing_check.reason) {
        issues.push(`Price: ${parsed.pricing_check.reason}`);
      }
    }
    
    // Check location validation
    if (parsed.location_check && parsed.location_check.status !== 'PASS') {
      if (parsed.location_check.reason) {
        issues.push(`Location: ${parsed.location_check.reason}`);
      }
    }
    
    // Check size validation
    if (parsed.size_check && parsed.size_check.status !== 'PASS') {
      if (parsed.size_check.reason) {
        issues.push(`Size: ${parsed.size_check.reason}`);
      }
    }
    
    return issues.slice(0, 5); // Limit to 5 most relevant issues
  } catch {
    return [];
  }
};

// Determine resubmission reason
const getResubmissionReasons = (listing: StatusTimelineProps['listing']): string[] => {
  const reasons: string[] = [];
  
  // Check transformation status
  if (listing.transformation_status === 'pending') {
    reasons.push('Content was updated and requires reprocessing');
  }
  
  // Check sanity check status
  if (listing.sanity_check_status === 'FIX' || listing.sanity_check_status === 'FAIL') {
    reasons.push('Quality check issues need to be resolved');
  }
  
  // Check for feedback message
  if (listing.feedback_message) {
    reasons.push('Feedback provided requires listing update');
  }
  
  // If no specific reason found but resubmission is needed
  if (reasons.length === 0 && listing.needs_rea_resubmission) {
    reasons.push('Listing content was modified and needs to be resynced with portal');
  }
  
  return reasons;
};

const TimelineEventItem: React.FC<{ 
  event: TimelineEvent; 
  isLast: boolean;
}> = ({ event, isLast }) => {
  const [isOpen, setIsOpen] = React.useState(false);
  const hasDetails = event.details && event.details.length > 0;
  
  const getStatusIcon = (status: TimelineEvent['status']) => {
    switch (status) {
      case 'success':
        return <CheckCircle2 className="h-5 w-5 text-emerald-600" />;
      case 'failed':
        return <XCircle className="h-5 w-5 text-destructive" />;
      case 'warning':
        return <AlertTriangle className="h-5 w-5 text-amber-500" />;
      case 'pending':
        return <Clock className="h-5 w-5 text-blue-500" />;
      default:
        return <Clock className="h-5 w-5 text-muted-foreground" />;
    }
  };

  const getStatusBadge = (status: TimelineEvent['status']) => {
    const variants: Record<TimelineEvent['status'], string> = {
      success: 'bg-emerald-100 text-emerald-800',
      failed: 'bg-red-100 text-red-800',
      warning: 'bg-amber-100 text-amber-800',
      pending: 'bg-blue-100 text-blue-800',
      not_started: 'bg-muted text-muted-foreground'
    };
    
    const labels: Record<TimelineEvent['status'], string> = {
      success: 'Complete',
      failed: 'Failed',
      warning: 'Needs Review',
      pending: 'Processing',
      not_started: 'Pending'
    };

    return (
      <Badge className={cn("text-xs", variants[status])}>
        {labels[status]}
      </Badge>
    );
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return null;
    return new Date(dateString).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="relative flex items-start gap-4">
      {/* Status icon circle */}
      <div className={cn(
        "relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 bg-background",
        event.status === 'success' && "border-emerald-500",
        event.status === 'failed' && "border-destructive",
        event.status === 'warning' && "border-amber-500",
        event.status === 'pending' && "border-blue-500",
        event.status === 'not_started' && "border-muted-foreground/30"
      )}>
        {getStatusIcon(event.status)}
      </div>

      {/* Event content */}
      <div className="flex-1 min-w-0 pt-1">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-medium text-sm">{event.label}</span>
          {getStatusBadge(event.status)}
          {event.rawStatus && event.status !== 'not_started' && (
            <span className="text-xs text-muted-foreground font-mono">
              ({event.rawStatus})
            </span>
          )}
        </div>
        <p className="text-sm text-muted-foreground mt-0.5">
          {event.description}
        </p>
        {event.timestamp && (
          <p className="text-xs text-muted-foreground/70 mt-1">
            {formatDate(event.timestamp)}
          </p>
        )}
        
        {/* Expandable details */}
        {hasDetails && (
          <Collapsible open={isOpen} onOpenChange={setIsOpen} className="mt-2">
            <CollapsibleTrigger className="flex items-center gap-1 text-xs text-primary hover:text-primary/80 transition-colors">
              <Info className="h-3 w-3" />
              <span>{isOpen ? 'Hide details' : 'Show details'}</span>
              {isOpen ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            </CollapsibleTrigger>
            <CollapsibleContent className="mt-2">
              <div className="bg-muted/50 rounded-md p-3 space-y-1.5">
                {event.details!.map((detail, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-xs">
                    <span className="text-muted-foreground">•</span>
                    <span className="text-foreground">{detail}</span>
                  </div>
                ))}
              </div>
            </CollapsibleContent>
          </Collapsible>
        )}
      </div>
    </div>
  );
};

const StatusTimeline: React.FC<StatusTimelineProps> = ({ listing }) => {
  // Parse sanity check issues
  const sanityIssues = parseSanityCheckIssues(listing.sanity_check_response);
  const resubmissionReasons = getResubmissionReasons(listing);

  // Build timeline events from listing status fields
  const events: TimelineEvent[] = [
    {
      id: 'upload',
      label: 'Upload',
      status: 'success', // Always success if listing exists
      icon: <Upload className="h-4 w-4" />,
      description: `Uploaded via ${listing.source || 'manual entry'}`,
      details: listing.property_listing_id ? [`Property ID: ${listing.property_listing_id}`] : undefined,
      timestamp: listing.created_at
    },
    {
      id: 'structural_validation',
      label: 'Structure Validation',
      status: getStatusFromValue(listing.structural_validation_status),
      icon: <FileText className="h-4 w-4" />,
      description: getStatusDescription('structural_validation', listing.structural_validation_status),
      rawStatus: listing.structural_validation_status,
      details: listing.structural_validation_status === 'failed' ? ['XML structure did not match expected format', 'Check for missing required elements'] : undefined
    },
    {
      id: 'semantic_completion',
      label: 'Content Enhancement',
      status: getStatusFromValue(listing.semantic_completion_status),
      icon: <Cog className="h-4 w-4" />,
      description: getStatusDescription('semantic_completion', listing.semantic_completion_status),
      rawStatus: listing.semantic_completion_status
    },
    {
      id: 'planning_strategy',
      label: 'Processing Strategy',
      status: getStatusFromValue(listing.planning_strategy_status),
      icon: <Cog className="h-4 w-4" />,
      description: getStatusDescription('planning_strategy', listing.planning_strategy_status),
      rawStatus: listing.planning_strategy_status
    },
    {
      id: 'sanity_check',
      label: 'Quality Check',
      status: getStatusFromValue(listing.sanity_check_status),
      icon: <Shield className="h-4 w-4" />,
      description: getStatusDescription('sanity_check', listing.sanity_check_status),
      rawStatus: listing.sanity_check_status,
      details: sanityIssues.length > 0 ? sanityIssues : undefined
    },
    {
      id: 'transformation',
      label: 'Final Processing',
      status: getStatusFromValue(listing.transformation_status),
      icon: <RefreshCw className="h-4 w-4" />,
      description: getStatusDescription('transformation', listing.transformation_status),
      rawStatus: listing.transformation_status,
      timestamp: listing.updated_at,
      details: listing.feedback_message ? [`Feedback: ${listing.feedback_message}`] : undefined
    }
  ];

  // Add resubmission event if needed
  if (listing.needs_rea_resubmission) {
    events.push({
      id: 'resubmission',
      label: 'Resubmission Required',
      status: 'warning',
      icon: <AlertTriangle className="h-4 w-4" />,
      description: 'Listing will be included in next portal sync',
      details: resubmissionReasons.length > 0 ? resubmissionReasons : ['Listing content was modified']
    });
  }

  // Calculate overall progress
  const completedSteps = events.filter(e => e.status === 'success').length;
  const totalSteps = events.length;
  const failedSteps = events.filter(e => e.status === 'failed').length;
  const warningSteps = events.filter(e => e.status === 'warning').length;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">Processing Timeline</CardTitle>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>{completedSteps}/{totalSteps} steps complete</span>
            {failedSteps > 0 && (
              <Badge variant="destructive" className="text-xs">
                {failedSteps} failed
              </Badge>
            )}
            {warningSteps > 0 && (
              <Badge className="text-xs bg-amber-100 text-amber-800">
                {warningSteps} warning{warningSteps > 1 ? 's' : ''}
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="relative">
          {/* Timeline line */}
          <div className="absolute left-[22px] top-0 bottom-0 w-0.5 bg-border" />
          
          {/* Timeline events */}
          <div className="space-y-4">
            {events.map((event, index) => (
              <TimelineEventItem 
                key={event.id} 
                event={event} 
                isLast={index === events.length - 1}
              />
            ))}
          </div>
        </div>

        {/* Active status summary */}
        <div className="mt-6 pt-4 border-t">
          <div className="flex items-center gap-3 text-sm flex-wrap">
            <span className="text-muted-foreground">Current Status:</span>
            <Badge 
              className={cn(
                listing.is_active ? "bg-emerald-100 text-emerald-800" : "bg-muted text-muted-foreground"
              )}
            >
              {listing.is_active ? 'Active' : 'Inactive'}
            </Badge>
            {listing.transformation_status && (
              <Badge variant="outline" className="font-mono text-xs">
                {listing.transformation_status}
              </Badge>
            )}
          </div>
          
          {/* Feedback message if present */}
          {listing.feedback_message && (
            <div className="mt-3 p-3 bg-amber-50 dark:bg-amber-950/20 rounded-md border border-amber-200 dark:border-amber-800">
              <div className="flex items-start gap-2">
                <Info className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-amber-800 dark:text-amber-200">Feedback</p>
                  <p className="text-sm text-amber-700 dark:text-amber-300 mt-0.5">{listing.feedback_message}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default StatusTimeline;
