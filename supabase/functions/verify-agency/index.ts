
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.14.0';

// Define CORS headers for browser requests
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Create a Supabase client
const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
const supabaseAnonKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
const supabase = createClient(supabaseUrl, supabaseAnonKey);

// API endpoint and token
const SFTP_SERVER = Deno.env.get("SFTP_API_URL");
const API_SECRET_TOKEN = Deno.env.get("API_SECRET_TOKEN") || '';

// Helper function to create a user via the SFTP API
async function createUser(name: string, agency_id: string, email: string) {
  try {
    console.log(`Creating user for: ${name} (${email}) with ID: ${agency_id}`);
    
    const response = await fetch(`${SFTP_SERVER}/create_user`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${API_SECRET_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        username: name,
        agency_id: agency_id,
        email: email
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error("❌ Failed to create user:", errorData);
      return { success: false, error: errorData };
    }

    const data = await response.json();
    console.log("✅ User created successfully:", data);
    return { success: true, data };
  } catch (error) {
    console.error("❌ Exception during user creation:", error);
    return { success: false, error: { message: error.message } };
  }
}

// Helper function to send an email via the SFTP server
async function sendWelcomeEmail(email: string, agencyName: string) {
  try {
    console.log(`Sending welcome email to: ${email} (${agencyName})`);
    
    const response = await fetch(`${SFTP_SERVER}/send_email`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${API_SECRET_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        to_email: email,
        agency_name: agencyName
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error("❌ Failed to send welcome email:", errorData);
      return { success: false, error: errorData };
    }

    const data = await response.json();
    console.log("✅ Welcome email sent successfully to", email);
    return { success: true, data };
  } catch (error) {
    console.error("❌ Error sending welcome email:", error);
    return { success: false, error: { message: error.message } };
  }
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: corsHeaders,
    });
  }
  
  try {
    // Get the JWT token from the request
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Not authenticated' }),
        { 
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // Verify the user has appropriate admin permissions
    const { data: userData, error: userError } = await supabase.auth.getUser(
      authHeader.replace('Bearer ', '')
    );
    
    if (userError || !userData.user) {
      return new Response(
        JSON.stringify({ error: 'Authentication error', details: userError?.message }),
        { 
          status: 401, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }
    
    // Check if the user is an admin or super admin by querying the admin_users table
    const { data: adminData, error: adminError } = await supabase
      .from('admin_users')
      .select('role')
      .eq('id', userData.user.id)
      .single();

    if (adminError || !adminData) {
      return new Response(
        JSON.stringify({ error: 'Insufficient permissions', details: 'User does not have the required admin role' }),
        { 
          status: 403, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    const userRole = adminData.role;

    if (userRole !== "gpn_admin" && userRole !== "gpn_super_admin") {
      return new Response(
        JSON.stringify({ error: 'Insufficient permissions', details: 'User does not have the required admin role' }),
        { 
          status: 403, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }
    
   

    // Parse the request body
    const requestData = await req.json();
    const { name, agency_id, email } = requestData;

    console.log("Request data:", requestData);

    if (!name || !agency_id || !email) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields', details: 'name, agency_id, and email are required' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Step 1: Create a user account
    const createUserResult = await createUser(name, agency_id, email);
    if (!createUserResult.success) {
      return new Response(
        JSON.stringify({ 
          error: 'User creation failed', 
          details: createUserResult.error?.message || 'Unknown error during user creation',
          step: 'create_user'
        }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }
    
    // Step 2: Send welcome email to the agency user
    const emailResult = await sendWelcomeEmail(email, name);
    if (!emailResult.success) {
      return new Response(
        JSON.stringify({ 
          error: 'Failed to send welcome email', 
          details: emailResult.error?.message || 'Unknown error during email sending',
          step: 'send_email'
        }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }
    
    // Step 3: Get user's document URLs before updating status
    let documentUrls = null;
    try {
      const { data: userData, error: getUserError } = await supabase
        .from('agency_users')
        .select('document_urls')
        .eq('id', agency_id)
        .single();
        
      if (getUserError) {
        console.error('Failed to get user documents:', getUserError);
        return new Response(
          JSON.stringify({ 
            error: 'Failed to get user documents', 
            details: getUserError.message,
            step: 'get_documents'
          }),
          { 
            status: 500, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        );
      }
      
      documentUrls = userData.document_urls;
    } catch (getError) {
      console.error("Exception during document retrieval:", getError);
      return new Response(
        JSON.stringify({ 
          error: 'Exception during document retrieval', 
          details: getError.message,
          step: 'get_documents'
        }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Step 4: Update the agency user's status to "verified" in the database
    try {
      const { error: updateError } = await supabase
        .from('agency_users')
        .update({ status: 'verified' })
        .eq('id', agency_id);
        
      if (updateError) {
        console.error('Database update error:', updateError);
        return new Response(
          JSON.stringify({ 
            error: 'Failed to update user status', 
            details: updateError.message,
            step: 'update_status'
          }),
          { 
            status: 500, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        );
      }
    } catch (updateError) {
      console.error("Exception during status update:", updateError);
      return new Response(
        JSON.stringify({ 
          error: 'Exception during status update', 
          details: updateError.message,
          step: 'update_status'
        }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Step 5: Delete uploaded documents from storage after successful verification
    try {
      if (documentUrls && typeof documentUrls === 'object') {
        console.log('Deleting uploaded documents for verified user:', agency_id);
        
        const filesToDelete = [];
        
        // Extract file paths from document_urls
        for (const [documentType, documentData] of Object.entries(documentUrls)) {
          if (documentData && typeof documentData === 'object' && documentData.path) {
            filesToDelete.push(documentData.path);
          }
        }
        
        // Delete files from storage
        if (filesToDelete.length > 0) {
          const { error: deleteError } = await supabase.storage
            .from('user_documents')
            .remove(filesToDelete);
            
          if (deleteError) {
            console.error('Failed to delete some documents:', deleteError);
            // Don't fail the verification process if document deletion fails
            // Just log the error and continue
          } else {
            console.log(`✅ Successfully deleted ${filesToDelete.length} documents for user ${agency_id}`);
            
            // Step 6: Clear document_urls from database after successful storage deletion
            const { error: clearUrlsError } = await supabase
              .from('agency_users')
              .update({ document_urls: null })
              .eq('id', agency_id);
              
            if (clearUrlsError) {
              console.error('Failed to clear document URLs from database:', clearUrlsError);
              // Don't fail the verification process if clearing URLs fails
            } else {
              console.log('✅ Successfully cleared document URLs from database');
            }
          }
        }
      }
    } catch (deleteError) {
      console.error("Exception during document deletion:", deleteError);
      // Don't fail the verification process if document deletion fails
      // The user is already verified at this point
    }
    
    // If all steps completed successfully
    const message = `User "${name}" (Agency ID: ${agency_id}) was verified successfully. Verification email sent to ${email}.`;
    
    return new Response(
      JSON.stringify({ 
        success: true, 
        message,
        steps_completed: ['create_user', 'send_email', 'update_status', 'delete_documents']
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  } catch (error) {
    console.error('Error:', error);
    
    return new Response(
      JSON.stringify({ 
        error: 'Internal Server Error', 
        details: error.message,
        step: 'unknown'
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
