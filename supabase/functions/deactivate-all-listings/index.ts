import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    // Create Supabase client with service role key
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get the authorization header
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'No authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify the user is authenticated
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if user is an admin
    const { data: adminUser, error: adminError } = await supabase
      .from('admin_users')
      .select('role')
      .eq('id', user.id)
      .single();

    if (adminError || !adminUser) {
      return new Response(
        JSON.stringify({ error: 'Not authorized - admin access required' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Parse request body to get optional agencyId filter
    const body = await req.json().catch(() => ({}));
    const { agencyId } = body;

    // Build query for active listings
    let query = supabase
      .from('listings')
      .select('id, formatted_content')
      .eq('is_active', true);

    // If agencyId is provided, filter by agency
    if (agencyId && agencyId !== 'all') {
      query = query.eq('agency_id', agencyId);
    }

    const { data: activeListings, error: fetchError } = await query;

    if (fetchError) {
      console.error('Error fetching active listings:', fetchError);
      return new Response(
        JSON.stringify({ error: 'Failed to fetch active listings' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!activeListings || activeListings.length === 0) {
      return new Response(
        JSON.stringify({ success: true, message: 'No active listings to deactivate', count: 0 }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Process each listing
    let successCount = 0;
    let errorCount = 0;

    for (const listing of activeListings) {
      try {
        // Update formatted_content to set active="false"
        let updatedFormattedContent = listing.formatted_content;
        if (updatedFormattedContent) {
          updatedFormattedContent = updatedFormattedContent.replace(
            /<listing\s+active="true"/,
            '<listing active="false"'
          );
        }

        // Update the listing
        const { error: updateError } = await supabase
          .from('listings')
          .update({
            is_active: false,
            formatted_content: updatedFormattedContent,
            needs_rea_resubmission: true,
            updated_at: new Date().toISOString(),
          })
          .eq('id', listing.id);

        if (updateError) {
          console.error(`Error updating listing ${listing.id}:`, updateError);
          errorCount++;
        } else {
          successCount++;
        }
      } catch (err) {
        console.error(`Error processing listing ${listing.id}:`, err);
        errorCount++;
      }
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: `Deactivated ${successCount} listings${errorCount > 0 ? `, ${errorCount} failed` : ''}`,
        successCount,
        errorCount,
        totalProcessed: activeListings.length
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Unexpected error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
