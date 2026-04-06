
import { ListingCard } from "./ListingCard";

// Sample data for listings
const sampleListings = [
  {
    id: "1",
    title: "Modern Apartment with Ocean View",
    location: "Marina Bay, Singapore",
    price: "$1,250,000",
    bedrooms: 3,
    bathrooms: 2,
    area: "1,450 sqft",
    imageUrl: "https://images.unsplash.com/photo-1493809842364-78817add7ffb?q=80&w=1000&auto=format&fit=crop",
    status: "published" as const,
  },
  {
    id: "2",
    title: "Luxury Villa with Private Pool",
    location: "Bali, Indonesia",
    price: "$895,000",
    bedrooms: 4,
    bathrooms: 3,
    area: "2,200 sqft",
    imageUrl: "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?q=80&w=1000&auto=format&fit=crop",
    status: "published" as const,
  },
  {
    id: "3",
    title: "Beachfront Condo with Panoramic Views",
    location: "Phuket, Thailand",
    price: "$750,000",
    bedrooms: 2,
    bathrooms: 2,
    area: "1,100 sqft",
    imageUrl: "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?q=80&w=1000&auto=format&fit=crop",
    status: "pending" as const,
  },
  {
    id: "4",
    title: "City Center Penthouse",
    location: "Kuala Lumpur, Malaysia",
    price: "$1,850,000",
    bedrooms: 4,
    bathrooms: 3,
    area: "2,800 sqft",
    imageUrl: "https://images.unsplash.com/photo-1580587771525-78b9dba3b914?q=80&w=1000&auto=format&fit=crop",
    status: "published" as const,
  },
  {
    id: "5",
    title: "Resort-style Home with Garden",
    location: "Bangkok, Thailand",
    price: "$920,000",
    bedrooms: 3,
    bathrooms: 2,
    area: "1,950 sqft",
    imageUrl: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=1000&auto=format&fit=crop",
    status: "failed" as const,
  },
  {
    id: "6",
    title: "Contemporary High-Rise Apartment",
    location: "Hong Kong, China",
    price: "$1,450,000",
    bedrooms: 2,
    bathrooms: 2,
    area: "1,200 sqft",
    imageUrl: "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?q=80&w=1000&auto=format&fit=crop",
    status: "published" as const,
  },
];

interface ListingGridProps {
  count?: number;
}

export const ListingGrid = ({ count }: ListingGridProps) => {
  const listings = count ? sampleListings.slice(0, count) : sampleListings;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {listings.map((listing) => (
        <ListingCard key={listing.id} {...listing} />
      ))}
    </div>
  );
};

export default ListingGrid;
