
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fetchAllActiveListings, fetchAllListingDetails } from "@/utils/paginatedFetch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Building, Eye, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ActiveListing {
  id: string;
  agency_id: string;
  created_at: string;
  agency_name: string;
  listing_details: {
    title: string;
    price: string;
    address: string;
    image: string;
    listing_url: string;
    type: string;
  } | null;
}

const ActiveListingsTable = () => {
  const { data: activeListings = [], isLoading } = useQuery({
    queryKey: ['active-listings'],
    queryFn: async () => {
      console.log("Starting to fetch active listings...");
      
      // Step 1: Get all agencies from agency_users table
      const { data: agencies, error: agenciesError } = await supabase
        .from('agency_users')
        .select('id, name');

      if (agenciesError) {
        console.error("Error fetching agencies:", agenciesError);
        return [];
      }

      console.log("Agencies found:", agencies);

      if (!agencies || agencies.length === 0) {
        console.log("No agencies found");
        return [];
      }

      // Step 2: For all agencies, find listings where agency_id matches and is_active=true
      const agencyIds = agencies.map(agency => agency.id);
      
      try {
        const activeListingsData = await fetchAllActiveListings(agencyIds);
        console.log("Active listings found:", activeListingsData);

        if (!activeListingsData || activeListingsData.length === 0) {
          console.log("No active listings found");
          return [];
        }

        // Step 3: Get listing details where listing_id matches the active listings
        const listingIds = activeListingsData.map((listing: any) => listing.id);
        
        const listingDetailsData = await fetchAllListingDetails(listingIds);

        console.log("Listing details found:", listingDetailsData);

        // Step 4: Combine all the data
        const combinedData = listingDetailsData.map((detail: any) => {
          const listing = activeListingsData.find((l: any) => l.id === detail.listing_id);
          const agency = agencies.find((a: any) => a.id === listing?.agency_id);
          
          return {
            id: detail.listing_id || detail.id,
            agency_id: listing?.agency_id || 'unknown',
            created_at: detail.created_at || listing?.created_at,
            agency_name: agency?.name || 'Unknown Agency',
            listing_details: {
              title: detail.title,
              price: detail.price,
              address: detail.address,
              image: detail.image,
              listing_url: detail.listing_url,
              type: detail.type
            }
          };
        });

        // Sort by created_at in descending order
        const sortedData = combinedData.sort((a, b) => {
          const dateA = new Date(a.created_at || 0);
          const dateB = new Date(b.created_at || 0);
          return dateB.getTime() - dateA.getTime();
        });

        console.log("Final combined and sorted data:", sortedData);
        return sortedData;
      } catch (error) {
        console.error("Error fetching listings with pagination:", error);
        return [];
      }
    },
  });

  console.log("Processed active listings:", activeListings);

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building className="h-5 w-5" />
            Active Listings
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-16 bg-rea-snowgun-100 rounded animate-pulse"></div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Building className="h-5 w-5" />
          Active Listings ({activeListings.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        {activeListings.length === 0 ? (
          <div className="text-center py-8">
            <Building className="mx-auto h-12 w-12 text-rea-snowgun-400" />
            <h3 className="mt-2 text-lg font-medium text-rea-snowgun-900">No active listings</h3>
            <p className="mt-1 text-rea-snowgun-500">
              There are currently no active listings in the database.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Property</TableHead>
                  <TableHead>Agency</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Listed Date</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {activeListings.map((listing) => (
                  <TableRow key={listing.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        {listing.listing_details?.image && (
                          <img 
                            src={listing.listing_details.image} 
                            alt={listing.listing_details.title || 'Property'}
                            className="h-12 w-12 rounded-md object-cover"
                          />
                        )}
                        <div>
                          <div className="font-medium line-clamp-1">
                            {listing.listing_details?.title || 'No title available'}
                          </div>
                          <div className="text-sm text-rea-snowgun-500 line-clamp-1">
                            {listing.listing_details?.address || 'No address available'}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">{listing.agency_name}</div>
                    </TableCell>
                    <TableCell>
                      <div className="font-medium text-rea-red">
                        {listing.listing_details?.price || 'Price not available'}
                      </div>
                    </TableCell>
                    <TableCell>
                      {listing.listing_details?.type && (
                        <Badge variant="outline" className="bg-rea-snowgun-50">
                          {listing.listing_details.type}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="text-sm text-rea-snowgun-600">
                        {listing.created_at ? new Date(listing.created_at).toLocaleDateString() : 'No date'}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                          <Eye className="h-4 w-4" />
                        </Button>
                        {listing.listing_details?.listing_url && (
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="h-8 w-8 p-0"
                            onClick={() => window.open(listing.listing_details?.listing_url, '_blank')}
                          >
                            <ExternalLink className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ActiveListingsTable;
