import React, { useMemo, useState, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import RichTextEditor from "./RichTextEditor";
import { 
  MapPin, 
  Home, 
  DollarSign, 
  User, 
  Building2, 
  Phone, 
  Mail, 
  Tag,
  Ruler,
  Car,
  FileText,
  Globe,
  Calendar,
  ImageIcon,
  Pencil,
  Check,
  X,
  Upload,
  Images,
  GripVertical
} from "lucide-react";

interface ParsedListing {
  listingId: string;
  active: boolean;
  languageCode: string;
  modifiedTimestamp: string;
  entryTimestamp: string;
  listingUrl: string;
  listingChannel: string;
  listingCategory: string;
  propertyType: string;
  title: string;
  description: string;
  address: {
    streetNumber: string;
    streetName: string;
    city: string;
    state: string;
    country: string;
  };
  price: {
    amount: string;
    currency: string;
    hidePrice: boolean;
  };
  images: Array<{
    path: string;
    type: string;
  }>;
  agents: Array<{
    agencyId: string;
    agentId: string;
    email: string;
    firstName: string;
    phone: string;
  }>;
  agency: {
    id: string;
    name: string;
    phone: string;
    email: string;
  };
  commercialData: {
    landArea: string;
    landAreaUnits: string;
    exclusive: string;
    carSpaces: string;
    zoning: string;
    tenancyType: string;
  };
}

interface FieldEdit {
  xmlTag: string;
  fieldPath: string;
  newValue: string;
}

const getTextContent = (element: Element | null): string => {
  if (!element) return "";
  return element.textContent?.trim() || "";
};

const parseXML = (xmlString: string): ParsedListing | null => {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xmlString, "text/xml");
    const listing = doc.querySelector("listing");

    if (!listing) return null;

    // Address
    const addressEl = listing.querySelector("property-address");
    const address = {
      streetNumber: getTextContent(addressEl?.querySelector("street-number") || null),
      streetName: getTextContent(addressEl?.querySelector("street-name") || null),
      city: getTextContent(addressEl?.querySelector("city") || null),
      state: getTextContent(addressEl?.querySelector("state") || null),
      country: getTextContent(addressEl?.querySelector("country") || null),
    };

    // Price
    const saleData = listing.querySelector("sale-data");
    const priceEl = saleData?.querySelector("price > price");
    const price = {
      amount: getTextContent(priceEl || null),
      currency: priceEl?.getAttribute("currency-code") || "USD",
      hidePrice: getTextContent(saleData?.querySelector("hide-price") || null) === "true",
    };

    // Images
    const images: ParsedListing["images"] = [];
    listing.querySelectorAll("property-images > image").forEach((img) => {
      images.push({
        path: getTextContent(img.querySelector("image-path")),
        type: getTextContent(img.querySelector("type")),
      });
    });

    // Agents
    const agents: ParsedListing["agents"] = [];
    listing.querySelectorAll("agents > agent").forEach((agent) => {
      agents.push({
        agencyId: getTextContent(agent.querySelector("agency-id")),
        agentId: getTextContent(agent.querySelector("agent-id")),
        email: getTextContent(agent.querySelector("email")),
        firstName: getTextContent(agent.querySelector("first-name")),
        phone: getTextContent(agent.querySelector("primary-phone")),
      });
    });

    // Agency
    const agencyEl = listing.querySelector("agencies > agency");
    const agency = {
      id: getTextContent(agencyEl?.querySelector("agency-id") || null),
      name: getTextContent(agencyEl?.querySelector("name") || null),
      phone: getTextContent(agencyEl?.querySelector("phone") || null),
      email: getTextContent(agencyEl?.querySelector("email") || null),
    };

    // Commercial Data
    const commercialEl = listing.querySelector("commercial-data");
    const landAreaEl = commercialEl?.querySelector("land_area");
    const commercialData = {
      landArea: getTextContent(landAreaEl || null),
      landAreaUnits: landAreaEl?.getAttribute("units") || "",
      exclusive: getTextContent(commercialEl?.querySelector("exclusive") || null),
      carSpaces: getTextContent(commercialEl?.querySelector("car-spaces") || null),
      zoning: getTextContent(commercialEl?.querySelector("zoning") || null),
      tenancyType: getTextContent(commercialEl?.querySelector("tenancy-type") || null),
    };

    return {
      listingId: listing.getAttribute("listing-id") || getTextContent(listing.querySelector("listing-id")),
      active: listing.getAttribute("active") === "true",
      languageCode: listing.getAttribute("language-code") || "",
      modifiedTimestamp: listing.getAttribute("modified-timestamp") || "",
      entryTimestamp: listing.getAttribute("entry-timestamp") || "",
      listingUrl: getTextContent(listing.querySelector("listing-url")),
      listingChannel: getTextContent(listing.querySelector("listing-channel")),
      listingCategory: getTextContent(listing.querySelector("listing-category")),
      propertyType: getTextContent(listing.querySelector("property-type")),
      title: getTextContent(listing.querySelector("title")),
      description: getTextContent(listing.querySelector("description")),
      address,
      price,
      images,
      agents,
      agency,
      commercialData,
    };
  } catch (error) {
    console.error("Failed to parse XML:", error);
    return null;
  }
};

const formatPrice = (amount: string, currency: string): string => {
  const num = parseFloat(amount);
  if (isNaN(num) || num === 0) return "Price on Request";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency,
    maximumFractionDigits: 0,
  }).format(num);
};

const formatPriceWithFallback = (amount: string, currency: string): string => {
  const num = parseFloat(amount);
  const formatted = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency,
    maximumFractionDigits: 0,
  }).format(num);
  
  if (isNaN(num) || num === 0) {
    return `Price on Request (${amount || '0'})`;
  }
  return formatted;
};

const formatAddress = (address: ParsedListing["address"]): string => {
  const parts = [
    address.streetNumber,
    address.streetName,
    address.city,
    address.state,
    address.country,
  ].filter(Boolean);
  return parts.join(", ");
};

const cleanDescription = (desc: string): string => {
  return desc
    .replace(/&amp;lt;br\s*\/&amp;gt;/gi, "\n")
    .replace(/&lt;br\s*\/?&gt;/gi, "\n")
    .replace(/&amp;/g, "&")
    .replace(/<br\s*\/?>/gi, "\n")
    .trim();
};

interface XMLPropertyViewerProps {
  xmlContent: string;
  editable?: boolean;
  onFieldUpdate?: (updates: FieldEdit[]) => void;
}

// Editable Field Component
interface EditableFieldProps {
  value: string;
  label: string;
  xmlTag: string;
  fieldPath: string;
  onSave: (edit: FieldEdit) => void;
  type?: "text" | "textarea" | "number";
  className?: string;
  displayFormatter?: (value: string) => string;
}

const EditableField: React.FC<EditableFieldProps> = ({
  value,
  label,
  xmlTag,
  fieldPath,
  onSave,
  type = "text",
  className = "",
  displayFormatter
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(value);

  const handleSave = () => {
    if (editValue !== value) {
      onSave({ xmlTag, fieldPath, newValue: editValue });
    }
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditValue(value);
    setIsEditing(false);
  };

  if (isEditing) {
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        {type === "textarea" ? (
          <Textarea
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            className="min-h-[100px] text-sm"
            autoFocus
          />
        ) : (
          <Input
            type={type}
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            className="h-8 text-sm"
            autoFocus
          />
        )}
        <div className="flex gap-1">
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={handleSave}>
            <Check className="h-4 w-4 text-emerald-600" />
          </Button>
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={handleCancel}>
            <X className="h-4 w-4 text-destructive" />
          </Button>
        </div>
      </div>
    );
  }

  const displayValue = displayFormatter ? displayFormatter(value) : value;

  return (
    <div 
      className={`group flex items-center gap-2 cursor-pointer hover:bg-muted/50 rounded px-2 py-1 -mx-2 ${className}`}
      onClick={() => setIsEditing(true)}
    >
      <span className="flex-1">{displayValue || <span className="text-muted-foreground italic">Click to add</span>}</span>
      <Pencil className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
    </div>
  );
};

// Editable Rich Text Field Component
interface EditableRichTextFieldProps {
  value: string;
  xmlTag: string;
  fieldPath: string;
  onSave: (edit: FieldEdit) => void;
}

const EditableRichTextField: React.FC<EditableRichTextFieldProps> = ({
  value,
  xmlTag,
  fieldPath,
  onSave
}) => {
  const [isEditing, setIsEditing] = useState(false);

  const handleSave = (html: string) => {
    if (html !== value) {
      onSave({ xmlTag, fieldPath, newValue: html });
    }
    setIsEditing(false);
  };

  const cleanHtml = (desc: string): string => {
    return desc
      .replace(/&amp;lt;br\s*\/&amp;gt;/gi, "<br>")
      .replace(/&lt;br\s*\/?&gt;/gi, "<br>")
      .replace(/&amp;/g, "&")
      .trim();
  };

  if (isEditing) {
    return (
      <RichTextEditor
        content={value}
        onSave={handleSave}
        onCancel={() => setIsEditing(false)}
      />
    );
  }

  return (
    <div 
      className="group cursor-pointer hover:bg-muted/50 rounded px-3 py-2 -mx-3 relative"
      onClick={() => setIsEditing(true)}
    >
      <div 
        className="text-sm leading-relaxed prose prose-sm max-w-none"
        dangerouslySetInnerHTML={{ __html: cleanHtml(value) || '<span class="text-muted-foreground italic">Click to add description</span>' }}
      />
      <Pencil className="absolute top-2 right-2 h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
    </div>
  );
};

// Editable Image Component
interface EditableImageProps {
  src: string;
  alt: string;
  imageIndex: number;
  onSave: (edit: FieldEdit) => void;
  isMain?: boolean;
  className?: string;
}

const EditableImage: React.FC<EditableImageProps> = ({
  src,
  alt,
  imageIndex,
  onSave,
  isMain = false,
  className = ""
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [newUrl, setNewUrl] = useState(src);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSave = () => {
    if (newUrl !== src) {
      onSave({
        xmlTag: `property-images.image[${imageIndex}].image-path`,
        fieldPath: `images[${imageIndex}].path`,
        newValue: newUrl
      });
    }
    setIsEditing(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // For now, create a local URL - in production, you'd upload to storage
      const localUrl = URL.createObjectURL(file);
      setNewUrl(localUrl);
    }
  };

  return (
    <div className={`relative group ${className}`}>
      <img
        src={isEditing ? newUrl : src}
        alt={alt}
        className="w-full h-full object-cover"
        onError={(e) => {
          (e.target as HTMLImageElement).src = "/placeholder.svg";
        }}
      />
      
      {/* Overlay with edit controls */}
      <div 
        className={`absolute inset-0 bg-black/40 flex items-center justify-center transition-opacity ${
          isEditing ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
        }`}
      >
        {isEditing ? (
          <div className="flex flex-col items-center gap-2 p-4 w-full">
            <Input
              value={newUrl}
              onChange={(e) => setNewUrl(e.target.value)}
              placeholder="Enter image URL"
              className="bg-white text-sm"
            />
            <div className="flex gap-2">
              <Button size="sm" variant="secondary" onClick={() => fileInputRef.current?.click()}>
                <Upload className="h-3 w-3 mr-1" />
                Upload
              </Button>
              <Button size="sm" onClick={handleSave}>
                <Check className="h-3 w-3 mr-1" />
                Save
              </Button>
              <Button size="sm" variant="destructive" onClick={() => { setNewUrl(src); setIsEditing(false); }}>
                <X className="h-3 w-3" />
              </Button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />
          </div>
        ) : (
          <Button 
            size="sm" 
            variant="secondary" 
            onClick={() => setIsEditing(true)}
          >
            <Pencil className="h-3 w-3 mr-1" />
            Edit
          </Button>
        )}
      </div>

      {isMain && !isEditing && (
        <Badge className="absolute top-2 left-2 bg-primary/80">
          Main Photo
        </Badge>
      )}
    </div>
  );
};

const XMLPropertyViewer: React.FC<XMLPropertyViewerProps> = ({ 
  xmlContent, 
  editable = true,
  onFieldUpdate 
}) => {
  const parsed = useMemo(() => parseXML(xmlContent), [xmlContent]);
  const [pendingEdits, setPendingEdits] = useState<FieldEdit[]>([]);

  const handleFieldSave = (edit: FieldEdit) => {
    setPendingEdits(prev => {
      // Replace if same field, otherwise add
      const existing = prev.findIndex(e => e.fieldPath === edit.fieldPath);
      if (existing >= 0) {
        const updated = [...prev];
        updated[existing] = edit;
        return updated;
      }
      return [...prev, edit];
    });
    
    // Immediately notify parent of the update
    if (onFieldUpdate) {
      onFieldUpdate([edit]);
    }
  };

  if (!parsed) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-muted-foreground">Unable to parse XML content</p>
        </CardContent>
      </Card>
    );
  }

  const mainImage = parsed.images.find((img) => img.type === "main photo") || parsed.images[0];
  const mainImageIndex = parsed.images.indexOf(mainImage);
  const otherImages = parsed.images.filter((img) => img !== mainImage);

  return (
    <div className="space-y-6">
      {/* Header with Status */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Badge variant={parsed.active ? "default" : "secondary"}>
            {parsed.active ? "Active" : "Inactive"}
          </Badge>
          <Badge variant="outline">{parsed.listingChannel}</Badge>
          <Badge variant="outline">{parsed.listingCategory}</Badge>
        </div>
        <span className="text-xs text-muted-foreground">
          ID: {parsed.listingId}
        </span>
      </div>

      {/* Image Gallery */}
      {parsed.images.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm flex items-center gap-2">
                <ImageIcon className="h-4 w-4" />
                Property Images ({parsed.images.length})
                {editable && <span className="text-xs text-muted-foreground font-normal ml-2">Hover to edit</span>}
              </CardTitle>
              {editable && parsed.images.length > 5 && (
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm">
                      <Images className="h-4 w-4 mr-2" />
                      Manage All Images
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-4xl max-h-[85vh]">
                    <DialogHeader>
                      <DialogTitle className="flex items-center gap-2">
                        <Images className="h-5 w-5" />
                        Manage Property Images ({parsed.images.length})
                      </DialogTitle>
                    </DialogHeader>
                    <ScrollArea className="h-[65vh] pr-4">
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 p-1">
                        {parsed.images.map((img, idx) => (
                          <div key={idx} className="relative group">
                            <div className="relative aspect-square rounded-lg overflow-hidden bg-muted border">
                              <EditableImage
                                src={img.path}
                                alt={`Property image ${idx + 1}`}
                                imageIndex={idx}
                                onSave={handleFieldSave}
                                isMain={img.type === "main photo"}
                                className="w-full h-full"
                              />
                            </div>
                            <div className="mt-1.5 flex items-center justify-between">
                              <span className="text-xs text-muted-foreground">
                                Image {idx + 1}
                              </span>
                              <Badge variant="outline" className="text-xs">
                                {img.type || "photo"}
                              </Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  </DialogContent>
                </Dialog>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Main Image */}
              {mainImage && (
                <div className="md:col-span-2">
                  <div className="relative aspect-video rounded-lg overflow-hidden bg-muted">
                    {editable ? (
                      <EditableImage
                        src={mainImage.path}
                        alt="Main property image"
                        imageIndex={mainImageIndex}
                        onSave={handleFieldSave}
                        isMain={true}
                        className="w-full h-full"
                      />
                    ) : (
                      <>
                        <img
                          src={mainImage.path}
                          alt="Main property image"
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = "/placeholder.svg";
                          }}
                        />
                        <Badge className="absolute top-2 left-2 bg-primary/80">
                          Main Photo
                        </Badge>
                      </>
                    )}
                  </div>
                </div>
              )}
              {/* Thumbnail Grid */}
              {otherImages.length > 0 && (
                <div className="grid grid-cols-2 gap-2">
                  {otherImages.slice(0, 4).map((img, idx) => {
                    const realIndex = parsed.images.indexOf(img);
                    return (
                      <div
                        key={idx}
                        className="relative aspect-square rounded-lg overflow-hidden bg-muted"
                      >
                        {editable ? (
                          <EditableImage
                            src={img.path}
                            alt={`Property image ${idx + 2}`}
                            imageIndex={realIndex}
                            onSave={handleFieldSave}
                            className="w-full h-full"
                          />
                        ) : (
                          <img
                            src={img.path}
                            alt={`Property image ${idx + 2}`}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = "/placeholder.svg";
                            }}
                          />
                        )}
                        {idx === 3 && otherImages.length > 4 && (
                          <Dialog>
                            <DialogTrigger asChild>
                              <div className="absolute inset-0 bg-black/60 flex items-center justify-center cursor-pointer hover:bg-black/70 transition-colors">
                                <span className="text-white text-lg font-semibold">
                                  +{otherImages.length - 4} more
                                </span>
                              </div>
                            </DialogTrigger>
                            <DialogContent className="max-w-4xl max-h-[85vh]">
                              <DialogHeader>
                                <DialogTitle className="flex items-center gap-2">
                                  <Images className="h-5 w-5" />
                                  Manage Property Images ({parsed.images.length})
                                </DialogTitle>
                              </DialogHeader>
                              <ScrollArea className="h-[65vh] pr-4">
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 p-1">
                                  {parsed.images.map((img, imgIdx) => (
                                    <div key={imgIdx} className="relative group">
                                      <div className="relative aspect-square rounded-lg overflow-hidden bg-muted border">
                                        <EditableImage
                                          src={img.path}
                                          alt={`Property image ${imgIdx + 1}`}
                                          imageIndex={imgIdx}
                                          onSave={handleFieldSave}
                                          isMain={img.type === "main photo"}
                                          className="w-full h-full"
                                        />
                                      </div>
                                      <div className="mt-1.5 flex items-center justify-between">
                                        <span className="text-xs text-muted-foreground">
                                          Image {imgIdx + 1}
                                        </span>
                                        <Badge variant="outline" className="text-xs">
                                          {img.type || "photo"}
                                        </Badge>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </ScrollArea>
                            </DialogContent>
                          </Dialog>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Property Info */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <Home className="h-4 w-4" />
            Property Information
            {editable && <span className="text-xs text-muted-foreground font-normal ml-2">Click fields to edit</span>}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Title & Address */}
          <div>
            {editable ? (
              <>
                <EditableField
                  value={parsed.title}
                  label="Title"
                  xmlTag="title"
                  fieldPath="title"
                  onSave={handleFieldSave}
                  className="text-lg font-semibold"
                />
                <div className="flex items-center gap-2 text-muted-foreground mt-1">
                  <MapPin className="h-4 w-4 flex-shrink-0" />
                  <div className="flex flex-wrap gap-1 text-sm">
                    <EditableField
                      value={parsed.address.streetNumber}
                      label="Street Number"
                      xmlTag="property-address.street-number"
                      fieldPath="address.streetNumber"
                      onSave={handleFieldSave}
                    />
                    <EditableField
                      value={parsed.address.streetName}
                      label="Street Name"
                      xmlTag="property-address.street-name"
                      fieldPath="address.streetName"
                      onSave={handleFieldSave}
                    />
                    <EditableField
                      value={parsed.address.city}
                      label="City"
                      xmlTag="property-address.city"
                      fieldPath="address.city"
                      onSave={handleFieldSave}
                    />
                    <EditableField
                      value={parsed.address.state}
                      label="State"
                      xmlTag="property-address.state"
                      fieldPath="address.state"
                      onSave={handleFieldSave}
                    />
                    <EditableField
                      value={parsed.address.country}
                      label="Country"
                      xmlTag="property-address.country"
                      fieldPath="address.country"
                      onSave={handleFieldSave}
                    />
                  </div>
                </div>
              </>
            ) : (
              <>
                <h3 className="text-lg font-semibold">{parsed.title || "Untitled Property"}</h3>
                <div className="flex items-center gap-2 text-muted-foreground mt-1">
                  <MapPin className="h-4 w-4" />
                  <span className="text-sm">{formatAddress(parsed.address) || "No address"}</span>
                </div>
              </>
            )}
          </div>

          <Separator />

          {/* Quick Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="flex items-center gap-2">
              <Tag className="h-4 w-4 text-muted-foreground flex-shrink-0" />
              <div className="flex-1">
                <p className="text-xs text-muted-foreground">Property Type</p>
                {editable ? (
                  <EditableField
                    value={parsed.propertyType}
                    label="Property Type"
                    xmlTag="property-type"
                    fieldPath="propertyType"
                    onSave={handleFieldSave}
                    className="text-sm font-medium"
                  />
                ) : (
                  <p className="text-sm font-medium">{parsed.propertyType || "N/A"}</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-muted-foreground flex-shrink-0" />
              <div className="flex-1">
                <p className="text-xs text-muted-foreground">Price</p>
                {editable ? (
                  <EditableField
                    value={parsed.price.amount}
                    label="Price"
                    xmlTag="sale-data.price.price"
                    fieldPath="price.amount"
                    onSave={handleFieldSave}
                    type="number"
                    className="text-sm font-medium"
                    displayFormatter={(v) => 
                      parsed.price.hidePrice ? "Hidden" : formatPriceWithFallback(v, parsed.price.currency)
                    }
                  />
                ) : (
                  <p className="text-sm font-medium">
                    {parsed.price.hidePrice
                      ? "Hidden"
                      : formatPrice(parsed.price.amount, parsed.price.currency)}
                  </p>
                )}
              </div>
            </div>
            {parsed.commercialData.landArea && (
              <div className="flex items-center gap-2">
                <Ruler className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                <div className="flex-1">
                  <p className="text-xs text-muted-foreground">Land Area</p>
                  {editable ? (
                    <EditableField
                      value={parsed.commercialData.landArea}
                      label="Land Area"
                      xmlTag="commercial-data.land_area"
                      fieldPath="commercialData.landArea"
                      onSave={handleFieldSave}
                      type="number"
                      className="text-sm font-medium"
                      displayFormatter={(v) => 
                        `${parseFloat(v).toLocaleString()} ${parsed.commercialData.landAreaUnits}`
                      }
                    />
                  ) : (
                    <p className="text-sm font-medium">
                      {parseFloat(parsed.commercialData.landArea).toLocaleString()}{" "}
                      {parsed.commercialData.landAreaUnits}
                    </p>
                  )}
                </div>
              </div>
            )}
            {parsed.commercialData.zoning && (
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                <div className="flex-1">
                  <p className="text-xs text-muted-foreground">Zoning</p>
                  {editable ? (
                    <EditableField
                      value={parsed.commercialData.zoning}
                      label="Zoning"
                      xmlTag="commercial-data.zoning"
                      fieldPath="commercialData.zoning"
                      onSave={handleFieldSave}
                      className="text-sm font-medium"
                    />
                  ) : (
                    <p className="text-sm font-medium">{parsed.commercialData.zoning}</p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Description */}
          {(parsed.description || editable) && (
            <>
              <Separator />
              <div>
                <p className="text-xs text-muted-foreground mb-2">Description</p>
                {editable ? (
                  <EditableRichTextField
                    value={parsed.description}
                    xmlTag="description"
                    fieldPath="description"
                    onSave={handleFieldSave}
                  />
                ) : (
                  <div 
                    className="text-sm leading-relaxed prose prose-sm max-w-none"
                    dangerouslySetInnerHTML={{ __html: cleanDescription(parsed.description) }}
                  />
                )}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Commercial Details */}
      {(parsed.commercialData.carSpaces || parsed.commercialData.exclusive || parsed.commercialData.tenancyType) && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Building2 className="h-4 w-4" />
              Commercial Details
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {(parsed.commercialData.carSpaces && parsed.commercialData.carSpaces !== "0") || editable ? (
                <div className="flex items-center gap-2">
                  <Car className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                  <div className="flex-1">
                    <p className="text-xs text-muted-foreground">Car Spaces</p>
                    {editable ? (
                      <EditableField
                        value={parsed.commercialData.carSpaces}
                        label="Car Spaces"
                        xmlTag="commercial-data.car-spaces"
                        fieldPath="commercialData.carSpaces"
                        onSave={handleFieldSave}
                        type="number"
                        className="text-sm font-medium"
                      />
                    ) : (
                      <p className="text-sm font-medium">{parsed.commercialData.carSpaces}</p>
                    )}
                  </div>
                </div>
              ) : null}
              {parsed.commercialData.exclusive || editable ? (
                <div className="flex-1">
                  <p className="text-xs text-muted-foreground">Exclusive</p>
                  {editable ? (
                    <EditableField
                      value={parsed.commercialData.exclusive}
                      label="Exclusive"
                      xmlTag="commercial-data.exclusive"
                      fieldPath="commercialData.exclusive"
                      onSave={handleFieldSave}
                      className="text-sm font-medium"
                    />
                  ) : (
                    <p className="text-sm font-medium">{parsed.commercialData.exclusive}</p>
                  )}
                </div>
              ) : null}
              {(parsed.commercialData.tenancyType && parsed.commercialData.tenancyType !== "Unknown") || editable ? (
                <div className="flex-1">
                  <p className="text-xs text-muted-foreground">Tenancy Type</p>
                  {editable ? (
                    <EditableField
                      value={parsed.commercialData.tenancyType}
                      label="Tenancy Type"
                      xmlTag="commercial-data.tenancy-type"
                      fieldPath="commercialData.tenancyType"
                      onSave={handleFieldSave}
                      className="text-sm font-medium"
                    />
                  ) : (
                    <p className="text-sm font-medium">{parsed.commercialData.tenancyType}</p>
                  )}
                </div>
              ) : null}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Agent & Agency Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Agent Card */}
        {parsed.agents.length > 0 && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <User className="h-4 w-4" />
                Agent Contact
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {parsed.agents.map((agent, idx) => (
                <div key={idx} className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <User className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1 space-y-1">
                    {editable ? (
                      <>
                        <EditableField
                          value={agent.firstName}
                          label="Name"
                          xmlTag={`agents.agent[${idx}].first-name`}
                          fieldPath={`agents[${idx}].firstName`}
                          onSave={handleFieldSave}
                          className="font-medium text-sm"
                        />
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Mail className="h-3 w-3 flex-shrink-0" />
                          <EditableField
                            value={agent.email}
                            label="Email"
                            xmlTag={`agents.agent[${idx}].email`}
                            fieldPath={`agents[${idx}].email`}
                            onSave={handleFieldSave}
                          />
                        </div>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Phone className="h-3 w-3 flex-shrink-0" />
                          <EditableField
                            value={agent.phone}
                            label="Phone"
                            xmlTag={`agents.agent[${idx}].primary-phone`}
                            fieldPath={`agents[${idx}].phone`}
                            onSave={handleFieldSave}
                          />
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="font-medium text-sm">{agent.firstName}</p>
                        {agent.email && (
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Mail className="h-3 w-3" />
                            {agent.email}
                          </div>
                        )}
                        {agent.phone && (
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Phone className="h-3 w-3" />
                            {agent.phone}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Agency Card */}
        {(parsed.agency.name || editable) && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Building2 className="h-4 w-4" />
                Agency Information
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {editable ? (
                  <>
                    <EditableField
                      value={parsed.agency.name}
                      label="Agency Name"
                      xmlTag="agencies.agency.name"
                      fieldPath="agency.name"
                      onSave={handleFieldSave}
                      className="font-medium text-sm"
                    />
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Mail className="h-3 w-3 flex-shrink-0" />
                      <EditableField
                        value={parsed.agency.email}
                        label="Email"
                        xmlTag="agencies.agency.email"
                        fieldPath="agency.email"
                        onSave={handleFieldSave}
                      />
                    </div>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Phone className="h-3 w-3 flex-shrink-0" />
                      <EditableField
                        value={parsed.agency.phone}
                        label="Phone"
                        xmlTag="agencies.agency.phone"
                        fieldPath="agency.phone"
                        onSave={handleFieldSave}
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <p className="font-medium text-sm">{parsed.agency.name}</p>
                    {parsed.agency.email && (
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Mail className="h-3 w-3" />
                        {parsed.agency.email}
                      </div>
                    )}
                    {parsed.agency.phone && (
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Phone className="h-3 w-3" />
                        {parsed.agency.phone}
                      </div>
                    )}
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Metadata */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            Metadata
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <p className="text-xs text-muted-foreground">Language</p>
              <p className="font-medium">{parsed.languageCode || "N/A"}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Modified</p>
              <p className="font-medium">
                {parsed.modifiedTimestamp
                  ? new Date(parsed.modifiedTimestamp).toLocaleDateString()
                  : "N/A"}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Created</p>
              <p className="font-medium">
                {parsed.entryTimestamp
                  ? new Date(parsed.entryTimestamp).toLocaleDateString()
                  : "N/A"}
              </p>
            </div>
            {parsed.listingUrl && (
              <div>
                <p className="text-xs text-muted-foreground">Listing URL</p>
                {editable ? (
                  <EditableField
                    value={parsed.listingUrl}
                    label="Listing URL"
                    xmlTag="listing-url"
                    fieldPath="listingUrl"
                    onSave={handleFieldSave}
                    className="font-medium truncate"
                  />
                ) : (
                  <a
                    href={parsed.listingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-primary hover:underline truncate block"
                  >
                    View
                  </a>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default XMLPropertyViewer;
