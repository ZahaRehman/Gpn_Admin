import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import Stripe from "https://esm.sh/stripe@14.21.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, stripe-signature",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const stripeSecretKey = Deno.env.get("STRIPE_SECRET_KEY");
  const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseServiceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!stripeSecretKey || !webhookSecret || !supabaseUrl || !supabaseServiceRoleKey) {
    console.error("Missing required environment variables");
    return new Response(
      JSON.stringify({ error: "Server configuration error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  const stripe = new Stripe(stripeSecretKey, {
    apiVersion: "2023-10-16",
  });

  const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

  try {
    const body = await req.text();
    const signature = req.headers.get("stripe-signature");

    if (!signature) {
      console.error("No stripe-signature header");
      return new Response(
        JSON.stringify({ error: "No signature" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    let event: Stripe.Event;

    try {
      event = await stripe.webhooks.constructEventAsync(body, signature, webhookSecret);
    } catch (err) {
      console.error("Webhook signature verification failed:", err.message);
      return new Response(
        JSON.stringify({ error: `Webhook Error: ${err.message}` }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Received Stripe event: ${event.type}`);

    switch (event.type) {
      case "payment_intent.succeeded": {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        console.log(`PaymentIntent succeeded: ${paymentIntent.id}`);

        // Check if this is a setup fee payment by looking at metadata or the setup_payment_intent_id
        const { data: subscription, error: fetchError } = await supabase
          .from("subscriptions")
          .select("*")
          .eq("setup_payment_intent_id", paymentIntent.id)
          .single();

        if (fetchError) {
          console.log("No subscription found with this payment intent, might not be a setup fee:", fetchError.message);
          break;
        }

        if (subscription) {
          console.log(`Updating subscription for agency_id: ${subscription.agency_id}`);
          
          const { error: updateError } = await supabase
            .from("subscriptions")
            .update({
              setup_paid: true,
              setup_paid_at: new Date().toISOString(),
            })
            .eq("id", subscription.id);

          if (updateError) {
            console.error("Error updating subscription:", updateError);
          } else {
            console.log(`Successfully marked setup fee as paid for subscription: ${subscription.id}`);
          }
        }
        break;
      }

      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const paymentIntentId = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id;
        const customerId = typeof session.customer === "string" ? session.customer : session.customer?.id;
        
        console.log(`Checkout session completed: ${session.id}`);
        console.log(`Payment Intent ID: ${paymentIntentId}`);
        console.log(`Customer ID: ${customerId}`);
        console.log(`Session mode: ${session.mode}`);

        let subscriptionUpdated = false;

        // First try to match by payment_intent_id if stored
        if (paymentIntentId) {
          const { data: subscription, error: fetchError } = await supabase
            .from("subscriptions")
            .select("*")
            .eq("setup_payment_intent_id", paymentIntentId)
            .maybeSingle();

          if (!fetchError && subscription) {
            console.log(`Found subscription by payment_intent_id for agency_id: ${subscription.agency_id}`);
            
            const { error: updateError } = await supabase
              .from("subscriptions")
              .update({
                setup_paid: true,
                setup_paid_at: new Date().toISOString(),
              })
              .eq("id", subscription.id);

            if (updateError) {
              console.error("Error updating subscription:", updateError);
            } else {
              console.log(`Successfully marked setup fee as paid for subscription: ${subscription.id}`);
              subscriptionUpdated = true;
            }
          } else {
            console.log(`No subscription found by payment_intent_id: ${paymentIntentId}`);
          }
        }

        // If not found by payment_intent, try by customer ID for payment mode sessions
        if (!subscriptionUpdated && customerId && session.mode === "payment") {
          console.log(`Trying to find subscription by customer ID: ${customerId}`);
          
          const { data: subscription, error: fetchError } = await supabase
            .from("subscriptions")
            .select("*")
            .eq("stripe_customer_id", customerId)
            .eq("setup_paid", false)
            .maybeSingle();

          if (fetchError) {
            console.error(`Error fetching subscription by customer ID: ${fetchError.message}`);
          } else if (subscription) {
            console.log(`Found subscription by customer_id for agency_id: ${subscription.agency_id}`);
            
            const { error: updateError } = await supabase
              .from("subscriptions")
              .update({
                setup_paid: true,
                setup_paid_at: new Date().toISOString(),
              })
              .eq("id", subscription.id);

            if (updateError) {
              console.error("Error updating subscription:", updateError);
            } else {
              console.log(`Successfully marked setup fee as paid for subscription: ${subscription.id}`);
              subscriptionUpdated = true;
            }
          } else {
            console.log(`No unpaid subscription found for customer ID: ${customerId}`);
          }
        }

        // If no subscription was found/updated, create a new one
        if (!subscriptionUpdated && customerId) {
          console.log(`No existing subscription found. Creating new subscription record for customer: ${customerId}`);
          
          // Try to find the agency by looking up the customer's email in Stripe
          try {
            const customer = await stripe.customers.retrieve(customerId);
            
            if (customer.deleted) {
              console.log(`Customer ${customerId} has been deleted`);
            } else {
              const customerEmail = customer.email;
              console.log(`Customer email: ${customerEmail}`);
              
              if (customerEmail) {
                // Find the agency user by email
                const { data: agencyUser, error: agencyError } = await supabase
                  .from("agency_users")
                  .select("id")
                  .eq("email", customerEmail)
                  .maybeSingle();
                
                if (agencyError) {
                  console.error(`Error finding agency user: ${agencyError.message}`);
                } else if (agencyUser) {
                  console.log(`Found agency user: ${agencyUser.id}`);
                  
                  // Create the subscription record
                  const { error: insertError } = await supabase
                    .from("subscriptions")
                    .insert({
                      agency_id: agencyUser.id,
                      stripe_customer_id: customerId,
                      setup_paid: true,
                      setup_paid_at: new Date().toISOString(),
                      setup_payment_intent_id: paymentIntentId || null,
                      status: "active",
                    });
                  
                  if (insertError) {
                    console.error(`Error creating subscription: ${insertError.message}`);
                  } else {
                    console.log(`Successfully created subscription for agency: ${agencyUser.id}`);
                    subscriptionUpdated = true;
                  }
                } else {
                  console.log(`No agency user found for email: ${customerEmail}`);
                }
              }
            }
          } catch (stripeError) {
            console.error(`Error retrieving customer from Stripe: ${stripeError.message}`);
          }
        }

        if (!subscriptionUpdated) {
          console.log(`No subscription was created or updated for checkout session: ${session.id}`);
        }
        break;
      }

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return new Response(
      JSON.stringify({ received: true }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error processing webhook:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
