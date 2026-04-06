import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { name, email, password, registrationCode } = await req.json();

    // Validate inputs
    if (!name || !email || !registrationCode) {
      return new Response(
        JSON.stringify({ success: false, error: 'Name, email, and registration code are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Starting admin registration for:', email);

    // Use service role to bypass RLS
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Step 1: Validate the registration code
    const { data: codeData, error: codeError } = await supabase
      .from('admin_registration_codes')
      .select('id, role, is_used')
      .eq('code', registrationCode)
      .eq('is_used', false)
      .maybeSingle();

    if (codeError || !codeData) {
      console.log('Invalid registration code:', registrationCode);
      return new Response(
        JSON.stringify({ success: false, error: 'Invalid or already used registration code' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Code validated, role:', codeData.role);

    // Step 2: Check if user already exists in auth
    const { data: existingUsers, error: listError } = await supabase.auth.admin.listUsers();
    
    if (listError) {
      console.error('Error checking existing users:', listError);
      return new Response(
        JSON.stringify({ success: false, error: 'Failed to verify user status' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const existingUser = existingUsers.users.find(u => u.email?.toLowerCase() === email.toLowerCase());
    let userId: string;
    let isExistingUser = false;

    if (existingUser) {
      // User already exists - use their existing account
      console.log('User already exists with ID:', existingUser.id);
      userId = existingUser.id;
      isExistingUser = true;

      // Check if they're already an admin
      const { data: existingAdmin } = await supabase
        .from('admin_users')
        .select('id')
        .eq('id', userId)
        .maybeSingle();

      if (existingAdmin) {
        return new Response(
          JSON.stringify({ success: false, error: 'This user is already registered as an admin' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    } else {
      // New user - password is required
      if (!password || password.length < 8) {
        return new Response(
          JSON.stringify({ success: false, error: 'Password is required (minimum 8 characters) for new accounts' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Create new auth user
      const { data: authData, error: authError } = await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true, // Auto-confirm email for admin users
        user_metadata: { name }
      });

      if (authError) {
        console.error('Error creating auth user:', authError);
        return new Response(
          JSON.stringify({ success: false, error: authError.message }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (!authData.user) {
        return new Response(
          JSON.stringify({ success: false, error: 'Failed to create user account' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      console.log('New auth user created with ID:', authData.user.id);
      userId = authData.user.id;
    }

    // Step 3: Create the admin_users entry
    const { error: adminError } = await supabase
      .from('admin_users')
      .insert({
        id: userId,
        name,
        email,
        role: codeData.role
      });

    if (adminError) {
      console.error('Error creating admin user entry:', adminError);
      // If we just created a new user, clean them up
      if (!isExistingUser) {
        await supabase.auth.admin.deleteUser(userId);
      }
      return new Response(
        JSON.stringify({ success: false, error: 'Failed to create admin profile' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Admin user entry created');

    // Step 4: Mark the registration code as used
    const { error: updateError } = await supabase
      .from('admin_registration_codes')
      .update({ is_used: true, used_by: userId })
      .eq('id', codeData.id);

    if (updateError) {
      console.error('Error marking code as used:', updateError);
      // Non-fatal error, continue
    }

    const roleLabel = codeData.role.replace('gpn_', '');
    const message = isExistingUser 
      ? `Your existing account has been upgraded to ${roleLabel} admin. You can log in with your existing credentials.`
      : `Account created successfully as ${roleLabel} admin. You can now log in.`;

    console.log('Registration completed successfully. Existing user:', isExistingUser);

    return new Response(
      JSON.stringify({ 
        success: true, 
        message,
        role: codeData.role,
        isExistingUser
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Unexpected error:', error);
    return new Response(
      JSON.stringify({ success: false, error: 'An unexpected error occurred' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
