import { imageFor, type FoodImage, type ImageTag } from "@/lib/images";

const KEYWORDS: [RegExp, ImageTag][] = [
  [/banh mi/, "banh-mi"],
  [/banh bao/, "banh-bao"],
  [/cuon/, "goi-cuon"],
  [/\bche\b/, "che"],
  [/\bxoi\b/, "xoi"],
  [/\bcom\b/, "com-tam"],
  [/pizza/, "pizza"],
  [/croissant|sung bo/, "pastry"],
  [/\bga\b|chicken/, "rotisserie"],
];

const BY_CATEGORY: Record<string, ImageTag> = {
  bread: "bread",
  pastry: "pastry",
  meal: "boxed-meal",
  drink: "drink",
  dessert: "dessert",
};

function plain(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d");
}

/** Picks a stable license-free photo for an item from its name, then its category. */
export function photoFor(name: string, category = "other", seed: string | number = name): FoodImage {
  const n = plain(name);
  const hit = KEYWORDS.find(([re]) => re.test(n));
  return imageFor(hit ? hit[1] : (BY_CATEGORY[category] ?? "fresh"), seed);
}
