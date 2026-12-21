import { brandLogo } from "@/lib/brand-logos"

/**
 * Merklogo in de tekstkleur, zodat het in light en dark mode evenveel contrast heeft.
 * Alle logo's passen binnen hetzelfde vak (className). Zelf toegevoegde merken tonen hun
 * eigen afbeelding of de eerste letter.
 */
export default function BrandLogo({ brand, className = "h-10 w-24" }) {
  const file = brandLogo(brand.id)
  if (file) {
    const mask = `url(${file}) center / contain no-repeat`
    return <span aria-hidden="true" className={`block shrink-0 bg-current ${className}`} style={{ mask, WebkitMask: mask }} />
  }
  return (
    <span aria-hidden="true" className={`flex shrink-0 items-center justify-center overflow-hidden ${className}`}>
      {brand.imageUrl ? (
        <img src={brand.imageUrl} alt="" loading="lazy" decoding="async" className="max-h-full max-w-full object-contain" />
      ) : (
        <span className="font-bold text-primary">{brand.name?.substring(0, 1)}</span>
      )}
    </span>
  )
}
