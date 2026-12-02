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
  [/bread|banh|loaf|loaves|sourdough|baguette|roll|\bbun\b/, "bread"],
  [/sandwich|\bsub\b|wrap/, "sandwich"],
  [/muffin|cookie|cake|pastr|danish|donut|doughnut/, "pastry"],
];

function plain(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d");
}

/** A stable license-free photo for a food item, chosen from its name. */
export function photoFor(name: string, seed: string | number = name): FoodImage {
  const n = plain(name);
  const hit = KEYWORDS.find(([re]) => re.test(n));
  return imageFor(hit ? hit[1] : "fresh", seed);
}
