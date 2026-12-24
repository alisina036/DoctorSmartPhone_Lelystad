import OpenStatus from "@/components/site/open-status"
import { siteConfig, telHref, whatsappHref, mailHref, filledOpeningHours } from "@/config/siteConfig"
import Link from "next/link"
import { Phone, Mail, MapPin, Clock } from "lucide-react"

export default function Footer() {
  return (
    <footer className="site-footer bg-foreground text-white mt-20 dark:bg-card dark:border-t dark:border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* About */}
          <div>
            <h3 className="text-lg font-bold mb-4">Doctor Smartphone</h3>
            <p className="text-gray-300 text-sm leading-relaxed">
              Professionele reparatie van telefoons, tablets en laptops in Lelystad. Snel, betrouwbaar en betaalbaar.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-lg font-bold mb-4">Snelle Links</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/vitrine" className="text-gray-300 hover:text-primary transition-colors">
                  Vitrine
                </Link>
              </li>
              {/* <li>
                <Link href="/telefoons" className="text-gray-300 hover:text-primary transition-colors">
                  Telefoons
                </Link>
              </li>
              <li>
                <Link href="/tablets" className="text-gray-300 hover:text-primary transition-colors">
                  Tablets
                </Link>
              </li>
              <li>
                <Link href="/laptops" className="text-gray-300 hover:text-primary transition-colors">
                  Laptops
                </Link>
              </li> */}
              <li>
                <Link href="/voorwaarden" className="text-gray-300 hover:text-primary transition-colors">
                  Voorwaarden en garantie
                </Link>
              </li>
              <li>
                <Link href="/contact" className="text-gray-300 hover:text-primary transition-colors">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h3 className="text-lg font-bold mb-4">Contact</h3>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2">
                <Phone className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <a href={telHref} className="text-gray-300 hover:text-primary">{siteConfig.phone.display}</a>
              </li>
              <li className="flex items-start gap-2">
                <Phone className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span className="text-gray-300">
                  <a href={whatsappHref} className="hover:text-primary">WhatsApp: {siteConfig.whatsapp.display}</a>
                  <br />
                  <span className="text-gray-400">{siteConfig.whatsapp.note}</span>
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Mail className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <a href={mailHref} className="text-gray-300 hover:text-primary break-all">{siteConfig.email}</a>
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span className="text-gray-300">
                  {siteConfig.name}
                  <br />
                  {siteConfig.address.street}
                  <br />
                  {siteConfig.address.postalCode} {siteConfig.address.city}
                </span>
              </li>
            </ul>
          </div>

          {/* Opening Hours */}
          <div>
            <h3 className="text-lg font-bold mb-4">Openingstijden</h3>
            <OpenStatus className="mb-3 !justify-start text-gray-300" />
            <ul className="space-y-2 text-sm text-gray-300">
              {filledOpeningHours.map(({ day, hours }, index) => (
                <li key={day} className={index === 0 ? "flex items-center gap-2" : "pl-6"}>
                  {index === 0 && <Clock className="w-4 h-4 flex-shrink-0" />}
                  <span>{day}: {hours}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="border-t border-gray-700 mt-8 pt-8 text-center text-sm text-gray-400">
          <p>&copy; {new Date().getFullYear()} Doctor Smartphone Lelystad. Alle rechten voorbehouden.</p>
          <p className="mt-2">KvK nummer: 80570038 · BTW nummer: NL236855025B03</p>
        </div>
      </div>
    </footer>
  )
}
