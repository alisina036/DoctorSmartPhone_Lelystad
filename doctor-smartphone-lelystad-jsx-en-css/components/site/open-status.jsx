"use client"

import { useEffect, useState } from "react"
import StatusMark from "@/components/reactbits/StatusMark"
import { siteConfig } from "@/config/siteConfig"

const DAYS = ["Zondag", "Maandag", "Dinsdag", "Woensdag", "Donderdag", "Vrijdag", "Zaterdag"]

/** "Nu open tot 18:00" of "Nu gesloten", volgens de openingstijden in siteConfig (Nederlandse tijd, zonder feestdagen). */
function currentStatus(now = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("nl-NL", { timeZone: "Europe/Amsterdam", weekday: "long", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  )
  const day = DAYS.find((d) => d.toLowerCase() === parts.weekday)
  const hours = siteConfig.openingHours.find((o) => o.day === day)?.hours || ""
  const match = hours.match(/(\d{1,2}):(\d{2})\D+(\d{1,2}):(\d{2})/)
  if (!match) return { open: false }
  const [, h1, m1, h2, m2] = match.map(Number)
  const minutes = Number(parts.hour) * 60 + Number(parts.minute)
  const open = minutes >= h1 * 60 + m1 && minutes < h2 * 60 + m2
  return { open, until: `${match[3]}:${match[4]}` }
}

export default function OpenStatus({ className = "" }) {
  const [status, setStatus] = useState(null) // pas in de browser: de server kent het moment van kijken niet

  useEffect(() => {
    const update = () => setStatus(currentStatus())
    update()
    const timer = setInterval(update, 60_000)
    return () => clearInterval(timer)
  }, [])

  return (
    <p className={`flex min-h-6 items-center justify-center font-semibold ${className}`}>
      {status && (
        <StatusMark
          status={status.open ? "done" : "pending"}
          label={status.open ? `Nu open, tot ${status.until}` : "Nu gesloten"}
          strike={false}
          size={20}
          fontSize={15}
        />
      )}
    </p>
  )
}
