/**
 * Centrale bedrijfsgegevens van Doctor SmartPhone Lelystad.
 * Header, footer, contactpagina, e-mails, bonnen en facturen lezen uit dit bestand.
 *
 * Een waarde tussen [BLOKHAKEN] geldt als niet ingevuld: de bel-/WhatsApp-knoppen verwijzen dan
 * naar de contactpagina.
 */
export const siteConfig = {
  name: "Doctor Smartphone Lelystad",
  description: "Professionele reparatie van telefoons, tablets en laptops in Lelystad. Snel, betrouwbaar en betaalbaar.",

  // Volledige URL zonder slash aan het einde. Staat onderaan de kassabon.
  url: "https://doctorsmartphonelelystad.nl",

  address: {
    street: "De Wissel 15",
    postalCode: "8232 DM",
    city: "Lelystad",
  },

  phone: {
    display: "0320 – 410 140",
    international: "+31320410140",
  },

  whatsapp: {
    display: "06 49 99 04 44",
    number: "31649990444",
    note: "U kunt ons ook bereiken via Whatsapp!",
  },

  email: "info@doctorsmartphonelelystad.nl",

  kvk: "80570038",
  btw: "NL236855025B03",

  openingHours: [
    { day: "Maandag", hours: "12:00 – 18:00" },
    { day: "Dinsdag", hours: "10:00 – 18:00" },
    { day: "Woensdag", hours: "10:00 – 18:00" },
    { day: "Donderdag", hours: "10:00 – 20:00" },
    { day: "Vrijdag", hours: "10:00 – 18:00" },
    { day: "Zaterdag", hours: "10:00 – 17:00" },
    { day: "Zondag", hours: "gesloten" },
  ],

  // Lege waarde = link wordt niet getoond.
  socials: {
    facebook: "",
    instagram: "",
    tiktok: "",
  },

  // Leeg = de beoordelingskaart in de header is verborgen.
  googleRating: "4,8",

  // Garantietermijn zoals genoemd op de website.
  warrantyMonths: 6,

  logo: {
    src: "/doctor-smartphone-logo..png",
    width: 2420,
    height: 456,
    // Het logo heeft donkere letters en werkt dus ook op wit (offertes, mails).
    srcOnLight: "/doctor-smartphone-logo..png",
    widthOnLight: 2420,
    heightOnLight: 456,
  },

  // Gebruikt in e-mails, waar CSS-variabelen niet werken. De website-styling staat in app/globals.css.
  colors: {
    primary: "#3ca0de",
    secondary: "#9fd0ee",
    accent: "#2d8bc7",
  },
}

export function isFilled(value) {
  const v = String(value ?? "").trim()
  return v !== "" && !v.startsWith("[")
}

export const telHref = isFilled(siteConfig.phone.international) ? `tel:${siteConfig.phone.international}` : "/contact"

export const whatsappHref = isFilled(siteConfig.whatsapp.number)
  ? `https://wa.me/${siteConfig.whatsapp.number}`
  : "/contact"

/** WhatsApp-link met een voorgevulde tekst. */
export const whatsappLink = (text = "") =>
  isFilled(siteConfig.whatsapp.number)
    ? `https://wa.me/${siteConfig.whatsapp.number}${text ? `?text=${encodeURIComponent(text)}` : ""}`
    : "/contact"

/** Eén zin voor op de site en de offerte. */
export const warrantySummary = `${siteConfig.warrantyMonths} maanden garantie op reparaties`

export const mailHref = isFilled(siteConfig.email) ? `mailto:${siteConfig.email}` : "/contact"

export const fullAddress = `${siteConfig.address.street}, ${siteConfig.address.postalCode} ${siteConfig.address.city}`

export const hasAddress = isFilled(siteConfig.address.street) && isFilled(siteConfig.address.city)

export const siteDomain = isFilled(siteConfig.url)
  ? siteConfig.url.replace(/^https?:\/\//, "").replace(/\/$/, "")
  : ""

export const filledOpeningHours = siteConfig.openingHours.filter(({ hours }) => isFilled(hours))
