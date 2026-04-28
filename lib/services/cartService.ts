import { CartItem } from '@/lib/hooks/useCart';

export interface CartValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

export interface CartData {
  productId: string;
  name: string;
  type: 'VPS' | 'DEDICATED' | 'ADDON';
  configuration: any;
  quantity: number;
}

export class CartService {
  /**
   * Validates cart item data before adding to cart
   */
  static validateCartItem(data: CartData): CartValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Required field validation
    if (!data.productId) {
      errors.push('Produkt-ID ist erforderlich');
    }

    if (!data.name || data.name.trim().length === 0) {
      errors.push('Produktname ist erforderlich');
    }

    if (!data.type || !['VPS', 'DEDICATED', 'ADDON'].includes(data.type)) {
      errors.push('Gültiger Produkttyp ist erforderlich');
    }

    if (!data.configuration || typeof data.configuration !== 'object') {
      errors.push('Konfigurationsobjekt ist erforderlich');
    }

    if (!data.quantity || data.quantity < 1 || data.quantity > 100) {
      errors.push('Menge muss zwischen 1 und 100 liegen');
    }

    // Type-specific validation
    if (data.type === 'VPS' || data.type === 'DEDICATED') {
      const config = data.configuration;
      
      if (!config.cpuFamily) {
        errors.push('CPU-Familie ist erforderlich');
      }

      if (!config.ram || config.ram < 1) {
        errors.push('Gültige RAM-Menge ist erforderlich');
      }

      if (!config.cpu || config.cpu < 1) {
        errors.push('Gültige CPU-Anzahl ist erforderlich');
      }

      if (!config.storage || config.storage < 1) {
        errors.push('Gültige Speichermenge ist erforderlich');
      }

      if (!config.datacenter) {
        errors.push('Rechenzentrum-Auswahl ist erforderlich');
      }

      if (!config.ipv4Count || config.ipv4Count < 1) {
        errors.push('Gültige IPv4-Anzahl ist erforderlich');
      }

      // Warnings for potentially problematic configurations
      if (config.ram > 1000) {
        warnings.push('Sehr hohe RAM-Konfiguration erkannt');
      }

      if (config.cpu > 100) {
        warnings.push('Sehr hohe CPU-Anzahl erkannt');
      }

      if (config.storage > 10000) {
        warnings.push('Sehr hohe Speichermenge erkannt');
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  /**
   * Transforms cart data for API submission
   */
  static transformForAPI(data: CartData) {
    return {
      productId: data.productId,
      name: data.name.trim(),
      type: data.type,
      configuration: this.sanitizeConfiguration(data.configuration),
      quantity: Math.max(1, Math.min(100, Math.floor(data.quantity)))
    };
  }

  /**
   * Sanitizes configuration object to prevent injection attacks
   */
  private static sanitizeConfiguration(config: any): any {
    if (!config || typeof config !== 'object') {
      return {};
    }

    const sanitized: any = {};

    // Only allow specific configuration keys
    const allowedKeys = [
      'cpuFamily', 'ram', 'cpu', 'storage', 'template', 'virtualization',
      'ipv4Count', 'datacenter', 'internetSpeed', 'os'
    ];

    for (const key of allowedKeys) {
      if (config[key] !== undefined) {
        if (typeof config[key] === 'string') {
          sanitized[key] = config[key].trim();
        } else if (typeof config[key] === 'number') {
          sanitized[key] = Math.max(0, config[key]);
        } else {
          sanitized[key] = config[key];
        }
      }
    }

    return sanitized;
  }

  /**
   * Generates a unique cart item ID
   */
  static generateItemId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Calculates cart totals
   */
  static calculateTotals(items: CartItem[]) {
    const subtotal = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const setupFees = items.reduce((sum, item) => sum + (item.setupFee * item.quantity), 0);
    const total = subtotal;
    const totalWithSetup = subtotal + setupFees;
    const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

    return { subtotal, setupFees, total, totalWithSetup, itemCount };
  }

  /**
   * Validates cart item configuration for specific product types
   */
  static validateConfiguration(config: any, type: 'VPS' | 'DEDICATED'): CartValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (type === 'VPS') {
      if (!config.cpuFamily) {
        errors.push('CPU-Familie ist für VPS erforderlich');
      }
      if (!config.template) {
        errors.push('Template-Auswahl ist für VPS erforderlich');
      }
      if (!config.virtualization) {
        errors.push('Virtualisierungstyp ist für VPS erforderlich');
      }
    }

    if (type === 'DEDICATED') {
      if (!config.os) {
        warnings.push('Betriebssystem-Auswahl für Dedicated Server empfohlen');
      }
      if (!config.internetSpeed) {
        warnings.push('Internetgeschwindigkeit-Auswahl für Dedicated Server empfohlen');
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }
}
