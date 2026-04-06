
// Enhanced: clear invite message with role, inviter, and signup URL.

import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const FROM_EMAIL = "GPN Portal <no-reply@ayla-app.com>";

interface InvitePayload {
  email: string;
  code: string;
  role: string;
  invited_by: string;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405, headers: corsHeaders });
  }

  try {
    const { email, code, role, invited_by }: InvitePayload = await req.json();
    
    console.log("Received invite request for:", email, "with role:", role);

    if (!email || !code || !role) {
      console.error("Missing required fields:", { email: !!email, code: !!code, role: !!role });
      return new Response(JSON.stringify({ error: "Missing fields!" }), {
        status: 400,
        headers: corsHeaders,
      });
    }
    
    if (!RESEND_API_KEY) {
      console.error("RESEND_API_KEY is not configured");
      return new Response(JSON.stringify({ error: "Email service not configured" }), {
        status: 500,
        headers: corsHeaders,
      });
    }

    const formattedRole = role.replace("gpn_", "").replace("_", " ").toUpperCase();
    // Use the actual app URL, not the edge function host
    const signupUrl = "https://gpnadmin.ayla.app/signup";
    
    const bodyHtml = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #F6F5F7;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #F6F5F7; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="background-color: #ffffff; border-radius: 12px; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08); overflow: hidden;">
          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(135deg, #E4002B 0%, #B8001F 100%); padding: 40px 40px; text-align: center;">
              <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 600; letter-spacing: -0.5px;">
                You're Invited! 🎉
              </h1>
              <p style="margin: 12px 0 0 0; color: rgba(255, 255, 255, 0.9); font-size: 16px;">
                Join the GPN Portal Team
              </p>
            </td>
          </tr>
          
          <!-- Body -->
          <tr>
            <td style="padding: 40px;">
              <p style="margin: 0 0 20px 0; color: #1F1E20; font-size: 16px; line-height: 1.6;">
                Hello,
              </p>
              <p style="margin: 0 0 24px 0; color: #1F1E20; font-size: 16px; line-height: 1.6;">
                <strong style="color: #E4002B;">${invited_by || "A team member"}</strong> has invited you to join the GPN Portal as a <strong style="color: #E4002B;">${formattedRole}</strong>.
              </p>
              
              <!-- Invitation Code Box -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin: 32px 0;">
                <tr>
                  <td style="background: linear-gradient(135deg, #FEF2F2 0%, #FECACA 100%); border: 2px dashed #F87171; border-radius: 12px; padding: 24px; text-align: center;">
                    <p style="margin: 0 0 8px 0; color: #565359; font-size: 13px; text-transform: uppercase; letter-spacing: 1px; font-weight: 600;">
                      Your Invitation Code
                    </p>
                    <p style="margin: 0; font-size: 32px; font-weight: 700; color: #E4002B; letter-spacing: 3px; font-family: 'Courier New', monospace;">
                      ${code}
                    </p>
                  </td>
                </tr>
              </table>
              
              <p style="margin: 0 0 24px 0; color: #1F1E20; font-size: 16px; line-height: 1.6;">
                Use this code when you sign up to complete your registration.
              </p>
              
              <!-- CTA Button -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td align="center" style="padding: 8px 0 32px 0;">
                    <a href="${signupUrl}" style="display: inline-block; background: linear-gradient(135deg, #E4002B 0%, #B8001F 100%); color: #ffffff; text-decoration: none; padding: 16px 40px; border-radius: 8px; font-size: 16px; font-weight: 600; box-shadow: 0 4px 14px rgba(228, 0, 43, 0.35); transition: all 0.2s ease;">
                      Create Your Account →
                    </a>
                  </td>
                </tr>
              </table>
              
              <p style="margin: 0; color: #959199; font-size: 14px; line-height: 1.6;">
                If you didn't expect this invitation, you can safely ignore this email.
              </p>
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td style="background-color: #F6F5F7; padding: 24px 40px; border-top: 1px solid #E5E3E8;">
              <p style="margin: 0; color: #565359; font-size: 13px; text-align: center; line-height: 1.5;">
                © ${new Date().getFullYear()} GPN Portal. All rights reserved.<br/>
                <span style="color: #959199;">This is an automated message, please do not reply.</span>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
    `;

    console.log("Sending email to:", email);
    
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: FROM_EMAIL,
        to: [email],
        subject: "You've been invited to join the GPN Portal",
        html: bodyHtml,
      }),
    });
    const data = await response.json();
    
    console.log("Resend API response status:", response.status);
    console.log("Resend API response data:", JSON.stringify(data));

    if (!response.ok) {
      console.error("Resend API error:", data);
      throw new Error(data.message || data.error?.message || "Failed to send email");
    }

    console.log("Email sent successfully to:", email);
    return new Response(JSON.stringify({ message: "Invite sent!" }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: any) {
    console.error("Error sending invite email:", error);
    return new Response(JSON.stringify({ error: error.message || String(error) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
};

serve(handler);

