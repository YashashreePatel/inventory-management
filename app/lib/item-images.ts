import catalog from "@cosmintrica/culinary-assets/catalog.json";

export type ItemImageId = string;

const prohibitedImageIds = new Set(["onion", "red_onion", "spring_onion", "leek", "chives", "garlic", "garlic_powder", "onion_powder", "eggs", "chicken", "salmon", "beef_steak", "pork_tenderloin", "ground_beef", "shrimp"]);
const imageIds = new Set(catalog.map((asset) => asset.id).filter((id) => !prohibitedImageIds.has(id)));
const itemRules: Array<[RegExp, string]> = [
  [/basmati|બાસમતી/, "basmati_rice_pile"], [/\b(rice|chawal)\b|ચોખા/, "rice_pile"],
  [/\b(toor|tuvar|arhar)\b|તુવેર|તૂર/, "toor_dal"], [/\b(masoor|red lentil)\b|મસૂર/, "red_lentils_pile"], [/\b(moong|mung)\b|મગ/, "lentils_pile"],
  [/\burad\b|અડદ/, "pulse-urad"], [/\b(chana dal|split chickpea)\b|ચણા દાળ/, "chickpeas_pile"], [/\b(chickpea|chana|garbanzo)\b|ચણા/, "chickpeas_pile"],
  [/\b(rajma|kidney bean)\b/, "kidney_beans"], [/\b(lentil|dal|dhal|pulse)\b/, "lentils_pile"],
  [/\b(atta|whole wheat flour|flour|besan|gram flour|maida)\b/, "flour_pile"],
  [/\b(cilantro|coriander leaf|coriander leaves|dhania leaf)\b|કોથમીર/, "cilantro"], [/\b(coriander seed|coriander powder|dhania powder)\b|ધાણા/, "curry_pile"],
  [/\bturmeric|haldi\b|હળદર/, "curry_pile"], [/\b(garam masala|curry powder|masala)\b|મસાલા/, "curry_pile"], [/\bcumin|jeera\b|જીરું/, "cumin_pile"],
  [/\b(paprika|chili powder|chilli powder|red pepper)\b/, "paprika_pile"], [/\b(chili|chilli|mirchi)\b/, "fresh_chili"],
  [/\b(black pepper|peppercorn)\b/, "black_pepper_pile"], [/\bcinnamon|dalchini\b/, "cinnamon"], [/\b(nutmeg|jaiphal)\b/, "nutmeg"],
  [/\b(yogurt|yoghurt|curd|dahi)\b/, "yogurt"], [/\b(milk|doodh)\b/, "milk"], [/\b(cheese|paneer)\b/, "cheese"], [/\b(butter|makhan)\b/, "butter"], [/\b(cream|malai)\b/, "cream"],
  [/\b(tomato|tomato relish)\b/, "tomato"], [/\b(tindora|ivy gourd)\b/, "zucchini"], [/\b(cluster beans?|guar|drumstick pods?|moringa pods?)\b/, "green_beans"], [/\b(ash gourd|winter melon|white gourd)\b/, "pumpkin"], [/\b(drumstick leaves?|moringa leaves?)\b/, "spinach"], [/\b(curry leaves?|curry leaf)\b/, "basil"], [/\b(dried mint|mint leaves?)\b/, "mint"], [/\b(lemon peel|lemon)\b/, "lemon"], [/\b(ginger|adrak)\b/, "ginger"],
  [/\b(carrot|gajar)\b/, "carrot"], [/\b(broccoli)\b/, "broccoli"], [/\b(potato|aloo)\b/, "potato"], [/\b(cauliflower|gobi)\b/, "cauliflower"],
  [/\b(spinach|palak)\b/, "spinach"], [/\b(cucumber|kheera)\b/, "cucumber"], [/\b(cabbage|patta gobi)\b/, "cabbage"], [/\b(eggplant|aubergine|brinjal|baingan)\b/, "eggplant"],
  [/\b(corn|sweetcorn|makai)\b/, "sweetcorn"], [/\b(peas|matar)\b/, "peas"], [/\b(okra|bhindi)\b/, "okra"], [/\b(zucchini)\b/, "zucchini"],
  [/\b(mixed vegetables|mixed veg)\b/, "salad_bowl"], [/\b(vegetable|produce)\b/, "broccoli"],
  [/\b(pasta|macaroni|spaghetti|noodle|noodles|vermicelli|sevai)\b/, "pasta"],
  [/\b(olive oil)\b/, "olive_oil"], [/\b(sesame oil|gingelly oil)\b/, "sesame_oil"], [/\b(coconut oil)\b/, "coconut_oil"], [/\b(oil|tel)\b/, "vegetable_oil"],
  [/\b(pickle|achar|achaar)\b/, "cucumber"], [/\b(chutney|chutni)\b/, "mango"], [/\b(canned tomato|tomato sauce)\b/, "canned_tomatoes"],
  [/\b(salt|namak)\b/, "salt_pile"], [/\b(sugar|cheeni)\b/, "sugar_pile"], [/\b(honey|shahad)\b/, "honey"],
  [/\b(oats|oatmeal)\b/, "oats_pile"], [/\b(quinoa)\b/, "quinoa_pile"], [/\b(couscous)\b/, "couscous_pile"], [/\b(beans|bean)\b/, "green_beans"],
  [/\b(container|takeout|food box)\b/, "mixing_bowl"], [/\b(glove|mitt)\b/, "oven_mitts"], [/\b(foil|wrap)\b/, "baking_tray"],
];

function normalized(value: string) {
  return value.normalize("NFKD").toLowerCase().replace(/[^a-z0-9\u0900-\u097f\u0a80-\u0aff]+/g, " ").trim();
}

export function resolveItemImage(name: string, category = "", savedImage = ""): ItemImageId {
  const saved = savedImage.trim();
  if (imageIds.has(saved)) return saved;

  const item = normalized(name);
  if (/\b(eggs?|onions?|garlic|shallots?|leeks?|chives|scallions?|green onions?|chicken|fish|salmon|beef|pork|shrimp|meat)\b/.test(item) || ["ડુંગળી", "લસણ", "ઇંડું", "ઈંડું", "માંસ", "માછલી", "ચિકન"].some((term) => item.includes(term))) return "mixing_bowl";
  for (const [pattern, imageId] of itemRules) if (pattern.test(item)) return imageId;

  const group = normalized(category);
  if (/rice|chawal|ચોખા/.test(group)) return "rice_pile";
  if (/dal|lentil|pulse|કઠોળ|દાળ/.test(group)) return "lentils_pile";
  if (/flour|atta|grain|અનાજ|લોટ/.test(group)) return "flour_pile";
  if (/dairy|દૂધ/.test(group)) return "yogurt";
  if (/vegetable|produce|શાકભાજી/.test(group)) return "salad_bowl";
  if (/pasta|noodle/.test(group)) return "pasta";
  if (/spice|masala|મસાલા/.test(group)) return "curry_pile";
  if (/pickle|અથાણ/.test(group)) return "cucumber";
  if (/chutney|ચટણી/.test(group)) return "mango";
  if (/oil|condiment|સોસ/.test(group)) return "vegetable_oil";
  if (/canned/.test(group)) return "canned_tomatoes";
  if (/supply|સામાન/.test(group)) return "oven_mitts";
  return "mixing_bowl";
}

export function suggestItemImage(name: string, category = "") {
  return resolveItemImage(name, category);
}

export function categoryIllustration(category: string) {
  const group = normalized(category);
  if (/all|બધી/.test(group)) return "all-categories";
  if (/american|italian|mexican|global/.test(group)) return "global-spices";
  if (/rice|ચોખા/.test(group)) return "rice";
  if (/dal|lentil|pulse|દાળ|કઠોળ/.test(group)) return "dals-lentils-veg";
  if (/flour|grain|લોટ|અનાજ/.test(group)) return "flour";
  if (/dairy|ડેરી/.test(group)) return "dairy";
  if (/vegetable|produce|શાકભાજી/.test(group)) return "vegetables";
  if (/pasta|noodle|પાસ્તા/.test(group)) return "pasta-noodles";
  if (/spice|masala|મસાલા/.test(group)) return "indian-spices";
  if (/condiment|sauce|ચટણી અને સોસ/.test(group)) return "condiments";
  if (/canned|ડબ્બા/.test(group)) return "canned-foods-veg";
  if (/pickle|અથાણ/.test(group)) return "pickles";
  if (/chutney|ચટણી/.test(group)) return "chutneys";
  if (/supply|kitchen|રસોડા/.test(group)) return "kitchen-supplies";
  return "all-categories";
}
