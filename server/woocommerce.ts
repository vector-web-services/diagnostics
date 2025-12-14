interface WooProduct {
  id: number;
  name: string;
  sku: string;
  description: string;
  short_description: string;
  price: string;
  regular_price: string;
  stock_status: string;
  categories: { id: number; name: string }[];
  images: { src: string }[];
}

interface WooCategory {
  id: number;
  name: string;
  slug: string;
  count: number;
}

export class WooCommerceClient {
  private baseUrl: string;
  private consumerKey: string;
  private consumerSecret: string;

  constructor() {
    const storeUrl = process.env.WOOCOMMERCE_STORE_URL;
    const consumerKey = process.env.WOOCOMMERCE_CONSUMER_KEY;
    const consumerSecret = process.env.WOOCOMMERCE_CONSUMER_SECRET;

    if (!storeUrl || !consumerKey || !consumerSecret) {
      throw new Error("WooCommerce credentials not configured");
    }

    this.baseUrl = storeUrl.replace(/\/$/, '') + '/wp-json/wc/v3';
    this.consumerKey = consumerKey;
    this.consumerSecret = consumerSecret;
  }

  private getAuthHeader(): string {
    const credentials = Buffer.from(`${this.consumerKey}:${this.consumerSecret}`).toString('base64');
    return `Basic ${credentials}`;
  }

  async getProductsByCategory(categoryIds: number[]): Promise<WooProduct[]> {
    const allProducts: WooProduct[] = [];
    
    for (const categoryId of categoryIds) {
      let page = 1;
      let hasMore = true;

      while (hasMore) {
        const url = `${this.baseUrl}/products?category=${categoryId}&per_page=100&page=${page}&status=publish`;
        
        const response = await fetch(url, {
          headers: {
            'Authorization': this.getAuthHeader(),
            'Content-Type': 'application/json',
          },
        });

        if (!response.ok) {
          const error = await response.text();
          console.error(`WooCommerce API error: ${response.status} - ${error}`);
          throw new Error(`Failed to fetch products from WooCommerce: ${response.status}`);
        }

        const products: WooProduct[] = await response.json();
        allProducts.push(...products);

        const totalPages = parseInt(response.headers.get('x-wp-totalpages') || '1');
        hasMore = page < totalPages;
        page++;
      }
    }

    const uniqueProducts = allProducts.filter((product, index, self) =>
      index === self.findIndex(p => p.id === product.id)
    );

    return uniqueProducts;
  }

  async getCategories(): Promise<WooCategory[]> {
    const url = `${this.baseUrl}/products/categories?per_page=100`;
    
    const response = await fetch(url, {
      headers: {
        'Authorization': this.getAuthHeader(),
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const error = await response.text();
      console.error(`WooCommerce API error: ${response.status} - ${error}`);
      throw new Error(`Failed to fetch categories from WooCommerce: ${response.status}`);
    }

    return response.json();
  }

  async getProduct(productId: number): Promise<WooProduct | null> {
    const url = `${this.baseUrl}/products/${productId}`;
    
    const response = await fetch(url, {
      headers: {
        'Authorization': this.getAuthHeader(),
        'Content-Type': 'application/json',
      },
    });

    if (response.status === 404) {
      return null;
    }

    if (!response.ok) {
      throw new Error(`Failed to fetch product: ${response.status}`);
    }

    return response.json();
  }
}

export function createWooCommerceClient(): WooCommerceClient | null {
  try {
    return new WooCommerceClient();
  } catch (error) {
    console.warn("WooCommerce client not available:", (error as Error).message);
    return null;
  }
}
