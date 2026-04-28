/**
 * Country code mapping utilities for payment providers
 * Maps country names from the checkout form to ISO 3166-1 alpha-2 codes
 */

// Country name to ISO 3166-1 alpha-2 code mapping
export const countryCodeMap: Record<string, string> = {
  'Germany': 'DE',
  'Austria': 'AT',
  'Switzerland': 'CH',
  'Netherlands': 'NL',
  'Belgium': 'BE',
  'France': 'FR',
  'Other': 'DE' // Default to Germany for "Other"
}

/**
 * Convert country name to ISO 3166-1 alpha-2 code
 * @param countryName - The country name from the checkout form
 * @returns The ISO 3166-1 alpha-2 country code
 */
export function getCountryCode(countryName: string): string {
  return countryCodeMap[countryName] || 'DE' // Default to Germany if not found
}

/**
 * Get all supported country codes
 * @returns Array of ISO 3166-1 alpha-2 country codes
 */
export function getSupportedCountryCodes(): string[] {
  return Object.values(countryCodeMap)
}

/**
 * Get all supported country names
 * @returns Array of country names
 */
export function getSupportedCountryNames(): string[] {
  return Object.keys(countryCodeMap)
}
