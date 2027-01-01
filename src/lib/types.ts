export type ProductOption = {
  name: string; // e.g. "Colour"
  values: string[]; // e.g. ["Rose gold", "Silver"]
  /** Price in LKR for each choice, keyed by the choice. Only one option per product sets the price. */
  prices?: Record<string, number>;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  categoryId: string;
  price: number; // LKR
  compareAtPrice?: number | null; // original price, shown struck-through
  description: string;
  images: string[];
  /** Cloudinary video URLs, shown after the photos on the product page. */
  videos?: string[];
  options: ProductOption[];
  personalizable: boolean; // shows a "name / text to add" field
  personalizationLabel?: string;
  featured: boolean;
  isNew: boolean;
  inStock: boolean;
  visible: boolean;
  sortOrder: number;
  createdAt: string;
  sample?: boolean;
};

export type Category = {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  image?: string | null;
  sortOrder: number;
};

export type GalleryItem = {
  id: string;
  image: string;
  caption: string;
  sortOrder: number;
  createdAt: string;
};

export type Review = {
  id: string;
  name: string;
  text: string;
  rating: number;
  product?: string;
  /** Set when the review was left on a product's page; ties the review to that product. */
  productId?: string;
  /** Photos of the finished piece, sent by the customer or added by the admin. */
  images?: string[];
  /** Left by a customer on the Reviews page (rather than typed in by the admin). Hidden until approved. */
  fromCustomer?: boolean;
  visible: boolean;
  sortOrder: number;
  createdAt: string;
  sample?: boolean;
};

export type Faq = {
  id: string;
  question: string;
  answer: string;
  sortOrder: number;
};

export type RequestStatus = "new" | "in_progress" | "quoted" | "completed" | "archived";

export type CustomRequest = {
  id: string;
  name: string;
  phone: string;
  email?: string;
  categoryId?: string;
  description: string;
  budget?: string;
  neededBy?: string;
  images: string[];
  status: RequestStatus;
  adminNotes?: string;
  createdAt: string;
};

export type OrderStatus = "pending" | "in_progress" | "ready" | "delivered" | "cancelled";

export type OrderItem = {
  name: string;
  qty: number;
  /** What the customer pays for one, in LKR. */
  price: number;
  /** What one costs you to make, in LKR: stone + canvas board + glue. */
  cost: number;
  /** The materials for one piece. Missing on orders saved before the breakdown existed. */
  materials?: OrderMaterials;
};

export type OrderMaterials = { stone: number; canvas: number; glue: number };

export type OrderPayment = {
  id: string;
  amount: number; // LKR
  /** YYYY-MM-DD */
  date: string;
  method: string; // e.g. "Bank transfer"
};

/** An order the shop received, entered by the admin. Never shown on the public site. */
export type Order = {
  id: string;
  ref: string; // e.g. SG-4F2K1A
  customerName: string;
  phone: string;
  /** Day the order was placed, YYYY-MM-DD. */
  date: string;
  status: OrderStatus;
  items: OrderItem[];
  /** Delivery fee the customer pays. */
  deliveryCharge: number;
  /** What the courier costs you. */
  deliveryCost: number;
  /** Packaging and anything else you spend on this order. */
  otherCosts: number;
  discount: number;
  /** Money received so far: an advance, the balance, or one full payment. */
  payments: OrderPayment[];
  /** Reference photos the customer sent showing what they want made. */
  images?: string[];
  notes: string;
  createdAt: string;
};

export type PromoPlatform = "facebook" | "instagram" | "whatsapp" | "tiktok" | "other";

/** Money spent on promoting the shop (a boosted post, an ad…), entered by the admin. Never shown on the public site. */
export type Promotion = {
  id: string;
  platform: PromoPlatform;
  amount: number; // LKR
  /** Day the money was spent, YYYY-MM-DD. */
  date: string;
  /** What it was for, e.g. "Boosted the Valentine's reel". */
  note: string;
  createdAt: string;
};

export type PolicyKey = "shipping" | "returns" | "privacy" | "terms";

export type SiteSettings = {
  id: "site";
  whatsappNumber: string; // digits only, with country code, e.g. 94771234567
  instagramUrl: string;
  tiktokUrl: string;
  facebookUrl: string;
  email: string;
  location: string;
  promoEnabled: boolean;
  promoText: string;
  heroEyebrow: string;
  heroScript: string;
  heroTitle: string;
  heroSubtitle: string;
  heroImage?: string | null;
  aboutTitle: string;
  aboutText: string;
  aboutImage?: string | null;
  stats: { value: string; label: string }[];
  policies: Record<PolicyKey, string>;
};

/** One day's visitor count for the public site. `id` is the date in Sri Lanka time, e.g. "2026-11-17". */
export type DayVisits = {
  id: string;
  /** Pages opened that day. */
  views: number;
  /** Anonymous codes, one per person seen that day — its length is the day's visitor count. */
  seen: string[];
  /** Views per page address. */
  pages: Record<string, number>;
};

export type Collections = {
  products: Product;
  categories: Category;
  gallery: GalleryItem;
  reviews: Review;
  faqs: Faq;
  requests: CustomRequest;
  settings: SiteSettings;
  visits: DayVisits;
  orders: Order;
  promotions: Promotion;
};

export type CollectionName = keyof Collections;
