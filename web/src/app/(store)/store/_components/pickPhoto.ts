import { imageFor, type FoodImage, type ImageTag } from "@/lib/images";

const KEYWORDS: [RegExp, ImageTag][] = [
  [/sandwich|sub\b|hoagie/, "sandwich"],
  [/wrap|burrito/, "wrap"],
  [/pizza/, "pizza"],
  [/croissant|muffin|danish|scone|pastry|donut|doughnut/, "pastry"],
  [/cookie|brownie|cake|pie|pudding|dessert/, "dessert"],
  [/bread|loaf|roll|bagel|baguette|biscuit/, "bread"],
  [/chicken/, "rotisserie"],
  [/fruit|berry|apple/, "fruit"],
  [/salad/, "fresh"],
];

const BY_CATEGORY: Record<string, ImageTag> = {
  bread: "bread",
  pastry: "pastry",
  meal: "boxed-meal",
  drink: "drink",
  dessert: "dessert",
};

/** Picks a stable license-free photo for an item from its name, then its category. */
export function photoFor(name: string, category = "other", seed: string | number = name): FoodImage {
  const n = name.toLowerCase();
  const hit = KEYWORDS.find(([re]) => re.test(n));
  return imageFor(hit ? hit[1] : (BY_CATEGORY[category] ?? "fresh"), seed);
}
