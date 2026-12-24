"use client"

import { Fragment, useState } from "react"
import { Minus, Plus } from "lucide-react"
import ContactActions from "@/components/contact-actions"
import { groupByCategory } from "@/lib/repair-categories"
import { isDiagnose, priceKind, repairOptions, repairTitle, warrantyLabel } from "@/lib/repair-display"

const euro = new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR" })

/** Prijslijst per toestel. De tabel wordt pas opgebouwd bij het uitklappen, zodat grote merken licht blijven. */
export default function PriceAccordion({ device }) {
  const [opened, setOpened] = useState(false)
  const hasRows = device.rows.length > 0
  const withOptions = device.rows.map((row) => ({ ...row, options: repairOptions(row) }))
  const rows = device.rows.some((row) => isDiagnose(row.name))
    ? withOptions
    : [{ name: "Gratis diagnose", options: [{ name: "", price: 0, onRequest: false, warrantyMonths: null }] }, ...withOptions]

  return (
    <details
      className="smooth-details group rounded-xl border bg-white transition-colors open:border-brand-light"
      onToggle={(event) => event.currentTarget.open && setOpened(true)}
    >
      {/* Bij het klikken al opbouwen, zodat de hoogte meteen klopt voor de overgang. */}
      <summary onClick={() => setOpened(true)} className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-xl px-5 py-4 font-semibold hover:bg-brand-tint [&::-webkit-details-marker]:hidden">
        {device.name}
        <Plus aria-hidden="true" className="w-5 h-5 shrink-0 text-primary group-open:hidden" />
        <Minus aria-hidden="true" className="hidden w-5 h-5 shrink-0 text-primary group-open:block" />
      </summary>
      {opened && (
        <div className="border-t px-5 py-2">
          {!hasRows && (
            <div className="space-y-3 py-4">
              <p className="text-sm text-muted-foreground">
                Voor de {device.name} maken we graag een prijs op maat. Gratis diagnose is altijd inbegrepen.
              </p>
              <ContactActions quote={{ device: device.name }} message={`Hallo, ik wil graag een prijs voor een reparatie aan mijn ${device.name}.`} />
            </div>
          )}
          {hasRows && (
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
                      <PriceRow key={row.name} row={row} device={device} />
                    ))}
                  </Fragment>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </details>
  )
}

function PriceValue({ option, repairName, device }) {
  const kind = priceKind(option, repairName)
  if (kind === "price") return <span className="font-semibold text-primary">{euro.format(option.price)}</span>
  if (kind === "free") return <span className="font-semibold text-primary">Gratis</span>
  return (
    <span className="inline-flex flex-col items-end gap-1.5">
      <span className="text-xs font-semibold text-muted-foreground">Op aanvraag</span>
      <ContactActions compact quote={{ device: device.name, repair: `${repairTitle(repairName)}${option.name ? ` (${option.name})` : ""}` }} message={`Hallo, ik wil graag een prijs voor ${repairName}${option.name ? ` (${option.name})` : ""} van mijn ${device.name}.`} />
    </span>
  )
}

function PriceRow({ row, device }) {
  const multiple = row.options.length > 1
  return (
    <tr className="border-b last:border-b-0 align-top">
      <th scope="row" className="py-3 pr-4 text-left font-normal">
        {repairTitle(row.name)}
        {!multiple && warrantyLabel(row.options[0].warrantyMonths) && (
          <span className="block text-xs text-muted-foreground">{warrantyLabel(row.options[0].warrantyMonths)}</span>
        )}
      </th>
      <td className="py-2 text-right">
        {!multiple && <PriceValue option={row.options[0]} repairName={row.name} device={device} />}
        {multiple && (
          <ul className="space-y-2">
            {row.options.map((option) => (
              <li key={option.name} className="flex items-start justify-end gap-4">
                <span className="text-left">
                  <span className="block">{option.name}</span>
                  {warrantyLabel(option.warrantyMonths) && <span className="block text-xs text-muted-foreground">{warrantyLabel(option.warrantyMonths)}</span>}
                </span>
                <span className="min-w-[5.5rem]">
                  <PriceValue option={option} repairName={row.name} device={device} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </td>
    </tr>
  )
}
