
// Pricing structure for REA GPN Publishing Portal

export interface PricingTier {
  name: string;
  listingRange: string;
  monthlyFee: number | string;
  setupFee: number | string;
  description?: string;
}

export const pricingTiers: PricingTier[] = [
  {
    name: "Starter",
    listingRange: "Up to 50",
    monthlyFee: 165,
    setupFee: 320,
    description: "For small agencies starting with international listings"
  },
  {
    name: "Growth",
    listingRange: "51 to 200",
    monthlyFee: 260,
    setupFee: 380,
    description: "For growing agencies with expanding portfolios"
  },
  {
    name: "Professional",
    listingRange: "201 to 1,000",
    monthlyFee: 510,
    setupFee: 480,
    description: "For established agencies with substantial inventory"
  },
  {
    name: "Enterprise",
    listingRange: "1,001 to 5,000",
    monthlyFee: 950,
    setupFee: 950,
    description: "For large agencies with extensive property networks"
  },
  {
    name: "Elite",
    listingRange: "5,001 to 15,000",
    monthlyFee: 1900,
    setupFee: 1900,
    description: "For premier agencies with vast international portfolios"
  },
  {
    name: "Custom",
    listingRange: "Above 15,000",
    monthlyFee: "Negotiated",
    setupFee: "Negotiated",
    description: "For enterprise clients with custom needs"
  }
];

// Helper function to get pricing tier based on listing count
export const getPricingTier = (listingCount: number): PricingTier => {
  if (listingCount <= 50) {
    return pricingTiers[0];
  } else if (listingCount <= 200) {
    return pricingTiers[1];
  } else if (listingCount <= 1000) {
    return pricingTiers[2];
  } else if (listingCount <= 5000) {
    return pricingTiers[3];
  } else if (listingCount <= 15000) {
    return pricingTiers[4];
  } else {
    return pricingTiers[5];
  }
};

// Boost pricing
export const boostPricing = {
  price: 25,
  duration: 90, // days
  autoRenew: false
};
