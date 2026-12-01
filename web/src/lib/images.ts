// Typed manifest of the license-free food photos in /public/images.
// Sources and licenses are listed in public/images/LICENSES.md.

export type ImageTag =
  | "bakery"
  | "banh-bao"
  | "banh-mi"
  | "boxed-meal"
  | "bread"
  | "che"
  | "com-tam"
  | "community"
  | "convenience"
  | "dessert"
  | "drink"
  | "fresh"
  | "fruit"
  | "goi-cuon"
  | "hot-counter"
  | "pastry"
  | "pizza"
  | "rice"
  | "rotisserie"
  | "sandwich"
  | "shelf"
  | "storefront"
  | "wrap"
  | "xoi";

export type FoodImage = {
  key: string;
  /** Path served from the Next.js public folder. */
  path: string;
  width: number;
  height: number;
  alt: { en: string; vi: string };
  tags: ImageTag[];
  /** Average color, handy as a loading placeholder background. */
  color: string;
};

export const images: FoodImage[] = [
  { key: "banh-mi-closeup", path: "/images/banh-mi-closeup.jpg", width: 1200, height: 800, alt: { en: "Close-up of a banh mi sandwich filled with pork, cucumber and chili.", vi: "Cận cảnh ổ bánh mì kẹp thịt, dưa leo và ớt." }, tags: ["banh-mi", "sandwich", "bread"], color: "#ae6324" },
  { key: "com-tam", path: "/images/com-tam.jpg", width: 900, height: 1200, alt: { en: "Broken rice plate with grilled pork chop, cucumber and dipping sauce.", vi: "Đĩa cơm tấm sườn nướng với dưa leo và nước mắm." }, tags: ["rice", "com-tam", "boxed-meal"], color: "#b7ad99" },
  { key: "xoi-rainbow", path: "/images/xoi-rainbow.jpg", width: 1200, height: 900, alt: { en: "A basket of colorful steamed sticky rice in yellow, red and purple.", vi: "Rổ xôi nhiều màu vàng, đỏ và tím." }, tags: ["rice", "xoi", "dessert"], color: "#7e5a5b" },
  { key: "banh-bao", path: "/images/banh-bao.jpg", width: 1200, height: 795, alt: { en: "Steamed buns stacked in bamboo steamers.", vi: "Bánh bao hấp xếp trong xửng tre." }, tags: ["banh-bao", "bakery", "hot-counter"], color: "#947a53" },
  { key: "goi-cuon", path: "/images/goi-cuon.jpg", width: 1200, height: 800, alt: { en: "Fresh spring rolls with shrimp and a small bowl of dipping sauce.", vi: "Gỏi cuốn tôm tươi với chén nước chấm." }, tags: ["goi-cuon", "fresh", "rice"], color: "#dabda3" },
  { key: "goi-cuon-plate", path: "/images/goi-cuon-plate.jpg", width: 1200, height: 800, alt: { en: "Spring rolls and a bowl of soup on a bright yellow tray.", vi: "Gỏi cuốn và một tô canh trên khay màu vàng." }, tags: ["goi-cuon", "fresh"], color: "#90723b" },
  { key: "che-bowls", path: "/images/che-bowls.jpg", width: 1200, height: 800, alt: { en: "Colorful bowls of chè with jelly, beans and tapioca pearls.", vi: "Những tô chè nhiều màu với thạch, đậu và trân châu." }, tags: ["dessert", "che"], color: "#4f404c" },
  { key: "che-glass", path: "/images/che-glass.jpg", width: 960, height: 1200, alt: { en: "A tall glass of chè with coconut milk and pandan jelly.", vi: "Ly chè cao với nước cốt dừa và thạch lá dứa." }, tags: ["dessert", "che", "drink"], color: "#92744e" },
  { key: "bread-rolls", path: "/images/bread-rolls.jpg", width: 1200, height: 800, alt: { en: "A pile of golden freshly baked bread rolls.", vi: "Chồng bánh mì nướng vàng ươm mới ra lò." }, tags: ["bread", "bakery", "banh-mi"], color: "#b87931" },
  { key: "bread-shelves", path: "/images/bread-shelves.jpg", width: 1200, height: 864, alt: { en: "Rustic loaves of bread on wooden shelves.", vi: "Các ổ bánh mì mộc mạc trên kệ gỗ." }, tags: ["bread", "bakery"], color: "#725643" },
  { key: "croissants-display", path: "/images/croissants-display.jpg", width: 800, height: 1200, alt: { en: "Golden croissants in a bakery display case.", vi: "Bánh sừng bò vàng giòn trong tủ trưng bày của tiệm bánh." }, tags: ["bakery", "pastry", "bread"], color: "#392917" },
  { key: "croissants-basket", path: "/images/croissants-basket.jpg", width: 1200, height: 800, alt: { en: "Fresh croissants in a black basket.", vi: "Bánh sừng bò mới nướng trong giỏ đen." }, tags: ["bakery", "pastry"], color: "#5d412f" },
  { key: "baguette-sandwiches", path: "/images/baguette-sandwiches.jpg", width: 900, height: 1200, alt: { en: "A stack of baguette sandwiches wrapped in paper.", vi: "Chồng bánh mì kẹp gói giấy." }, tags: ["sandwich", "banh-mi", "bread"], color: "#7f6d60" },
  { key: "wraps-box", path: "/images/wraps-box.jpg", width: 1200, height: 801, alt: { en: "Tortilla wraps with fresh fillings arranged in a box.", vi: "Bánh cuộn nhân tươi xếp trong hộp." }, tags: ["sandwich", "wrap", "boxed-meal"], color: "#655c4f" },
  { key: "pizza-margherita", path: "/images/pizza-margherita.jpg", width: 1200, height: 900, alt: { en: "A margherita pizza with tomatoes and basil on a wooden board.", vi: "Bánh pizza margherita với cà chua và húng quế trên thớt gỗ." }, tags: ["pizza"], color: "#a47d66" },
  { key: "pizza-boxes", path: "/images/pizza-boxes.jpg", width: 800, height: 1200, alt: { en: "Assorted pizzas in open cardboard boxes, seen from above.", vi: "Các loại pizza trong hộp giấy mở, nhìn từ trên xuống." }, tags: ["pizza", "boxed-meal"], color: "#a7947c" },
  { key: "meal-box", path: "/images/meal-box.jpg", width: 900, height: 1200, alt: { en: "A lunch box with rice, salad and glazed meat.", vi: "Hộp cơm trưa với cơm, salad và thịt sốt." }, tags: ["boxed-meal", "rice"], color: "#965a23" },
  { key: "rotisserie-chickens", path: "/images/rotisserie-chickens.jpg", width: 1200, height: 800, alt: { en: "Rotisserie chickens roasting in a commercial oven.", vi: "Gà quay xoay trong lò nướng." }, tags: ["rotisserie", "hot-counter"], color: "#3a2010" },
  { key: "hot-counter-chicken", path: "/images/hot-counter-chicken.jpg", width: 650, height: 867, alt: { en: "Rows of golden rotisserie chickens on foil trays.", vi: "Nhiều hàng gà quay vàng ươm trên khay giấy bạc." }, tags: ["rotisserie", "hot-counter"], color: "#8f5c36" },
  { key: "bakery-storefront", path: "/images/bakery-storefront.jpg", width: 800, height: 1200, alt: { en: "A wooden bakery window filled with loaves of bread.", vi: "Cửa sổ tiệm bánh bằng gỗ đầy những ổ bánh mì." }, tags: ["storefront", "bakery", "bread"], color: "#573727" },
  { key: "fresh-food-shelf", path: "/images/fresh-food-shelf.jpg", width: 1200, height: 800, alt: { en: "A refrigerated shelf of packaged sandwiches and fresh salads.", vi: "Kệ mát với bánh sandwich đóng gói và salad tươi." }, tags: ["shelf", "convenience", "sandwich", "fresh"], color: "#887567" },
  { key: "dragon-fruit-mango", path: "/images/dragon-fruit-mango.jpg", width: 927, height: 1200, alt: { en: "Dragon fruit and mango cubes in a coconut bowl.", vi: "Thanh long và xoài cắt hạt lựu trong tô vỏ dừa." }, tags: ["fruit", "dessert", "fresh"], color: "#ac9672" },
  { key: "community-soup", path: "/images/community-soup.jpg", width: 1200, height: 800, alt: { en: "A gloved hand ladling hot soup into a cup.", vi: "Bàn tay đeo găng múc súp nóng vào ly." }, tags: ["community", "hot-counter"], color: "#62585c" },
  { key: "community-rice", path: "/images/community-rice.jpg", width: 1200, height: 800, alt: { en: "A gloved hand serving rice with sauce onto a plate.", vi: "Bàn tay đeo găng xới cơm và sốt ra đĩa." }, tags: ["community", "rice", "hot-counter"], color: "#968b7d" },
  { key: "food-packs-hands", path: "/images/food-packs-hands.jpg", width: 1200, height: 800, alt: { en: "Volunteers passing food containers to each other.", vi: "Tình nguyện viên chuyền các hộp thức ăn cho nhau." }, tags: ["community", "boxed-meal"], color: "#827672" },
];

const byKey = new Map(images.map((image) => [image.key, image]));

/** Look up a photo by its key. */
export function imageByKey(key: string): FoodImage | undefined {
  return byKey.get(key);
}

/** All photos carrying a tag. */
export function imagesFor(tag: ImageTag): FoodImage[] {
  return images.filter((image) => image.tags.includes(tag));
}

/**
 * Pick a photo for a tag. Pass a seed (for example a store id) to get a
 * stable choice per item, so the same card always shows the same photo.
 * Falls back to the first photo if the tag has none.
 */
export function imageFor(tag: ImageTag, seed: string | number = 0): FoodImage {
  const pool = imagesFor(tag);
  if (pool.length === 0) return images[0];
  const n =
    typeof seed === "number"
      ? seed
      : Array.from(seed).reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  return pool[Math.abs(n) % pool.length];
}

/** Photo alt text in the given language. */
export function altFor(image: FoodImage, lang: "en" | "vi" = "en"): string {
  return image.alt[lang];
}
