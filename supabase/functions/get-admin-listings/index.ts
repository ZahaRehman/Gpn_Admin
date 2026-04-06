import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface RequestBody {
  page: number;
  pageSize: number;
  agencyId?: string;
  statusFilter?: string;
  sanityCheckFilter?: string;
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Verify user is authenticated and is admin
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'No authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Check if user is admin
    const { data: adminUser, error: adminError } = await supabase
      .from('admin_users')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    if (adminError || !adminUser || !['gpn_admin', 'gpn_super_admin'].includes(adminUser.role)) {
      return new Response(JSON.stringify({ error: 'Not authorized as admin' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body: RequestBody = await req.json();
    const { page = 1, pageSize = 50, agencyId, statusFilter, sanityCheckFilter } = body;
    
    const offset = (page - 1) * pageSize;
    
    console.log(`Fetching listings: page=${page}, pageSize=${pageSize}, agencyId=${agencyId}, statusFilter=${statusFilter}, sanityCheckFilter=${sanityCheckFilter}`);

    // Build count query
    let countQuery = supabase
      .from('listings')
      .select('id', { count: 'exact', head: true });

    if (agencyId && agencyId !== 'all') {
      countQuery = countQuery.eq('agency_id', agencyId);
    }

    if (statusFilter && statusFilter !== 'all') {
      if (statusFilter === 'active') {
        countQuery = countQuery.eq('is_active', true);
      } else if (statusFilter === 'inactive') {
        countQuery = countQuery.eq('is_active', false);
      } else {
        countQuery = countQuery.eq('transformation_status', statusFilter);
      }
    }

    if (sanityCheckFilter && sanityCheckFilter !== 'all') {
      if (sanityCheckFilter === 'FIX_OR_FAIL') {
        countQuery = countQuery.in('sanity_check_status', ['FIX', 'FAIL']);
      } else {
        countQuery = countQuery.eq('sanity_check_status', sanityCheckFilter);
      }
    }

    const { count, error: countError } = await countQuery;
    
    if (countError) {
      console.error('Count query error:', countError);
      return new Response(JSON.stringify({ error: 'Failed to count listings', details: countError.message }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    console.log(`Total count: ${count}`);

    // Build main query - fetch listings WITHOUT joins
    let listingsQuery = supabase
      .from('listings')
      .select('id, created_at, updated_at, transformation_status, is_active, agency_id, property_listing_id, feedback_message, sanity_check_status, sanity_check_response, raw_content, formatted_content, structural_validation_status, semantic_completion_status, planning_strategy_status, price_extraction_status, needs_rea_resubmission, source')
      .order('created_at', { ascending: false })
      .range(offset, offset + pageSize - 1);

    if (agencyId && agencyId !== 'all') {
      listingsQuery = listingsQuery.eq('agency_id', agencyId);
    }

    if (statusFilter && statusFilter !== 'all') {
      if (statusFilter === 'active') {
        listingsQuery = listingsQuery.eq('is_active', true);
      } else if (statusFilter === 'inactive') {
        listingsQuery = listingsQuery.eq('is_active', false);
      } else {
        listingsQuery = listingsQuery.eq('transformation_status', statusFilter);
      }
    }

    if (sanityCheckFilter && sanityCheckFilter !== 'all') {
      if (sanityCheckFilter === 'FIX_OR_FAIL') {
        listingsQuery = listingsQuery.in('sanity_check_status', ['FIX', 'FAIL']);
      } else {
        listingsQuery = listingsQuery.eq('sanity_check_status', sanityCheckFilter);
      }
    }

    const { data: listings, error: listingsError } = await listingsQuery;

    if (listingsError) {
      console.error('Listings query error:', listingsError);
      return new Response(JSON.stringify({ error: 'Failed to fetch listings', details: listingsError.message }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (!listings || listings.length === 0) {
      return new Response(JSON.stringify({ listings: [], totalCount: count || 0 }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    console.log(`Fetched ${listings.length} listings`);

    // Fetch agency names separately
    const agencyIds = [...new Set(listings.map(l => l.agency_id).filter(Boolean))];
    const { data: agencies, error: agenciesError } = await supabase
      .from('agency_users')
      .select('id, name, email')
      .in('id', agencyIds);

    if (agenciesError) {
      console.error('Agencies query error:', agenciesError);
    }

    const agencyMap = new Map((agencies || []).map(a => [a.id, { name: a.name, email: a.email }]));

    // Fetch listing details separately
    const listingIds = listings.map(l => l.id);
    const { data: details, error: detailsError } = await supabase
      .from('listing_details')
      .select('listing_id, title, address, price, type, image, listing_url')
      .in('listing_id', listingIds);

    if (detailsError) {
      console.error('Details query error:', detailsError);
    }

    const detailsMap = new Map((details || []).map(d => [d.listing_id, d]));

    // Helper function to extract title from XML formatted_content
    const extractTitleFromXml = (xmlContent: string | null): string | null => {
      if (!xmlContent) return null;
      try {
        // Try to extract headline first
        const headlineMatch = xmlContent.match(/<headline[^>]*>([^<]+)<\/headline>/i);
        if (headlineMatch) return headlineMatch[1].trim();
        
        // Try street-address as fallback for title
        const streetMatch = xmlContent.match(/<street-address[^>]*>([^<]+)<\/street-address>/i);
        if (streetMatch) return streetMatch[1].trim();
        
        return null;
      } catch {
        return null;
      }
    };

    // Helper function to extract address from XML
    const extractAddressFromXml = (xmlContent: string | null): string | null => {
      if (!xmlContent) return null;
      try {
        const parts = [];
        const streetMatch = xmlContent.match(/<street-address[^>]*>([^<]+)<\/street-address>/i);
        const suburbMatch = xmlContent.match(/<suburb[^>]*>([^<]+)<\/suburb>/i);
        const stateMatch = xmlContent.match(/<state[^>]*>([^<]+)<\/state>/i);
        
        if (streetMatch) parts.push(streetMatch[1].trim());
        if (suburbMatch) parts.push(suburbMatch[1].trim());
        if (stateMatch) parts.push(stateMatch[1].trim());
        
        return parts.length > 0 ? parts.join(', ') : null;
      } catch {
        return null;
      }
    };

    // Combine data
    const enrichedListings = listings.map(listing => {
      const existingDetails = detailsMap.get(listing.id);
      
      // If no listing_details, try to extract from formatted_content
      if (!existingDetails && listing.formatted_content) {
        const extractedTitle = extractTitleFromXml(listing.formatted_content);
        const extractedAddress = extractAddressFromXml(listing.formatted_content);
        
        if (extractedTitle || extractedAddress) {
          return {
            ...listing,
            agency_users: agencyMap.get(listing.agency_id) || { name: 'Unknown', email: '' },
            listing_details: [{
              title: extractedTitle || listing.property_listing_id || 'Untitled',
              address: extractedAddress || null,
              price: null,
              type: null,
              image: null,
              listing_url: null,
            }],
          };
        }
      }
      
      return {
        ...listing,
        agency_users: agencyMap.get(listing.agency_id) || { name: 'Unknown', email: '' },
        listing_details: existingDetails ? [existingDetails] : [],
      };
    });

    console.log(`Returning ${enrichedListings.length} enriched listings`);

    return new Response(JSON.stringify({ 
      listings: enrichedListings, 
      totalCount: count || 0 
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Edge function error:', error);
    return new Response(JSON.stringify({ error: 'Internal server error', details: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
