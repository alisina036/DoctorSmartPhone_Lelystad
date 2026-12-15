/** Verdeelt reparaties op naam over vaste categorieën; onbekende namen vallen onder "Overige". */
export const repairCategories = [
  { id: "scherm", label: "Scherm & Achterkant", match: /scherm|achterkant|behuizing|diagnose|onderzoek|touchscreen|display|lcd|glas|frame/i },
  { id: "batterij", label: "Batterij & Opladen", match: /batterij|accu|oplaad|laad|draadloos/i },
  { id: "camera", label: "Camera & Audio", match: /camera|flitser|luidspreker|speaker|microfoon|audio/i },
  { id: "overig", label: "Knoppen & Overige reparaties", match: /./ },
]

export function groupByCategory(items) {
  const groups = repairCategories.map((category) => ({ ...category, items: [] }))
  for (const item of items) groups[repairCategories.findIndex((c) => c.match.test(item.name))].items.push(item)
  return groups.filter((group) => group.items.length > 0)
}
