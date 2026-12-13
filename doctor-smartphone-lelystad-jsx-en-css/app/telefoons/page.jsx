import DeviceOverview from "@/components/device-overview"

export const dynamic = "force-dynamic"
export const metadata = { title: "Telefoons" }

export default function Page() {
  return <DeviceOverview type="phone" title="Telefoon reparatie" />
}
