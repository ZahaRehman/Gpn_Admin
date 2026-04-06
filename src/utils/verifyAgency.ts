import { supabase } from "@/integrations/supabase/client";
import { User } from "@/types/status"; // Replace with actual path if needed

export interface VerificationError {
  message: string;
  step: string;
}

export interface VerificationResult {
  success: boolean;
  message: string;
  step?: string;
  errorDetails?: VerificationError;
}

export async function verifyAgencyUser(user: User): Promise<VerificationResult> {
  try {
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();

    if (sessionError) {
      return {
        success: false,
        message: sessionError.message || "Failed to get user session.",
        step: "auth",
      };
    }

    if (!sessionData.session) {
      return {
        success: false,
        message: "No active session. Please log in again.",
        step: "auth",
      };
    }

    const { data, error } = await supabase.functions.invoke("verify-agency", {
      body: {
        name: user.name,
        agency_id: user.id,
        email: user.email,
      },
      headers: {
        Authorization: `Bearer ${sessionData.session.access_token}`,
      },
    });

    if (error) {
      return {
        success: false,
        message: error.message || "Failed to invoke verification function.",
        step: "function",
      };
    }

    if (data?.error) {
      return {
        success: false,
        message: data.details || "Verification process failed.",
        step: data.step || "unknown",
        errorDetails: {
          message: data.details || "Verification failed",
          step: data.step || "unknown",
        },
      };
    }

    return {
      success: true,
      message: data?.message || "User verified successfully.",
    };
  } catch (err: any) {
    console.error("verifyAgencyUser unexpected error:", err);
    return {
      success: false,
      message: "Unexpected error occurred during verification.",
      step: "exception",
    };
  }
}
