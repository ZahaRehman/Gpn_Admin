
import * as React from "react";
import { useState, useRef, useEffect } from "react";
import { Check, ChevronsUpDown, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";

interface CountryAutocompleteProps {
  countries: string[];
  value: string[];
  onChange: (value: string[]) => void;
  className?: string;
  placeholder?: string;
}

export function CountryAutocomplete({
  countries,
  value,
  onChange,
  className,
  placeholder = "Select countries...",
}: CountryAutocompleteProps) {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const popoverRef = useRef<HTMLDivElement>(null);

  // Filter countries based on search query
  const filteredCountries = searchQuery
    ? countries.filter((country) =>
        country.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : countries;

  // Handle country selection
  const handleSelect = (country: string) => {
    const isSelected = value.includes(country);
    
    if (isSelected) {
      onChange(value.filter((c) => c !== country));
    } else {
      onChange([...value, country]);
    }
  };

  // Reset search query when popover closes
  useEffect(() => {
    if (!open) {
      setSearchQuery("");
    }
  }, [open]);

  // Remove a selected country
  const removeCountry = (e: React.MouseEvent, country: string) => {
    e.stopPropagation();
    onChange(value.filter((c) => c !== country));
  };

  return (
    <div className="w-full" ref={popoverRef}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className={cn(
              "w-full min-h-10 h-auto justify-between text-left font-normal bg-white border-rea-snowgun-200 py-2",
              className
            )}
          >
            <div className="flex flex-wrap gap-1">
              {value.length > 0 ? (
                value.map((country) => (
                  <Badge 
                    key={country} 
                    variant="secondary"
                    className="mr-1 mb-1 flex items-center gap-1 bg-rea-snowgun-100"
                  >
                    {country}
                    <X 
                      className="h-3 w-3 text-rea-snowgun-500 hover:text-rea-snowgun-700 cursor-pointer" 
                      onClick={(e) => removeCountry(e, country)}
                    />
                  </Badge>
                ))
              ) : (
                <span className="text-rea-snowgun-500">{placeholder}</span>
              )}
            </div>
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
          <Command>
            <CommandInput 
              placeholder="Search countries..." 
              value={searchQuery}
              onValueChange={setSearchQuery}
              className="h-9"
            />
            <CommandEmpty>No country found.</CommandEmpty>
            <CommandGroup className="max-h-60 overflow-y-auto">
              {filteredCountries.map((country) => (
                <CommandItem
                  key={country}
                  value={country}
                  onSelect={() => handleSelect(country)}
                  className="flex items-center"
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      value.includes(country) ? "opacity-100" : "opacity-0"
                    )}
                  />
                  {country}
                </CommandItem>
              ))}
            </CommandGroup>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}
