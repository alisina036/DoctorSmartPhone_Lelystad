import { brandKey } from "./brand-key"

// Lokale logo's in public/brands/ (uit Simple Icons, CC0; de merknamen en -logo's blijven van de merken).
// Alle Samsung-reeksen delen het Samsung-logo, iPad deelt het Apple-logo.
export function brandLogo(id) {
  const key = brandKey(id)
  if (key.startsWith("samsung")) return "/brands/samsung.svg"
  if (key.startsWith("apple")) return "/brands/apple.svg"
  return ["google", "xiaomi", "oneplus", "oppo", "huawei", "sony", "motorola", "nokia", "lg"].includes(key) ? `/brands/${key}.svg` : null
}
