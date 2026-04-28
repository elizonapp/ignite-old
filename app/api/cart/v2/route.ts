import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { pricingService } from '@/lib/services/pricing';
import { prisma } from '@/lib/prisma';

interface CartItem {
  id: string;
  productId: string;
  name: string;
  type: 'VPS' | 'DEDICATED' | 'ADDON';
  price: number;
  setupFee: number;
  totalCost: number;
  configuration: any;
  quantity: number;
  pricingBreakdown?: any;
  createdAt: string;
}

interface Cart {
  items: CartItem[];
  subtotal: number;
  setupFees: number;
  total: number;
  totalWithSetup: number;
  itemCount: number;
  discount?: {
    id: string;
    code: string;
    type: 'PERCENTAGE' | 'FIXED_AMOUNT';
    value: number;
    description?: string;
    discountAmount: number;
  };
}

// Helper function to calculate cart totals
function calculateCartTotals(items: CartItem[]) {
  const subtotal = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const setupFees = items.reduce((sum, item) => sum + (item.setupFee * item.quantity), 0);
  const total = subtotal;
  const totalWithSetup = subtotal + setupFees;
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return { subtotal, setupFees, total, totalWithSetup, itemCount };
}

// GET /api/cart/v2 - Get current cart
export async function GET(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const cartData = cookieStore.get('cart')?.value;

    let cart: Cart = {
      items: [],
      subtotal: 0,
      setupFees: 0,
      total: 0,
      totalWithSetup: 0,
      itemCount: 0
    };

    if (cartData) {
      try {
        const parsedCart = JSON.parse(cartData);
        const totals = calculateCartTotals(parsedCart.items || []);
        cart = {
          ...parsedCart,
          ...totals
        };
      } catch (error) {
        console.error('Failed to parse cart data:', error);
      }
    }

    return NextResponse.json({
      success: true,
      cart
    });

  } catch (error) {
    console.error('Error fetching cart:', error);
    return NextResponse.json(
      { success: false, error: 'Warenkorb konnte nicht abgerufen werden' },
      { status: 500 }
    );
  }
}

// POST /api/cart/v2 - Add item to cart
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { productId, name, type, configuration, quantity = 1 } = body;

    if (!productId || !name || !type || !configuration) {
      return NextResponse.json(
        { success: false, error: 'Erforderliche Felder fehlen' },
        { status: 400 }
      );
    }

    // SECURITY FIX: Server-side pricing validation and calculation
    let pricing;
    try {
      // Validate product exists and is active
      const product = await prisma.product.findUnique({
        where: { id: productId }
      });

      if (!product) {
        return NextResponse.json(
          { success: false, error: 'Produkt nicht gefunden' },
          { status: 404 }
        );
      }

      if (product.status !== 'ACTIVE') {
        return NextResponse.json(
          { success: false, error: product.status === 'SOLD_OUT' ? 'Dieses Produkt ist bereits ausverkauft' : 'Produkt ist nicht verfügbar' },
          { status: 400 }
        );
      }

      // Validate configuration limits based on product
      const productConfig = JSON.parse(product.configuration || '{}');
      
      if (type === 'VPS') {
        // Validate VPS configuration against product limits
        if (configuration.ram && (configuration.ram < productConfig.minRam || configuration.ram > productConfig.maxRam)) {
          return NextResponse.json(
            { success: false, error: `RAM muss zwischen ${productConfig.minRam}GB und ${productConfig.maxRam}GB liegen` },
            { status: 400 }
          );
        }
        if (configuration.cpu && (configuration.cpu < productConfig.minCpu || configuration.cpu > productConfig.maxCpu)) {
          return NextResponse.json(
            { success: false, error: `CPU-Kerne müssen zwischen ${productConfig.minCpu} und ${productConfig.maxCpu} liegen` },
            { status: 400 }
          );
        }
        if (configuration.storage && (configuration.storage < productConfig.minStorage || configuration.storage > productConfig.maxStorage)) {
          return NextResponse.json(
            { success: false, error: `Speicher muss zwischen ${productConfig.minStorage}GB und ${productConfig.maxStorage}GB liegen` },
            { status: 400 }
          );
        }
        
        pricing = await pricingService.calculateVPSPricing(configuration);
      } else if (type === 'DEDICATED') {
        // Validate dedicated server configuration
        if (configuration.ipv4Count && (configuration.ipv4Count < 1 || configuration.ipv4Count > 10)) {
          return NextResponse.json(
            { success: false, error: 'IPv4-Anzahl muss zwischen 1 und 10 liegen' },
            { status: 400 }
          );
        }
        if (configuration.internetSpeed && (configuration.internetSpeed < 100 || configuration.internetSpeed > 10000)) {
          return NextResponse.json(
            { success: false, error: 'Internetgeschwindigkeit muss zwischen 100Mbps und 10Gbps liegen' },
            { status: 400 }
          );
        }
        
        const dedicatedRequest = {
          productId: productId,
          ipv4Count: configuration.ipv4Count || 1,
          internetSpeed: configuration.internetSpeed || 100
        };
        pricing = await pricingService.calculateDedicatedPricing(dedicatedRequest);
      } else {
        return NextResponse.json(
          { success: false, error: 'Nicht unterstützter Produkttyp' },
          { status: 400 }
        );
      }

      // SECURITY FIX: Enhanced pricing validation
      if (typeof pricing.monthlyPrice !== 'number' || pricing.monthlyPrice < 0 || pricing.monthlyPrice > 10000) {
        return NextResponse.json(
          { success: false, error: 'Ungültige Preisberechnung' },
          { status: 400 }
        );
      }
      if (pricing.setupFee && (typeof pricing.setupFee !== 'number' || pricing.setupFee < 0 || pricing.setupFee > 1000)) {
        return NextResponse.json(
          { success: false, error: 'Ungültige Einrichtungsgebühr-Berechnung' },
          { status: 400 }
        );
      }
      
      // SECURITY FIX: Validate pricing breakdown structure
      if (pricing.breakdown && typeof pricing.breakdown !== 'object') {
        return NextResponse.json(
          { success: false, error: 'Ungültige Preisaufschlüsselung' },
          { status: 400 }
        );
      }
    } catch (error) {
      console.error('Pricing calculation failed:', error);
      return NextResponse.json(
        { success: false, error: 'Preisberechnung fehlgeschlagen' },
        { status: 400 }
      );
    }

    const newItem: CartItem = {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      productId,
      name,
      type,
      price: pricing.monthlyPrice,
      setupFee: pricing.setupFee || 0,
      totalCost: pricing.monthlyPrice + (pricing.setupFee || 0),
      configuration,
      quantity,
      pricingBreakdown: pricing.breakdown,
      createdAt: new Date().toISOString()
    };

    // Get current cart
    const cookieStore = await cookies();
    const cartData = cookieStore.get('cart')?.value;
    
    let cart: Cart = {
      items: [],
      subtotal: 0,
      setupFees: 0,
      total: 0,
      totalWithSetup: 0,
      itemCount: 0
    };

    if (cartData) {
      try {
        const parsedCart = JSON.parse(cartData);
        cart = {
          ...parsedCart,
          ...calculateCartTotals(parsedCart.items || [])
        };
      } catch (error) {
        console.error('Failed to parse existing cart:', error);
      }
    }

    // Check if item already exists with same configuration
    const existingItemIndex = cart.items.findIndex(
      item => 
        item.productId === productId &&
        JSON.stringify(item.configuration) === JSON.stringify(configuration)
    );

    if (existingItemIndex >= 0) {
      // DEDICATED servers cannot be added multiple times
      if (type === 'DEDICATED') {
        return NextResponse.json(
          { success: false, error: 'Dieser dedizierte Server befindet sich bereits in Ihrem Warenkorb. Die Anzahl dedizierter Server kann nicht erhöht werden.' },
          { status: 400 }
        );
      }
      // Update quantity for VPS
      cart.items[existingItemIndex].quantity += quantity;
    } else {
      // Add new item
      cart.items.push(newItem);
    }

    // Recalculate totals
    const totals = calculateCartTotals(cart.items);
    cart = { ...cart, ...totals };

    // Save cart to cookie
    const response = NextResponse.json({
      success: true,
      message: `${name} zum Warenkorb hinzugefügt`,
      item: newItem,
      cart
    });

    response.cookies.set('cart', JSON.stringify(cart), {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7 // 7 days
    });

    // Also set a non-httpOnly cookie for frontend access
    response.cookies.set('cart-data', JSON.stringify(cart), {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7 // 7 days
    });

    return response;

  } catch (error) {
    console.error('Error adding item to cart:', error);
    return NextResponse.json(
      { success: false, error: 'Artikel konnte nicht zum Warenkorb hinzugefügt werden' },
      { status: 500 }
    );
  }
}

// PUT /api/cart/v2 - Update cart item
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { itemId, quantity } = body;

    if (!itemId || quantity === undefined) {
      return NextResponse.json(
        { success: false, error: 'Erforderliche Felder fehlen' },
        { status: 400 }
      );
    }

    const cookieStore = await cookies();
    const cartData = cookieStore.get('cart')?.value;

    if (!cartData) {
      return NextResponse.json(
        { success: false, error: 'Warenkorb nicht gefunden' },
        { status: 404 }
      );
    }

    const cart: Cart = JSON.parse(cartData);

    if (quantity <= 0) {
      // Remove item
      cart.items = cart.items.filter(item => item.id !== itemId);
    } else {
      // Update quantity
      const itemIndex = cart.items.findIndex(item => item.id === itemId);
      if (itemIndex >= 0) {
        // DEDICATED servers cannot have quantity > 1
        if (cart.items[itemIndex].type === 'DEDICATED' && quantity > 1) {
          return NextResponse.json(
            { success: false, error: 'Die Anzahl dedizierter Server kann nicht erhöht werden. Dedizierte Server können nur einzeln bestellt werden.' },
            { status: 400 }
          );
        }
        cart.items[itemIndex].quantity = quantity;
      } else {
        return NextResponse.json(
          { success: false, error: 'Artikel nicht gefunden' },
          { status: 404 }
        );
      }
    }

    // Recalculate totals
    const totals = calculateCartTotals(cart.items);
    const updatedCart = { ...cart, ...totals };

    const response = NextResponse.json({
      success: true,
      cart: updatedCart
    });

    response.cookies.set('cart', JSON.stringify(updatedCart), {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7
    });

    return response;

  } catch (error) {
    console.error('Error updating cart item:', error);
    return NextResponse.json(
      { success: false, error: 'Warenkorb-Artikel konnte nicht aktualisiert werden' },
      { status: 500 }
    );
  }
}

// DELETE /api/cart/v2 - Remove item from cart or clear cart
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const itemId = searchParams.get('itemId');
    const clearAll = searchParams.get('clear') === 'true';

    const cookieStore = await cookies();
    const cartData = cookieStore.get('cart')?.value;

    if (!cartData) {
      return NextResponse.json(
        { success: false, error: 'Warenkorb nicht gefunden' },
        { status: 404 }
      );
    }

    const cart: Cart = JSON.parse(cartData);

    if (clearAll) {
      // Clear entire cart
      const emptyCart: Cart = {
        items: [],
        subtotal: 0,
        setupFees: 0,
        total: 0,
        totalWithSetup: 0,
        itemCount: 0
      };

      const response = NextResponse.json({
        success: true,
        message: 'Warenkorb geleert',
        cart: emptyCart
      });

      response.cookies.set('cart', JSON.stringify(emptyCart), {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 7
      });

      return response;
    } else if (itemId) {
      // Remove specific item
      cart.items = cart.items.filter(item => item.id !== itemId);
      const totals = calculateCartTotals(cart.items);
      const updatedCart = { ...cart, ...totals };

      const response = NextResponse.json({
        success: true,
        message: 'Artikel aus Warenkorb entfernt',
        cart: updatedCart
      });

      response.cookies.set('cart', JSON.stringify(updatedCart), {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 7
      });

      return response;
    } else {
      return NextResponse.json(
        { success: false, error: 'itemId oder clear-Parameter fehlt' },
        { status: 400 }
      );
    }

  } catch (error) {
    console.error('Error removing item from cart:', error);
    return NextResponse.json(
      { success: false, error: 'Artikel konnte nicht aus Warenkorb entfernt werden' },
      { status: 500 }
    );
  }
}

// PATCH /api/cart/v2 - Apply or remove discount
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, discountCode } = body;

    if (action === 'apply_discount') {
      if (!discountCode) {
        return NextResponse.json(
          { success: false, error: 'Rabattcode ist erforderlich' },
          { status: 400 }
        );
      }

      // For now, return a simple response - discount functionality can be implemented later
      return NextResponse.json({
        success: false,
        error: 'Rabatt-Funktionalität ist in der v2 Warenkorb-API noch nicht implementiert'
      });
    }

    if (action === 'remove_discount') {
      // For now, return a simple response - discount functionality can be implemented later
      return NextResponse.json({
        success: false,
        error: 'Rabatt-Funktionalität ist in der v2 Warenkorb-API noch nicht implementiert'
      });
    }

    return NextResponse.json(
      { success: false, error: 'Ungültige Aktion' },
      { status: 400 }
    );
  } catch (error) {
    console.error('Error processing discount:', error);
    return NextResponse.json(
      { success: false, error: 'Rabatt konnte nicht verarbeitet werden' },
      { status: 500 }
    );
  }
}
