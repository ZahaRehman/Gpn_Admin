
import { Button } from "@/components/ui/button";
import StatusBadge from "@/components/ui/StatusBadge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Edit, MoreHorizontal, Eye, Trash2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// Using the same sample data as ListingGrid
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

export const ListingList = () => {
  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Property</TableHead>
            <TableHead>Location</TableHead>
            <TableHead>Price</TableHead>
            <TableHead>Details</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sampleListings.map((listing) => (
            <TableRow key={listing.id}>
              <TableCell>
                <div className="flex items-center gap-3">
                  <img 
                    src={listing.imageUrl} 
                    alt={listing.title}
                    className="h-12 w-12 rounded-md object-cover"
                  />
                  <div className="font-medium">{listing.title}</div>
                </div>
              </TableCell>
              <TableCell>{listing.location}</TableCell>
              <TableCell className="font-medium text-rea-red">{listing.price}</TableCell>
              <TableCell>
                <div className="flex items-center gap-2 text-sm text-rea-snowgun-600">
                  <span>{listing.bedrooms} bed</span>
                  <span>•</span>
                  <span>{listing.bathrooms} bath</span>
                  <span>•</span>
                  <span>{listing.area}</span>
                </div>
              </TableCell>
              <TableCell>
                <StatusBadge status={listing.status} />
              </TableCell>
              <TableCell className="text-right">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem className="cursor-pointer">
                      <Eye className="mr-2 h-4 w-4" />
                      <span>View Details</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem className="cursor-pointer">
                      <Edit className="mr-2 h-4 w-4" />
                      <span>Edit Listing</span>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem className="cursor-pointer text-red-600">
                      <Trash2 className="mr-2 h-4 w-4" />
                      <span>Delete</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};

export default ListingList;
