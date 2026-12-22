export const dynamic = "force-dynamic"

import Link from "next/link"
import { PowerOff } from "lucide-react"
import { requireAdmin } from "@/lib/require-admin"
import { moduleByKey } from "@/lib/module-registry"

export const metadata = { title: "Module uitgeschakeld" }

export default async function ModuleDisabledPage({ searchParams }) {
  await requireAdmin()
  const m = moduleByKey(String((await searchParams)?.module || ""))
  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center">
      <span className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <PowerOff className="h-7 w-7" aria-hidden="true" />
      </span>
      <h1 className="mb-2 text-2xl font-bold">{m ? `${m.label} staat uit` : "Deze module staat uit"}</h1>
      <p className="mb-8 text-muted-foreground">Deze onderdelen zijn tijdelijk uitgeschakeld. Een beheerder met extra rechten kan ze weer aanzetten.</p>
      <Link href="/admin" className="inline-flex h-11 items-center rounded-lg bg-primary px-5 font-semibold text-primary-foreground transition-colors hover:bg-primary-dark">
        Terug naar het dashboard
      </Link>
    </div>
  )
}
