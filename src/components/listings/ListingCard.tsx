
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import StatusBadge from "@/components/ui/StatusBadge";
import { useState } from "react";
import { Edit, MoreHorizontal, Eye, Trash2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface ListingCardProps {
  id: string;
  title: string;
  location: string;
  price: string;
  bedrooms: number;
  bathrooms: number;
  area: string;
  imageUrl: string;
  status: "published" | "pending" | "failed";
  className?: string;
}

export const ListingCard = ({
  id,
  title,
  location,
  price,
  bedrooms,
  bathrooms,
  area,
  imageUrl,
  status,
  className,
}: ListingCardProps) => {
  const [isLoading, setIsLoading] = useState(false);

  return (
    <div 
      className={cn(
        "bg-white border border-rea-snowgun-100 rounded-xl overflow-hidden transition-all duration-300 hover-float",
        className
      )}
    >
      <div className="relative">
        <div className="absolute top-3 left-3 z-10">
          <StatusBadge status={status} />
        </div>

        <div className="absolute top-3 right-3 z-10">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-8 w-8 bg-white/80 backdrop-blur-sm hover:bg-white text-rea-snowgun-600 rounded-full"
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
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
        </div>
        
        <img
          src={imageUrl}
          alt={title}
          className="h-48 w-full object-cover transition-transform duration-500 hover:scale-105"
        />
      </div>

      <div className="p-4">
        <div className="mb-2">
          <h3 className="font-semibold text-rea-snowgun-800 mb-1 line-clamp-1">{title}</h3>
          <p className="text-sm text-rea-snowgun-500 line-clamp-1">{location}</p>
        </div>
        
        <div className="mb-4">
          <p className="text-lg font-bold text-rea-red">{price}</p>
        </div>
        
        <div className="flex items-center justify-between text-sm text-rea-snowgun-600 mb-4">
          <div className="flex items-center gap-1">
            <Badge variant="outline" className="bg-rea-snowgun-50 hover:bg-rea-snowgun-100">
              {bedrooms} bed
            </Badge>
          </div>
          <div className="flex items-center gap-1">
            <Badge variant="outline" className="bg-rea-snowgun-50 hover:bg-rea-snowgun-100">
              {bathrooms} bath
            </Badge>
          </div>
          <div className="flex items-center gap-1">
            <Badge variant="outline" className="bg-rea-snowgun-50 hover:bg-rea-snowgun-100">
              {area}
            </Badge>
          </div>
        </div>
        
        <Button 
          variant="outline" 
          className="w-full hover:bg-rea-red hover:text-white hover:border-rea-red"
          disabled={isLoading}
        >
          View Details
        </Button>
      </div>
    </div>
  );
};

export default ListingCard;
