// In de database staan de reparatie-iconen als adres op de eigen website
// (…/img/repairs/<nr>.svg). Dezelfde bestanden staan in public/reparatie-icons/, dus die
// gebruiken we: zo werken de iconen ook als het domein of het certificaat niet klopt.
// Andere adressen (zelf ingevuld in het beheer) blijven ongewijzigd.
const OWN_ICON = /^https?:\/\/(?:www\.)?doctorsmartphone-?lelystad\.nl\/img\/repairs\/(\d+)\.svg$/i

export const repairIcon = (url) => (url ? url.replace(OWN_ICON, "/reparatie-icons/$1.svg") : url)
