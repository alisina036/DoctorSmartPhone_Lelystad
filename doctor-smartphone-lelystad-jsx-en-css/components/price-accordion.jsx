"use client"

import { Fragment, useState } from "react"
import { Minus, Plus } from "lucide-react"
import { telHref } from "@/config/siteConfig"
import { groupByCategory } from "@/lib/repair-categories"

const euro = new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR" })

/** Prijslijst per toestel. De tabel wordt pas opgebouwd bij het uitklappen, zodat grote merken licht blijven. */
export default function PriceAccordion({ device }) {
  const [opened, setOpened] = useState(false)
  const rows = device.rows.some((row) => /diagnose/i.test(row.name))
    ? device.rows
    : [{ name: "Gratis diagnose", price: 0 }, ...device.rows]

  return (
    <details
      className="group rounded-xl border bg-white open:border-brand-light"
      onToggle={(event) => event.currentTarget.open && setOpened(true)}
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-xl px-5 py-4 font-semibold hover:bg-brand-tint [&::-webkit-details-marker]:hidden">
        {device.name}
        <Plus aria-hidden="true" className="w-5 h-5 shrink-0 text-primary group-open:hidden" />
        <Minus aria-hidden="true" className="hidden w-5 h-5 shrink-0 text-primary group-open:block" />
      </summary>
      {opened && (
        <div className="border-t px-5 py-2">
          <table className="w-full text-sm">
            <caption className="sr-only">Prijzen voor {device.name}</caption>
            <thead className="sr-only">
              <tr>
                <th scope="col">Reparatie</th>
                <th scope="col">Prijs</th>
              </tr>
            </thead>
            <tbody>
              {groupByCategory(rows).map((category) => (
                <Fragment key={category.id}>
                  <tr>
                    <th colSpan={2} scope="colgroup" className="pt-5 pb-2 text-left text-xs font-bold uppercase tracking-wide text-primary">
                      {category.label}
                    </th>
                  </tr>
                  {category.items.map((row) => (
                    <PriceRow
                      key={row.name}
                      name={row.name}
                      value={row.price > 0 ? euro.format(row.price) : /diagnose/i.test(row.name) ? "Gratis" : null}
                    />
                  ))}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </details>
  )
}

function PriceRow({ name, value }) {
  return (
    <tr className="border-b last:border-b-0">
      <th scope="row" className="py-3 pr-4 text-left font-normal">
        {name}
      </th>
      <td className="py-2 text-right font-semibold text-primary">
        {value ?? (
          <a
            href={telHref}
            className="inline-block rounded-lg border border-brand-light bg-brand-tint px-3 py-1.5 text-xs text-primary-dark hover:bg-primary hover:text-white"
          >
            Bel ons voor de scherpste prijs
          </a>
        )}
      </td>
    </tr>
  )
}
