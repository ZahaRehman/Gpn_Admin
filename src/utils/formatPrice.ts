/**
 * Formats a price string like "USD 250000000.0" to "250,000,000 USD"
 * @param priceString - The price string in format "CURRENCY_CODE NUMBER" (e.g., "USD 250000000.0")
 * @returns Formatted price string with thousand separators and currency ISO code
 */
export const formatPrice = (priceString: string | null | undefined): string => {
  if (!priceString) return '';
  
  // Match currency code and number - handles formats like "USD 250000000.0" or "VUV 44500000"
  const match = priceString.match(/^([A-Z]{3})\s+([\d.]+)$/);
  
  if (!match) {
    // If format doesn't match, return original string
    return priceString;
  }
  
  const currencyCode = match[1];
  const numericValue = parseFloat(match[2]);
  
  if (isNaN(numericValue)) {
    return priceString;
  }
  
  // Format number with thousand separators (no decimals for whole numbers, up to 2 for decimals)
  const formattedNumber = Number.isInteger(numericValue) 
    ? numericValue.toLocaleString('en-US')
    : numericValue.toLocaleString('en-US', { 
        minimumFractionDigits: 0, 
        maximumFractionDigits: 2 
      });
  
  // Return formatted price with currency code first
  return `${currencyCode} ${formattedNumber}`;
};
