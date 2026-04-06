
export type UserVerificationStatus = "pending" | "verified";
export type ListingStatus = "pending" | "published" | "failed";
export interface DocumentUrlObject {
  url: string;
  path: string;
  expiresAt: string;
  publicUrl: string;
}
export interface User {
  id: string;
  name: string;
  email: string;
  status: UserVerificationStatus;
  registered_date: string;
  country: string;
  documents_submitted: boolean;
  document_urls: Record<string, DocumentUrlObject> | null;
  website: string | null;
  contact_name: string;
  phone_number: string | null;
  contact_email: string;
  full_address: string;
  subscriptions?: {
    stripe_customer_id: string | null;
    setup_payment_intent_id: string | null;
    setup_paid_at: string | null;
    setup_paid: boolean | null;
  };
}