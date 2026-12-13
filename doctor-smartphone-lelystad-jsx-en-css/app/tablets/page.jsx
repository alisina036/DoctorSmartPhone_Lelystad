import DeviceOverview from "@/components/device-overview"

export const dynamic = "force-dynamic"
export const metadata = { title: "Tablets" }

export default function Page() {
  return <DeviceOverview type="tablet" title="Tablet reparatie" />
}
