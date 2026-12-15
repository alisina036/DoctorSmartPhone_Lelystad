"use client"

export default function AdminHeader({ title, count, isPending }) {
  return (
    <div className="mb-6 rounded-xl border bg-white p-5 sm:p-6">
      <h1 className="mb-1 text-2xl font-bold sm:text-3xl">Admin Dashboard</h1>
      <p className="text-gray-600">{title}: {count}</p>
      {isPending && <div className="mt-2 text-sm text-gray-500">Bezig...</div>}
    </div>
  )
}
