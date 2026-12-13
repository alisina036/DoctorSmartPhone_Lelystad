import BrandLogo from "@/components/brand-logo"
import "./logo-marquee.css"

export default function LogoMarquee() {
  const logos = [
    ["apple", "Apple"], ["samsung", "Samsung"], ["google", "Google"], ["xiaomi", "Xiaomi"], ["oppo", "Oppo"],
    ["oneplus", "OnePlus"], ["huawei", "Huawei"], ["sony", "Sony"], ["motorola", "Motorola"], ["nokia", "Nokia"], ["lg", "LG"],
  ].map(([id, name]) => ({ id, name }))

  return (
    <section className="logo-marquee">
      <div className="logo-marquee__track" aria-label="Merken" role="list">
        {/* Twee keer achter elkaar voor een naadloze lus. */}
        {[...logos, ...logos].map((brand, index) => (
          <div className="logo-marquee__item" role="img" aria-label={brand.name} key={`${brand.id}-${index}`}>
            <BrandLogo brand={brand} className="h-9 w-28" />
          </div>
        ))}
      </div>
    </section>
  )
}
