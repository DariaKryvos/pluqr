export interface Money { amount: string; currencyCode: string }
export interface PageInfo { hasNextPage: boolean; endCursor: string | null }
export interface ShopifyImage { url: string; altText: string | null; width: number | null; height: number | null }
export interface ShopifyVariant {
  id: string; title: string; availableForSale: boolean;
  selectedOptions: { name: string; value: string }[];
  price: Money;
  // Set in Shopify when a variant is on sale; the original price to show crossed out.
  compareAtPrice?: Money | null;
}
export interface DiscountAllocation { discountedAmount: Money }
export interface ShopifyProduct {
  packCount?: number;
  packCountMetafield?: {value:string}|null;
  // From Shopify tags: `populair` and `sale:<name>`.
  tags?: string[]; popular?: boolean; saleLabel?: string;
  id: string; handle: string; title: string; description: string; availableForSale: boolean;
  featuredImage: ShopifyImage | null;
  options: { name: string; values: string[] }[];
  priceRange: { minVariantPrice: Money; maxVariantPrice: Money };
  variants: { nodes: ShopifyVariant[]; pageInfo: PageInfo };
}
export interface CartLine {
  attributes?: {key:string;value:string}[];
  id: string; quantity: number; cost: { subtotalAmount?: Money; totalAmount: Money };
  discountAllocations?: DiscountAllocation[];
  merchandise: ShopifyVariant & { product: { id: string; title: string; handle: string; variants?: { nodes: Pick<ShopifyVariant, 'id' | 'title' | 'availableForSale' | 'price'>[] }; packCountMetafield?: {value:string}|null; featuredImage: ShopifyImage | null } };
}
export interface ShopifyCart {
  id: string; totalQuantity: number;
  cost: { subtotalAmount: Money; totalAmount: Money; subtotalAmountEstimated: boolean; totalAmountEstimated: boolean };
  discountAllocations?: DiscountAllocation[];
  lines: { nodes: CartLine[]; pageInfo: PageInfo };
}
export interface CartMutationResult {
  cart: ShopifyCart | null;
  userErrors: { code: string | null; field: string[] | null; message: string }[];
  warnings: { code: string; message: string; target: string | null }[];
}
