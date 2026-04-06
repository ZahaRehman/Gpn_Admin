import { supabase } from "@/integrations/supabase/client";

/**
 * Fetches all records from a table using pagination to bypass Supabase's 1000 record limit
 * @param query - Supabase query builder instance
 * @param pageSize - Number of records per page (default: 1000)
 * @returns Promise with all records
 */
export async function fetchAllRecords<T = any>(
  query: any,
  pageSize: number = 1000
): Promise<T[]> {
  let allRecords: T[] = [];
  let from = 0;
  let hasMore = true;

  while (hasMore) {
    const { data, error } = await query
      .range(from, from + pageSize - 1);

    if (error) {
      throw error;
    }

    if (data && data.length > 0) {
      allRecords = allRecords.concat(data);
      
      // If we got less than pageSize records, we've reached the end
      hasMore = data.length === pageSize;
      from += pageSize;
    } else {
      hasMore = false;
    }
  }

  return allRecords;
}

/**
 * Fetches all listings with pagination support
 */
export async function fetchAllListings() {
  const query = supabase
    .from('listings')
    .select('id, agency_id, created_at, transformation_status, is_active, property_listing_id, feedback_message')
    .order('created_at', { ascending: false });

  return fetchAllRecords(query);
}

/**
 * Fetches all active listings with pagination support
 */
export async function fetchAllActiveListings(agencyIds: string[]) {
  const query = supabase
    .from('listings')
    .select('id, agency_id, created_at')
    .in('agency_id', agencyIds)
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  return fetchAllRecords(query);
}

/**
 * Fetches all listing details with pagination support
 */
export async function fetchAllListingDetails(listingIds: string[]) {
  const query = supabase
    .from('listing_details')
    .select('*')
    .in('listing_id', listingIds);

  return fetchAllRecords(query);
}