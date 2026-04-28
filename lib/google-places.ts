/**
 * Google Places API utility for address validation and autocomplete
 */

export interface AddressComponent {
  long_name: string;
  short_name: string;
  types: string[];
}

export interface PlaceResult {
  place_id: string;
  formatted_address: string;
  address_components: AddressComponent[];
  geometry: {
    location: {
      lat: number;
      lng: number;
    };
  };
}

export interface AddressSuggestion {
  place_id: string;
  formatted_address: string;
  street_number?: string;
  route?: string;
  city?: string;
  postal_code?: string;
  country?: string;
  country_code?: string;
}

class GooglePlacesService {
  private apiKey: string;
  private autocompleteService: any | null = null;
  private placesService: any | null = null;

  constructor() {
    this.apiKey = process.env.NEXT_PUBLIC_GOOGLE_PLACES_API_KEY || '';
    if (typeof window !== 'undefined' && (window as any).google?.maps?.places) {
      this.initializeServices();
    }
  }

  private initializeServices() {
    if ((window as any).google?.maps?.places) {
      this.autocompleteService = new ((window as any).google.maps.places as any).AutocompleteService();
      this.placesService = new ((window as any).google.maps.places as any).PlacesService(
        document.createElement('div')
      );
    }
  }

  /**
   * Get address suggestions based on user input
   */
  async getAddressSuggestions(input: string): Promise<AddressSuggestion[]> {
    if (!this.autocompleteService || !input.trim()) {
      return [];
    }

    return new Promise((resolve, reject) => {
      this.autocompleteService!.getPlacePredictions(
        {
          input,
          types: ['address'],
          componentRestrictions: {
            country: ['de', 'at', 'ch'] // Restrict to German-speaking countries
          }
        },
        (predictions: any, status: any) => {
          if (status === ((window as any).google?.maps?.places as any)?.PlacesServiceStatus?.OK && predictions) {
            const suggestions = predictions.map((prediction: any) => ({
              place_id: prediction.place_id,
              formatted_address: prediction.description,
              // Extract basic info from description
              street_number: this.extractStreetNumber(prediction.description),
              route: this.extractRoute(prediction.description),
              city: this.extractCity(prediction.description),
              postal_code: this.extractPostalCode(prediction.description),
              country: this.extractCountry(prediction.description),
              country_code: this.extractCountryCode(prediction.description)
            }));
            resolve(suggestions);
          } else {
            resolve([]);
          }
        }
      );
    });
  }

  /**
   * Get detailed address information from a place ID
   */
  async getAddressDetails(placeId: string): Promise<AddressSuggestion | null> {
    if (!this.placesService) {
      return null;
    }

    return new Promise((resolve, reject) => {
      this.placesService!.getDetails(
        {
          placeId,
          fields: ['address_components', 'formatted_address', 'geometry']
        },
        (place: any, status: any) => {
          if (status === ((window as any).google?.maps?.places as any)?.PlacesServiceStatus?.OK && place) {
            const addressComponents = place.address_components || [];
            
            const suggestion: AddressSuggestion = {
              place_id: placeId,
              formatted_address: place.formatted_address || '',
              street_number: this.getComponentByType(addressComponents, 'street_number'),
              route: this.getComponentByType(addressComponents, 'route'),
              city: this.getComponentByType(addressComponents, 'locality') || 
                    this.getComponentByType(addressComponents, 'administrative_area_level_2'),
              postal_code: this.getComponentByType(addressComponents, 'postal_code'),
              country: this.getComponentByType(addressComponents, 'country'),
              country_code: this.getComponentByType(addressComponents, 'country', true)
            };

            resolve(suggestion);
          } else {
            resolve(null);
          }
        }
      );
    });
  }

  /**
   * Validate if an address is complete and valid
   */
  async validateAddress(address: string, city: string, postalCode: string, country: string): Promise<{
    isValid: boolean;
    suggestions?: AddressSuggestion[];
    error?: string;
  }> {
    try {
      // Create a search query
      const query = `${address}, ${postalCode} ${city}, ${country}`;
      
      // Get suggestions for the complete address
      const suggestions = await this.getAddressSuggestions(query);
      
      if (suggestions.length === 0) {
        return {
          isValid: false,
          error: 'Adresse nicht gefunden. Bitte überprüfen Sie Ihre Eingabe.'
        };
      }

      // Check if any suggestion closely matches the input
      const exactMatch = suggestions.find(suggestion => 
        suggestion.formatted_address.toLowerCase().includes(address.toLowerCase()) &&
        suggestion.city?.toLowerCase() === city.toLowerCase() &&
        suggestion.postal_code === postalCode
      );

      return {
        isValid: !!exactMatch,
        suggestions: exactMatch ? [exactMatch] : suggestions.slice(0, 3)
      };
    } catch (error) {
      console.error('Address validation error:', error);
      return {
        isValid: false,
        error: 'Fehler bei der Adressvalidierung. Bitte versuchen Sie es erneut.'
      };
    }
  }

  private getComponentByType(components: AddressComponent[], type: string, shortName = false): string {
    const component = components.find(comp => comp.types.includes(type));
    return component ? (shortName ? component.short_name : component.long_name) : '';
  }

  private extractStreetNumber(description: string): string {
    const match = description.match(/^(\d+)/);
    return match ? match[1] : '';
  }

  private extractRoute(description: string): string {
    // Extract street name (everything after street number until comma)
    const match = description.match(/^\d+\s+(.+?),/);
    return match ? match[1].trim() : '';
  }

  private extractCity(description: string): string {
    // Extract city (usually the last part before country)
    const parts = description.split(',');
    if (parts.length >= 2) {
      return parts[parts.length - 2].trim();
    }
    return '';
  }

  private extractPostalCode(description: string): string {
    const match = description.match(/(\d{5})/);
    return match ? match[1] : '';
  }

  private extractCountry(description: string): string {
    const parts = description.split(',');
    return parts[parts.length - 1].trim();
  }

  private extractCountryCode(description: string): string {
    const countryMap: { [key: string]: string } = {
      'Deutschland': 'DE',
      'Germany': 'DE',
      'Österreich': 'AT',
      'Austria': 'AT',
      'Schweiz': 'CH',
      'Switzerland': 'CH'
    };
    
    const country = this.extractCountry(description);
    return countryMap[country] || '';
  }
}

// Export singleton instance
export const googlePlacesService = new GooglePlacesService();
