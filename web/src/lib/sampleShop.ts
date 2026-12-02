// Fictional stores and listings used when there is no backend. Indiana stores are priced in US cents and
// Ho Chi Minh City stores in whole dong. Every name, rating and review is made up.
import type { Category, ReviewList, ShopListing, ShopListingParams, ShopStore, ShopStoreParams, StoreSummary } from "./types";

type Currency = "USD" | "VND";
type StoreBase = Omit<ShopStore, "is_favorite" | "active_listings">;

const IN_START = "2026-12-02T17:30:00-05:00";
const IN_END = "2026-12-02T19:00:00-05:00";
const IN_END_LATE = "2026-12-02T19:30:00-05:00";
const VN_START = "2026-12-02T18:30:00+07:00";
const VN_END = "2026-12-02T20:30:00+07:00";
const VN_END_LATE = "2026-12-02T21:00:00+07:00";

function store(id: number, name: string, district: string, region: string, currency: Currency, rating_avg: number, rating_count: number): StoreSummary {
  return { id, name, district, region, currency, rating_avg, rating_count };
}

const stores: Record<number, StoreSummary> = {
  4: store(4, "Maple Street Bakery", "Greencastle", "greencastle", "USD", 4.6, 12),
  5: store(5, "Lantern Deli", "Indianapolis", "indianapolis", "USD", 4.3, 9),
  6: store(6, "Prairie Sweet Shop", "Bloomington", "bloomington", "USD", 4.8, 21),
  7: store(7, "Fieldstone Salad Co.", "West Lafayette", "west-lafayette", "USD", 4.1, 6),
  8: store(8, "Harbor Street Kitchen", "Fort Wayne", "fort-wayne", "USD", 4.5, 15),
  20: store(20, "Locust Lane Cafe", "Greencastle", "greencastle", "USD", 4.7, 31),
  21: store(21, "Courthouse Deli", "Greencastle", "greencastle", "USD", 4.4, 19),
  22: store(22, "Gridiron Pizza Kitchen", "Greencastle", "greencastle", "USD", 4.2, 26),
  23: store(23, "Walnut Hill Market", "Greencastle", "greencastle", "USD", 4.0, 8),
  24: store(24, "Circle City Bakery", "Indianapolis", "indianapolis", "USD", 4.8, 54),
  25: store(25, "Fountain Square Cafe", "Indianapolis", "indianapolis", "USD", 4.5, 37),
  26: store(26, "Monument Subs", "Indianapolis", "indianapolis", "USD", 4.3, 42),
  27: store(27, "Brookside Pizza Co.", "Indianapolis", "indianapolis", "USD", 4.1, 23),
  28: store(28, "Limestone Bakery", "Bloomington", "bloomington", "USD", 4.9, 63),
  29: store(29, "Kirkwood Cafe", "Bloomington", "bloomington", "USD", 4.4, 28),
  30: store(30, "Courthouse Bagel Cafe", "Bloomington", "bloomington", "USD", 4.6, 33),
  31: store(31, "Quarry Road Deli", "Bloomington", "bloomington", "USD", 4.2, 17),
  32: store(32, "Wabash Bend Pizza Kitchen", "West Lafayette", "west-lafayette", "USD", 4.3, 45),
  33: store(33, "Harvest Table Bakery", "West Lafayette", "west-lafayette", "USD", 4.7, 38),
  34: store(34, "Sagamore Cafe", "West Lafayette", "west-lafayette", "USD", 4.5, 22),
  35: store(35, "Greenbush Grocery Deli", "West Lafayette", "west-lafayette", "USD", 3.9, 12),
  36: store(36, "Summit City Wraps", "Fort Wayne", "fort-wayne", "USD", 4.4, 29),
  37: store(37, "Three Rivers Bakery", "Fort Wayne", "fort-wayne", "USD", 4.8, 47),
  38: store(38, "Lakeside Cafe", "Fort Wayne", "fort-wayne", "USD", 4.5, 20),
  39: store(39, "Foster Park Grocery Deli", "Fort Wayne", "fort-wayne", "USD", 4.1, 14),
  9: store(9, "Riverside Bakery", "District 1", "ho-chi-minh-city", "VND", 4.5, 18),
  10: store(10, "Jasmine Kitchen", "District 3", "ho-chi-minh-city", "VND", 4.4, 11),
  11: store(11, "Palm Leaf Dessert Bar", "Binh Thanh", "ho-chi-minh-city", "VND", 4.7, 14),
  12: store(12, "Corner Salad House", "Phu Nhuan", "ho-chi-minh-city", "VND", 4.2, 7),
  13: store(13, "Tamarind Grill", "Thu Duc", "ho-chi-minh-city", "VND", 4.6, 10),
};

// Pickup-until times for the added Indiana listings, from 5:30 PM to 9:00 PM Eastern.
const UNTIL = ["17:30", "18:00", "18:30", "19:00", "19:30", "20:00", "20:30", "21:00"];
/** "19:30" on the sample day as an Eastern-time ISO string, optionally some hours earlier. */
function at(hm: string, hoursBefore = 0): string {
  const [h, m] = hm.split(":").map(Number);
  return `2026-12-02T${String(h + hoursBefore).padStart(2, "0")}:${String(m).padStart(2, "0")}:00-05:00`;
}

function listing(
  id: number,
  item_name: string,
  category: string,
  storeId: number,
  regular: number,
  price: number,
  quantity: number,
  options: { late?: boolean; image?: string; until?: string } = {},
): ShopListing {
  const s = stores[storeId];
  const vn = s.currency === "VND";
  return {
    id,
    item_name,
    category,
    image: options.image ?? category,
    store: s,
    regular_price_vnd: regular,
    price_vnd: price,
    discount_pct: Math.round((1 - price / regular) * 100),
    quantity,
    pickup_start: vn ? VN_START : options.until ? at(options.until, -2) : IN_START,
    pickup_end: options.late ? (vn ? VN_END_LATE : IN_END_LATE) : vn ? VN_END : options.until ? at(options.until) : IN_END,
    region: s.region,
    currency: s.currency,
  };
}

// Higher id = listed more recently. Indiana prices are cents; Ho Chi Minh City prices are whole dong.
const BASE_LISTINGS: ShopListing[] = [
  listing(88, "Butter croissant", "bread", 4, 350, 175, 6),
  listing(89, "Sourdough loaf", "bread", 4, 700, 490, 4, { late: true }),
  listing(90, "Turkey sandwich", "sticky", 5, 800, 480, 5),
  listing(91, "Roast chicken plate", "rice", 5, 1200, 840, 3),
  listing(92, "Assorted pastry box", "dessert", 6, 900, 450, 8, { late: true }),
  listing(93, "Fruit danish pair", "dessert", 6, 500, 350, 7),
  listing(94, "Garden salad bowl", "salad", 7, 1100, 660, 4),
  listing(95, "Pasta salad", "noodle", 8, 700, 490, 2),
  listing(96, "Ham and cheese croissant", "bread", 4, 600, 300, 10),
  listing(270, "Blueberry muffins (4)", "dessert", 4, 1000, 600, 7, { until: "18:30" }),
  listing(271, "Savory spinach pastry", "bread", 4, 550, 330, 3, { until: "20:30" }),
  listing(272, "Cherry danish", "dessert", 4, 400, 240, 9, { until: "18:30" }),
  listing(273, "Dinner rolls (12)", "bread", 4, 900, 450, 5, { until: "20:30" }),
  listing(274, "Banana bread loaf", "bread", 4, 650, 390, 2, { until: "18:30" }),
  listing(275, "Almond croissant", "bread", 4, 450, 270, 8, { until: "20:30" }),
  listing(276, "Breakfast pastry box", "bread", 4, 1800, 900, 4, { until: "18:30" }),
  listing(200, "Blueberry muffin box (4)", "dessert", 20, 1600, 960, 6, { until: "21:00" }),
  listing(201, "Fruit danish pair", "dessert", 20, 600, 360, 8, { until: "19:00" }),
  listing(202, "Morning pastry box", "bread", 20, 1800, 900, 3, { until: "21:00" }),
  listing(203, "Turkey and swiss sandwich", "sticky", 21, 900, 540, 5, { until: "19:00" }),
  listing(204, "Italian sub sandwich", "sticky", 21, 1000, 700, 4, { until: "21:00" }),
  listing(205, "Garden salad bowl", "salad", 21, 800, 480, 6, { until: "19:00" }),
  listing(206, "Ham sandwich lunch combo", "sticky", 21, 1200, 720, 2, { until: "21:00" }),
  listing(207, "Cheese pizza slices (4)", "rice", 22, 1000, 600, 9, { until: "19:00" }),
  listing(208, "Pepperoni pizza", "rice", 22, 1800, 1260, 3, { until: "21:00" }),
  listing(209, "Pizza dinner combo", "rice", 22, 2400, 1200, 4, { until: "19:00" }),
  listing(210, "Rotisserie chicken half", "rice", 23, 1100, 660, 5, { until: "21:00" }),
  listing(211, "Mac and cheese meal tray", "noodle", 23, 1000, 600, 6, { until: "19:00" }),
  listing(212, "Rustic bread loaf", "bread", 24, 650, 390, 7, { until: "21:00" }),
  listing(213, "Dinner rolls (12)", "bread", 24, 800, 480, 10, { until: "19:00" }),
  listing(214, "Almond croissant pair", "bread", 24, 700, 490, 6, { until: "21:00" }),
  listing(215, "Lemon tart pair", "dessert", 25, 600, 360, 4, { until: "19:00" }),
  listing(216, "Chocolate eclair box (4)", "dessert", 25, 1400, 700, 5, { until: "21:00" }),
  listing(217, "Italian sub sandwich", "sticky", 26, 1000, 600, 8, { until: "19:00" }),
  listing(218, "Roast beef sub sandwich", "sticky", 26, 1100, 770, 3, { until: "21:00" }),
  listing(219, "Turkey wrap", "sticky", 26, 900, 540, 6, { until: "19:00" }),
  listing(220, "Margherita pizza", "rice", 27, 1600, 960, 4, { until: "21:00" }),
  listing(221, "Pasta dinner combo", "noodle", 27, 1500, 750, 5, { until: "19:00" }),
  listing(222, "Garden salad bowl", "salad", 5, 800, 560, 7, { until: "21:00" }),
  listing(223, "Baked ziti pasta tray", "noodle", 5, 900, 540, 2, { until: "19:00" }),
  listing(224, "Whole wheat bread loaf", "bread", 28, 600, 300, 9, { until: "21:00" }),
  listing(225, "Seeded sourdough loaf", "bread", 28, 750, 450, 4, { until: "19:00" }),
  listing(226, "Plain bagels (6)", "bread", 30, 900, 540, 8, { until: "21:00" }),
  listing(227, "Breakfast bagel sandwich", "sticky", 30, 700, 420, 5, { until: "19:00" }),
  listing(228, "Cinnamon scone pair", "dessert", 29, 650, 390, 6, { until: "21:00" }),
  listing(229, "Fresh fruit cup", "dessert", 29, 500, 200, 10, { until: "19:00" }),
  listing(230, "Chicken salad sandwich", "sticky", 31, 900, 540, 4, { until: "21:00" }),
  listing(231, "Caprese sandwich", "sticky", 31, 950, 570, 3, { until: "19:00" }),
  listing(232, "Pasta salad", "salad", 31, 700, 490, 6, { until: "21:00" }),
  listing(233, "Berry tart pair", "dessert", 6, 800, 480, 5, { until: "19:00" }),
  listing(234, "Lasagna plate combo", "noodle", 31, 1400, 700, 2, { until: "21:00" }),
  listing(235, "Cheese pizza slices (3)", "rice", 32, 800, 480, 11, { until: "19:00" }),
  listing(236, "Supreme pizza", "rice", 32, 2000, 1200, 3, { until: "21:00" }),
  listing(237, "Pizza dinner combo", "rice", 32, 2400, 1200, 6, { until: "19:00" }),
  listing(238, "Honey oat bread loaf", "bread", 33, 650, 390, 7, { until: "21:00" }),
  listing(239, "Blueberry muffins (4)", "dessert", 33, 1000, 600, 5, { until: "19:00" }),
  listing(240, "Morning pastry box", "bread", 33, 1800, 900, 3, { until: "21:00" }),
  listing(241, "Almond croissant", "dessert", 34, 450, 270, 9, { until: "19:00" }),
  listing(242, "Chicken Caesar wrap", "sticky", 34, 950, 570, 4, { until: "21:00" }),
  listing(243, "Veggie wrap", "sticky", 35, 850, 510, 6, { until: "19:00" }),
  listing(244, "Deli turkey sandwich", "sticky", 35, 800, 480, 5, { until: "21:00" }),
  listing(245, "Rotisserie chicken", "rice", 35, 1100, 770, 2, { until: "19:00" }),
  listing(246, "Greek salad bowl", "salad", 7, 1000, 600, 8, { until: "21:00" }),
  listing(247, "Turkey club wrap", "sticky", 36, 950, 570, 6, { until: "19:00" }),
  listing(248, "Veggie hummus wrap", "sticky", 36, 850, 510, 4, { until: "21:00" }),
  listing(249, "Buffalo chicken wrap", "sticky", 36, 1000, 700, 3, { until: "19:00" }),
  listing(250, "Crusty bread loaf", "bread", 37, 600, 360, 8, { until: "21:00" }),
  listing(251, "Cherry danish", "dessert", 37, 400, 240, 10, { until: "19:00" }),
  listing(252, "Dinner rolls (12)", "bread", 37, 900, 450, 6, { until: "21:00" }),
  listing(253, "Assorted pastry box", "dessert", 37, 1700, 850, 4, { until: "19:00" }),
  listing(254, "Beef and rice bowl", "rice", 8, 1100, 660, 5, { until: "21:00" }),
  listing(255, "Pasta and meatballs plate", "noodle", 8, 1200, 720, 4, { until: "19:00" }),
  listing(256, "Macaroni and cheese meal", "noodle", 8, 900, 540, 7, { until: "21:00" }),
  listing(257, "Banana bread loaf", "bread", 38, 600, 360, 5, { until: "19:00" }),
  listing(258, "Fresh fruit cup", "dessert", 38, 500, 300, 9, { until: "21:00" }),
  listing(259, "Lemon bar box (6)", "dessert", 38, 1200, 720, 3, { until: "19:00" }),
  listing(260, "Rotisserie chicken half", "rice", 39, 1100, 660, 4, { until: "21:00" }),
  listing(261, "Turkey sub sandwich combo", "sticky", 39, 1300, 780, 5, { until: "19:00" }),
  listing(262, "Garden salad bowl", "salad", 39, 800, 480, 8, { until: "21:00" }),
  listing(97, "Pork baguette sandwich", "bread", 9, 35000, 21000, 6, { image: "banh-mi-closeup" }),
  listing(98, "Steamed pork buns (2)", "bread", 9, 40000, 24000, 5, { image: "banh-bao" }),
  listing(99, "Broken rice plate", "rice", 10, 65000, 39000, 4, { image: "com-tam" }),
  listing(100, "Chicken rice box", "rice", 10, 80000, 48000, 3, { image: "meal-box" }),
  listing(101, "Sticky rice box", "sticky", 11, 45000, 27000, 8, { image: "xoi-rainbow", late: true }),
  listing(102, "Sweet bean dessert cup", "dessert", 11, 50000, 30000, 7, { image: "che-bowls" }),
  listing(103, "Fresh spring rolls (4)", "salad", 12, 70000, 42000, 5, { image: "goi-cuon" }),
  listing(104, "Chicken salad bowl", "salad", 12, 95000, 57000, 4, { image: "fresh-food-shelf" }),
  listing(105, "Roast chicken half", "rice", 13, 120000, 72000, 3, { image: "rotisserie-chickens" }),
  listing(106, "Dragon fruit and mango cup", "dessert", 13, 55000, 33000, 6, { image: "dragon-fruit-mango", late: true }),
];

// Short descriptions for some listings, and what each combo, box or pair contains.
const DESCRIPTIONS: Record<number, string> = {
  88: "Flaky and buttery, baked this morning.",
  89: "A tangy loaf with a crisp crust. Good for toast tomorrow.",
  91: "Roast chicken with potatoes and green beans.",
  92: "A mix of the day's pastries, boxed to share.",
  95: "Rotini with cucumber, tomato and a light Italian dressing.",
  96: "A croissant filled with ham and melted cheese.",
  270: "Moist muffins with whole blueberries.",
  273: "Soft rolls, great for a family dinner.",
  203: "Sliced turkey and swiss on a toasted roll.",
  206: "A ham sandwich with chips and a cookie.",
  209: "A medium pizza with garlic knots and a side salad.",
  211: "Creamy baked macaroni, packed in a tray.",
  214: "Two almond croissants with a light sugar glaze.",
  216: "Four eclairs filled with cream and topped with chocolate.",
  221: "Spaghetti with marinara, garlic bread and a side salad.",
  226: "Six chewy plain bagels, sliced on request.",
  229: "Cut melon, grapes and berries.",
  234: "Layered lasagna with garlic bread.",
  245: "A whole rotisserie chicken, seasoned and still warm.",
  250: "A crusty loaf baked with a long, slow rise.",
  255: "Spaghetti and meatballs in a rich tomato sauce.",
  259: "Six lemon bars with a buttery shortbread base.",
  261: "A turkey sub with chips and a drink.",
  97: "A crisp baguette with pork, pickled carrot and herbs.",
  99: "Grilled pork over broken rice with pickles and fish sauce.",
  101: "Sticky rice in three flavors with toppings.",
  103: "Fresh rolls with shrimp, herbs and a peanut dip.",
};

const INCLUDES: Record<string, string[]> = {
  "Assorted pastry box": ["2 croissants", "1 danish", "1 muffin"],
  "Breakfast pastry box": ["2 croissants", "1 muffin", "1 danish"],
  "Morning pastry box": ["2 croissants", "1 scone", "1 muffin"],
  "Fruit danish pair": ["2 fruit danishes"],
  "Blueberry muffins (4)": ["4 blueberry muffins"],
  "Blueberry muffin box (4)": ["4 blueberry muffins"],
  "Dinner rolls (12)": ["12 dinner rolls"],
  "Ham sandwich lunch combo": ["Ham sandwich", "chips", "cookie"],
  "Cheese pizza slices (4)": ["4 cheese pizza slices"],
  "Cheese pizza slices (3)": ["3 cheese pizza slices"],
  "Pizza dinner combo": ["Medium pizza", "garlic knots", "side salad"],
  "Rotisserie chicken half": ["Half a chicken", "1 side"],
  "Almond croissant pair": ["2 almond croissants"],
  "Lemon tart pair": ["2 lemon tarts"],
  "Berry tart pair": ["2 berry tarts"],
  "Cinnamon scone pair": ["2 cinnamon scones"],
  "Chocolate eclair box (4)": ["4 chocolate eclairs"],
  "Pasta dinner combo": ["Spaghetti", "garlic bread", "side salad"],
  "Lasagna plate combo": ["Lasagna", "garlic bread"],
  "Plain bagels (6)": ["6 plain bagels"],
  "Lemon bar box (6)": ["6 lemon bars"],
  "Turkey sub sandwich combo": ["Turkey sub", "chips", "drink"],
  "Steamed pork buns (2)": ["2 steamed pork buns"],
  "Fresh spring rolls (4)": ["4 fresh spring rolls"],
  "Roast chicken half": ["Half a chicken", "1 side"],
  "Chicken rice box": ["Chicken", "rice", "pickled vegetables"],
  "Sticky rice box": ["Sticky rice", "toppings"],
};

const withDetails = (l: ShopListing): ShopListing => ({
  ...l,
  description: DESCRIPTIONS[l.id],
  includes: INCLUDES[l.item_name],
});

export const SAMPLE_LISTINGS: ShopListing[] = BASE_LISTINGS.map(withDetails);

export const SAMPLE_CATEGORIES: Omit<Category, "count">[] = [
  { key: "bread", label: "Bread and pastry" },
  { key: "rice", label: "Hot meals" },
  { key: "noodle", label: "Pasta and soup" },
  { key: "sticky", label: "Sandwiches" },
  { key: "dessert", label: "Desserts" },
  { key: "salad", label: "Salads" },
];

function storeBase(id: number, category: string, closing_time: string): StoreBase {
  const s = stores[id];
  const hm = (iso: string) => iso.slice(11, 16);
  const latest = SAMPLE_LISTINGS.filter((l) => l.store.id === id).map((l) => hm(l.pickup_end)).sort().pop();
  if (latest && latest > closing_time) closing_time = latest;
  return { ...s, region: s.region, currency: s.currency, category, closing_time, is_demo: true } as StoreBase;
}

export const SAMPLE_STORES: StoreBase[] = [
  storeBase(4, "bakery", "19:00"),
  storeBase(5, "salad", "19:30"),
  storeBase(6, "dessert", "20:00"),
  storeBase(7, "salad", "19:00"),
  storeBase(8, "noodle", "19:00"),
  storeBase(20, "dessert", "19:00"),
  storeBase(21, "salad", "19:00"),
  storeBase(22, "rice", "21:00"),
  storeBase(23, "salad", "20:00"),
  storeBase(24, "bakery", "19:30"),
  storeBase(25, "dessert", "20:00"),
  storeBase(26, "rice", "21:00"),
  storeBase(27, "rice", "21:00"),
  storeBase(28, "bakery", "19:00"),
  storeBase(29, "dessert", "19:30"),
  storeBase(30, "bakery", "18:30"),
  storeBase(31, "salad", "20:00"),
  storeBase(32, "rice", "21:00"),
  storeBase(33, "bakery", "19:00"),
  storeBase(34, "dessert", "19:30"),
  storeBase(35, "salad", "20:00"),
  storeBase(36, "rice", "21:00"),
  storeBase(37, "bakery", "19:00"),
  storeBase(38, "dessert", "20:30"),
  storeBase(39, "salad", "20:30"),
  storeBase(9, "bakery", "21:00"),
  storeBase(10, "rice", "21:00"),
  storeBase(11, "dessert", "21:30"),
  storeBase(12, "salad", "20:30"),
  storeBase(13, "rice", "21:30"),
];

export const SAMPLE_REVIEWS: Record<number, ReviewList> = {
  4: {
    items: [
      { id: 21, rating: 5, comment: "Still warm, good price.", author: "Sam Rivera", created_at: "2026-12-01T19:10:00-05:00" },
      { id: 22, rating: 4, comment: "Pickup was quick. The bread was fresh.", author: "Sam Rivera", created_at: "2026-11-29T18:40:00-05:00" },
    ],
    total: 12,
    rating_avg: 4.6,
  },
};

const matches = (text: string, q?: string) => !q || text.toLowerCase().includes(q.trim().toLowerCase());

/** Filters the fictional listings the way the real backend would. */
export function filterSampleListings(params: ShopListingParams = {}): ShopListing[] {
  const rows = SAMPLE_LISTINGS.filter(
    (l) =>
      (!params.region || l.region === params.region) &&
      (!params.category || l.category === params.category) &&
      (!params.store_id || l.store.id === params.store_id) &&
      (matches(l.item_name, params.q) || matches(l.store.name, params.q)),
  );
  return [...rows].sort((a, b) => (params.sort === "discount" ? b.discount_pct - a.discount_pct : b.id - a.id));
}

/** Filters the fictional stores. `favoriteIds` are the stores the shopper has starred. */
export function filterSampleStores(params: ShopStoreParams = {}, favoriteIds: number[] = []): ShopStore[] {
  const rows = SAMPLE_STORES.map((s) => ({
    ...s,
    is_favorite: favoriteIds.includes(s.id),
    active_listings: SAMPLE_LISTINGS.filter((l) => l.store.id === s.id).length,
  })).filter(
    (s) =>
      (!params.region || s.region === params.region) &&
      (!params.favorites || s.is_favorite) &&
      (matches(s.name, params.q) || matches(s.district, params.q)),
  );
  return rows.sort((a, b) => (params.sort === "name" ? a.name.localeCompare(b.name) : b.rating_avg - a.rating_avg));
}
