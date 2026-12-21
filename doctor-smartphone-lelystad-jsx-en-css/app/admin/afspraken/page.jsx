export const dynamic = "force-dynamic"

import connectDB from "@/lib/mongodb"
import { Appointment, ensureAppointmentIndexes } from "@/lib/models/Appointment"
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

  // Indexen worden één keer per serverproces gecontroleerd, niet bij elke paginaweergave.
  await ensureAppointmentIndexes()

  const appointments = await Appointment.find({}).sort({ createdAt: -1 }).lean()
  const initialAppointments = JSON.parse(JSON.stringify(appointments))

  return <AppointmentsAdminPage initialAppointments={initialAppointments} />
}
