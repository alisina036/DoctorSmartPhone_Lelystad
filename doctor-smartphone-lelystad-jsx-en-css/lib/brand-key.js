/**
 * Vaste sleutel voor merkregels. Een ouder merk in de database heeft als id "samsung A Serie"
 * (met spaties en hoofdletters); dat moet hetzelfde behandeld worden als "samsung-a-serie".
 */
export const brandKey = (id) => String(id ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "-")
