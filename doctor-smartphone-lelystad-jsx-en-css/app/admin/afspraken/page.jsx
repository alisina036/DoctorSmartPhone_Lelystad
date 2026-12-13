export const dynamic = "force-dynamic"

import connectDB from "@/lib/mongodb"
import { Appointment } from "@/lib/models/Appointment"
import AppointmentsAdminPage from "@/components/admin/appointments-admin-page"
import { hasDatabase } from '@/lib/database'
import { requireAdmin } from "@/lib/require-admin"

export const metadata = {
  title: "Admin Afspraken",
}

export default async function AdminAppointmentsPage() {
  await requireAdmin()

  if (!hasDatabase()) return <AppointmentsAdminPage initialAppointments={[]} />

  await connectDB()

  // Ensure indexes exist (best-effort)
  try {
    await Appointment.createIndexes()
  } catch {
    // ignore
  }

  const appointments = await Appointment.find({}).sort({ createdAt: -1 }).lean()
  const initialAppointments = JSON.parse(JSON.stringify(appointments))

  return <AppointmentsAdminPage initialAppointments={initialAppointments} />
}
