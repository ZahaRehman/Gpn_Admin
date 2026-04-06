
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.7.1";

interface RequestBody {
  filter: string;
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Create a Supabase client with the service role key
    const supabaseUrl = Deno.env.get("SUPABASE_URL") as string;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") as string;
    const supabase = createClient(supabaseUrl, supabaseKey);
    
    // Check for authentication
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing authorization header" }), {
        status: 401,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }
    
    // Verify the user is authenticated and get their metadata
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      console.error("Auth error:", authError);
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }
    
    // Check if the user is an admin by querying the admin_users table
    const { data: adminUserData, error: adminCheckError } = await supabase
      .from('admin_users')
      .select('role')
      .eq('id', user.id)
      .single();
    
    if (adminCheckError) {
      console.error("Admin check error:", adminCheckError);
      return new Response(JSON.stringify({ error: "Unauthorized: Admin access required" }), {
        status: 403,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }
    
    const userRole = adminUserData?.role;
    console.log("User role from database:", userRole);
    
    if (!userRole || !["gpn_super_admin", "gpn_admin"].includes(userRole)) {
      return new Response(JSON.stringify({ error: "Unauthorized: Admin access required" }), {
        status: 403,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }
    
    // Parse request body
    const { filter } = await req.json() as RequestBody;
    
    // Fetch admin users from the admin_users table with their auth user data
    const { data: adminUsersData, error: fetchError } = await supabase
      .from('admin_users')
      .select('*');
    
    if (fetchError) {
      console.error("Fetch error:", fetchError);
      return new Response(JSON.stringify({ error: fetchError.message }), {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }
    
    // Filter based on the requested filter
    let filteredUsers = adminUsersData || [];
    
    if (filter === "gpn_super_admin") {
      filteredUsers = filteredUsers.filter(user => user.role === "gpn_super_admin");
    } else if (filter === "gpn_admin") {
      filteredUsers = filteredUsers.filter(user => user.role === "gpn_admin");
    }
    // If no specific filter, return all admin users
    
    console.log(`Found ${filteredUsers.length} admin users`);
    
    return new Response(JSON.stringify(filteredUsers), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (error) {
    console.error("Function error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  }
});
