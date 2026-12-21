export const dynamic = 'force-dynamic'
import { Lock, Trash2, Save, Plus, Wrench, X, Edit2, ChevronUp, ChevronDown } from 'lucide-react'
import { cookies } from 'next/headers'
import connectDB from '@/lib/mongodb'
import { Brand } from '@/lib/models/Brand'
import { Device } from '@/lib/models/Device'
import { Repair } from '@/lib/models/Repair'
import { RepairType } from '@/lib/models/RepairType'
import { vitrineTypes } from '@/lib/vitrine-data'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import FormSelect from '@/components/admin/form-select'
import DeviceImage from '@/components/device-image'
import DeviceAccordion from '@/components/admin/device-accordion'
import Link from 'next/link'
import AdminNav from '@/components/admin/admin-nav'
import AdminHeader from '@/components/admin/admin-header'
import { Fragment } from 'react'
import { addBrand, deleteBrand, addDevice, deleteDevice, addRepair, deleteRepair, updateRepairPrice, ensureStandardRepairs, addRepairType, updateRepairType, deleteRepairType, reorderItem, saveOrderSequence, updateBrand, updateDevice, addScreenQuality, toggleScreenQuality, updateScreenQualityPrice, deleteScreenQuality, saveDeviceOrderByBrand, syncRepairsToAllDevices } from './actions'
import { getAdminSessionCookieName, verifyAdminSessionToken } from '@/lib/admin-session'
import { hasDatabase, DEMO_MESSAGE } from '@/lib/database'
import { mockBrands, mockDevices, mockRepairs, mockRepairTypes } from '@/lib/mock-data'
import BrandLogo from '@/components/brand-logo'
import { repairIcon } from '@/lib/repair-icon'

export const metadata = {
  title: 'Admin',
}

export default async function AdminPage({ searchParams }) {
  const params = await searchParams

  const cookieStore = await cookies()
  const sessionToken = cookieStore.get(getAdminSessionCookieName())?.value
  const isAuthenticated = verifyAdminSessionToken(sessionToken)
  const showLoginError = params?.error === '1'

  let brands = []
  let devices = []
  let repairs = [] // alleen gevuld in demo-modus
  let repairCount = 0
  let repairTypes = []
  let dbError = false
  let pricedCounts = null

  if (isAuthenticated && !hasDatabase()) {
    brands = mockBrands
    devices = mockDevices
    repairs = mockRepairs
    repairCount = mockRepairs.length
    repairTypes = mockRepairTypes
  } else if (isAuthenticated) {
    try {
      await connectDB()
      // Tegelijk ophalen scheelt drie keer heen en weer naar de database; de prijstelling start meteen mee.
      pricedCounts = (params?.tab || 'merken') === 'toestellen'
        ? Repair.aggregate([
          { $match: { $or: [{ price: { $gt: 0 } }, { onRequest: true }, { 'qualities.price': { $gt: 0 } }, { 'screenQualities.price': { $gt: 0 } }] } },
          { $match: { name: { $ne: 'Onderzoek' } } },
          { $group: { _id: '$deviceId', n: { $sum: 1 } } },
          ]).catch(() => null)
        : null
      ;[brands, devices, repairCount, repairTypes] = await Promise.all([
        Brand.find().lean(),
        Device.find().select('id name brandId type imageUrl order typeOrder').lean(),
        Repair.estimatedDocumentCount(),
        RepairType.find().lean(),
      ])

      brands = JSON.parse(JSON.stringify(brands))
      devices = JSON.parse(JSON.stringify(devices))
      repairTypes = JSON.parse(JSON.stringify(repairTypes))
    } catch (error) {
      console.error('Database verbinding mislukt in AdminPage:', error)
      dbError = true
      brands = []
      devices = []
      repairs = []
      repairTypes = []
    }
  }

  const activeTab = params?.tab || 'merken'

  // Per toestel het aantal reparaties met een prijs, voor de badge "12/29" in het toestellenoverzicht.
  let pricedByDevice = {}
  if (isAuthenticated && hasDatabase() && !dbError && activeTab === 'toestellen' && pricedCounts) {
    try {
      const counts = (await pricedCounts) || []
      pricedByDevice = Object.fromEntries(counts.map((c) => [c._id, c.n]))
    } catch (error) {
      console.error('Telling ingevulde prijzen mislukt:', error)
    }
  }
  const editingBrandId = params?.editBrand
  const editingDeviceInfoId = params?.editDeviceInfo
  const editingRepairTypeId = params?.editRepairType
  const sortBrands = params?.sortBrands || 'order'
  const sortDevices = params?.sortDevices || 'order'
  const sortRepairTypes = params?.sortRepairTypes || 'order'

  let editingBrand = null
  let editingDeviceInfo = null
  let editingRepairType = null

  if (isAuthenticated && editingRepairTypeId) {
    editingRepairType = repairTypes.find(t => t.id === editingRepairTypeId)
  }

  if (isAuthenticated && editingBrandId) {
    editingBrand = brands.find(b => b.id === editingBrandId) || null
  }

  if (isAuthenticated && editingDeviceInfoId) {
    editingDeviceInfo = devices.find(d => d.id === editingDeviceInfoId) || null
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center px-4">
        <div className="bg-white border rounded-xl p-8 w-full max-w-md">
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 bg-primary rounded-lg flex items-center justify-center">
              <Lock className="w-8 h-8 text-white" />
            </div>
          </div>
          <h1 className="text-2xl font-bold text-center mb-6">Admin Login</h1>

          {showLoginError && (
            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg mb-6 text-sm">
              Verkeerde inloggegevens. Probeer het opnieuw.
            </div>
          )}

          <form action="/api/admin/login" method="post" className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">E-mail</label>
              <input
                type="email"
                name="email"
                required
                className="w-full px-4 py-3 border rounded-lg"
                autoComplete="username"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Wachtwoord</label>
              <input
                type="password"
                name="password"
                required
                className="w-full px-4 py-3 border rounded-lg"
                placeholder="••••••••"
              />
            </div>

            <input type="hidden" name="redirect" value="/admin" />

            <button
              type="submit"
              className="w-full bg-primary text-white py-3 rounded-lg hover:bg-primary-dark font-medium"
            >
              Inloggen
            </button>
          </form>
        </div>
      </div>
    )
  }

  // Sorting helpers and application
  const collator = new Intl.Collator('nl', { sensitivity: 'base' })
  const applySort = (arr, mode) => {
    if (!Array.isArray(arr)) return arr
    const out = [...arr]
    switch (mode) {
      case 'name-asc':
        out.sort((a, b) => collator.compare(a.name, b.name))
        break
      case 'name-desc':
        out.sort((a, b) => collator.compare(b.name, a.name))
        break
      case 'order':
      default:
        // For devices, group by brand then order then name
        if (out.length && out[0]?.brandId !== undefined) {
          const brandName = (x) => (brands.find(b => b.id === x.brandId)?.name || x.brandId)
          out.sort((a, b) => (
            collator.compare(brandName(a), brandName(b)) ||
            ((a.order ?? 0) - (b.order ?? 0)) ||
            collator.compare(a.name, b.name)
          ))
        } else {
          out.sort((a, b) => ((a.order ?? 0) - (b.order ?? 0)) || collator.compare(a.name, b.name))
        }
        break
    }
    return out
  }

  // Brands are rendered per Type-group below; keep the raw list and sort per group.
  repairTypes = applySort(repairTypes, sortRepairTypes)

  const brandTypeOptions = vitrineTypes.map((t) => ({ value: t, label: t }))
  const deviceTypeOptions = [
    { value: 'phone', label: 'Telefoon' },
    { value: 'tablet', label: 'Tablet' },
    { value: 'laptop', label: 'Laptop' },
  ]
  const TYPE_NONE = '__none__'
  const sortByOrderThenName = (arr) => {
    const out = [...arr]
    out.sort((a, b) => ((a.order ?? 0) - (b.order ?? 0)) || collator.compare(a.name, b.name))
    return out
  }
  const sortByOrderFieldThenName = (arr, field = 'order') => {
    const out = [...arr]
    out.sort((a, b) => ((a?.[field] ?? 0) - (b?.[field] ?? 0)) || collator.compare(a.name, b.name))
    return out
  }
  const sortByNameAsc = (arr) => {
    const out = [...arr]
    out.sort((a, b) => collator.compare(a.name, b.name))
    return out
  }
  const sortByNameDesc = (arr) => {
    const out = [...arr]
    out.sort((a, b) => collator.compare(b.name, a.name))
    return out
  }

  const sortDevicesByMode = (arr, mode, field = 'order') => {
    if (!Array.isArray(arr)) return []
    switch (mode) {
      case 'name-asc':
        return sortByNameAsc(arr)
      case 'name-desc':
        return sortByNameDesc(arr)
      case 'order':
      default:
        return sortByOrderFieldThenName(arr, field)
    }
  }

  const brandLookup = new Map(brands.map(b => [b.id, b]))
  const unknownBrandIds = Array.from(new Set(devices.map(d => d.brandId).filter(id => !brandLookup.has(id)))).sort()
  const devicesByBrand = [
    ...brands.map((brand) => ({
      key: brand.id,
      label: brand.name,
      devices: sortDevicesByMode(devices.filter(d => d.brandId === brand.id), sortDevices, 'order')
    })),
    ...unknownBrandIds.map((brandId) => ({
      key: brandId,
      label: brandId,
      devices: sortDevicesByMode(devices.filter(d => d.brandId === brandId), sortDevices, 'order')
    }))
  ]
  const orderedDeviceIdsByBrand = devicesByBrand.flatMap(g => g.devices.map(d => d.id))
  const orderedDeviceIdsByBrandAsc = [...devices].sort((a, b) => {
    const ba = brandLookup.get(a.brandId)?.name || a.brandId
    const bb = brandLookup.get(b.brandId)?.name || b.brandId
    return collator.compare(ba, bb) || collator.compare(a.name, b.name)
  }).map(d => d.id)
  const orderedDeviceIdsByBrandDesc = [...devices].sort((a, b) => {
    const ba = brandLookup.get(a.brandId)?.name || a.brandId
    const bb = brandLookup.get(b.brandId)?.name || b.brandId
    return collator.compare(bb, ba) || collator.compare(b.name, a.name)
  }).map(d => d.id)

  const isScreenRepairName = (name) => name === 'Beeldscherm en glas' || name === 'Scherm vervangen'

  return (
    <div className="min-h-screen bg-gray-100 py-8">
      <div className="max-w-7xl mx-auto px-4">
        <AdminHeader 
          title={`Database: ${brands.length} merken, ${devices.length} toestellen, ${repairCount} reparaties`}
          count=""
          isPending={false}
        />
        {dbError && (
          <div className="mb-6 text-sm bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl">
            Kan geen verbinding maken met MongoDB. Controleer Atlas IP whitelist of je MONGODB_URI.
          </div>
        )}

        {!hasDatabase() && (
          <div className="mb-6 text-sm bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-xl">
            {DEMO_MESSAGE}
          </div>
        )}

        <AdminNav />

        <div className="bg-white border rounded-xl mb-6 p-6">
          {activeTab === 'merken' && (
              <div className="space-y-6">
                <div className="bg-gray-50 p-4 rounded-lg border">
                  <h3 className="font-bold mb-4 flex items-center gap-2">
                    <Plus className="w-4 h-4" /> Nieuw Merk Toevoegen
                  </h3>
                  <form action={addBrand} className="grid grid-cols-4 gap-4 items-end">
                    <div className="flex-1">
                      <label className="block text-sm font-medium mb-1">Naam</label>
                      <Input type="text" name="name" required placeholder="Bijv. Samsung" />
                    </div>
                    <div className="flex-1">
                      <label className="block text-sm font-medium mb-1">Afbeelding URL</label>
                      <Input type="url" name="imageUrl" placeholder="https://..." />
                    </div>
                    <div className="flex-1">
                      <label className="block text-sm font-medium mb-1">Type</label>
                      <FormSelect name="sectionId" placeholder="Kies type" options={brandTypeOptions} />
                    </div>
                    <div>
                      <Button type="submit" className="bg-primary hover:bg-primary-dark text-white">Toevoegen</Button>
                    </div>
                  </form>
                </div>

                {[{ key: TYPE_NONE, title: 'Zonder type' }, ...vitrineTypes.map((t) => ({ key: t, title: t }))].map((group) => {
                  const inGroup = group.key === TYPE_NONE
                    ? brands.filter((b) => !b.sectionId)
                    : brands.filter((b) => b.sectionId === group.key)

                  const byOrder = sortByOrderThenName(inGroup)
                  const byNameAsc = sortByNameAsc(inGroup)
                  const byNameDesc = sortByNameDesc(inGroup)

                  return (
                    <div key={group.key} className="bg-white border rounded-xl p-6">
                      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                        <h3 className="text-lg font-bold">{group.title}</h3>
                        <div className="flex flex-wrap items-center gap-2 text-sm">
                          <form action={saveOrderSequence} className="inline-flex">
                            <input type="hidden" name="entity" value="brand" />
                            <input type="hidden" name="scopeKey" value="sectionId" />
                            <input type="hidden" name="scopeValue" value={group.key} />
                            <input type="hidden" name="ordered" value={byNameAsc.map((b) => b.id).join(',')} />
                            <input type="hidden" name="redirectTo" value={`/admin?tab=merken`} />
                            <Button type="submit" className="bg-gray-100 text-gray-800 hover:bg-gray-200 text-sm px-2 py-1">A–Z toepassen</Button>
                          </form>
                          <form action={saveOrderSequence} className="inline-flex">
                            <input type="hidden" name="entity" value="brand" />
                            <input type="hidden" name="scopeKey" value="sectionId" />
                            <input type="hidden" name="scopeValue" value={group.key} />
                            <input type="hidden" name="ordered" value={byNameDesc.map((b) => b.id).join(',')} />
                            <input type="hidden" name="redirectTo" value={`/admin?tab=merken`} />
                            <Button type="submit" className="bg-gray-100 text-gray-800 hover:bg-gray-200 text-sm px-2 py-1">Z–A toepassen</Button>
                          </form>
                          <form action={saveOrderSequence} className="inline-flex ml-2">
                            <input type="hidden" name="entity" value="brand" />
                            <input type="hidden" name="scopeKey" value="sectionId" />
                            <input type="hidden" name="scopeValue" value={group.key} />
                            <input type="hidden" name="ordered" value={byOrder.map((b) => b.id).join(',')} />
                            <input type="hidden" name="redirectTo" value={`/admin?tab=merken`} />
                            <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white text-sm px-2 py-1">Opslaan volgorde</Button>
                          </form>
                        </div>
                      </div>

                      {byOrder.length === 0 ? (
                        <div className="text-sm text-gray-600">Geen merken in dit type.</div>
                      ) : (
                        <div className="overflow-auto">
                          <table className="w-full text-sm">
                            <thead>
                              <tr className="border-b">
                                <th className="text-left py-2">Afbeelding</th>
                                <th className="text-left py-2">Naam</th>
                                <th className="text-left py-2">Type</th>
                                <th className="text-left py-2">ID</th>
                                <th className="text-left py-2">Volgorde</th>
                                <th className="text-right py-2">Acties</th>
                              </tr>
                            </thead>
                            <tbody>
                              {byOrder.map((brand) => (
                                <tr key={brand._id} className="border-b last:border-b-0">
                                  <td className="py-2">
                                    <BrandLogo brand={brand} className="h-7 w-16" />
                                  </td>
                                  <td className="py-2 font-medium">{brand.name}</td>
                                  <td className="py-2">
                                    <form action={updateBrand} className="flex items-center gap-2">
                                      <input type="hidden" name="id" value={brand.id} />
                                      <input type="hidden" name="redirectTo" value={`/admin?tab=merken`} />
                                      <FormSelect name="sectionId" placeholder="Kies type" options={brandTypeOptions} defaultValue={brand.sectionId || ''} />
                                      <Button type="submit" className="bg-primary hover:bg-primary-dark text-white text-xs px-2 py-1">Opslaan</Button>
                                    </form>
                                  </td>
                                  <td className="py-2 text-gray-500">{brand.id}</td>
                                  <td className="py-2">
                                    <div className="flex items-center gap-1">
                                      <form action={reorderItem} className="inline-block">
                                        <input type="hidden" name="entity" value="brand" />
                                        <input type="hidden" name="id" value={brand.id} />
                                        <input type="hidden" name="direction" value="up" />
                                        <input type="hidden" name="scopeKey" value="sectionId" />
                                        <input type="hidden" name="scopeValue" value={group.key} />
                                        <input type="hidden" name="redirectTo" value={`/admin?tab=merken`} />
                                        <button type="submit" className="p-1 rounded hover:bg-gray-100" title="Omhoog">
                                          <ChevronUp className="w-4 h-4" />
                                        </button>
                                      </form>
                                      <form action={reorderItem} className="inline-block">
                                        <input type="hidden" name="entity" value="brand" />
                                        <input type="hidden" name="id" value={brand.id} />
                                        <input type="hidden" name="direction" value="down" />
                                        <input type="hidden" name="scopeKey" value="sectionId" />
                                        <input type="hidden" name="scopeValue" value={group.key} />
                                        <input type="hidden" name="redirectTo" value={`/admin?tab=merken`} />
                                        <button type="submit" className="p-1 rounded hover:bg-gray-100" title="Omlaag">
                                          <ChevronDown className="w-4 h-4" />
                                        </button>
                                      </form>
                                    </div>
                                  </td>
                                  <td className="py-2 text-right align-middle">
                                    <div className="flex items-center justify-end gap-2">
                                      <a
                                        href={`/admin?tab=merken&editBrand=${brand.id}`}
                                        className="text-primary hover:text-primary-dark p-1"
                                        title="Bewerken"
                                      >
                                        <Edit2 className="w-4 h-4" />
                                      </a>
                                      <form action={deleteBrand} className="inline-block">
                                        <input type="hidden" name="id" value={brand.id} />
                                        <button type="submit" className="text-red-500 hover:text-red-700 p-1 rounded" title="Verwijderen" aria-label="Verwijderen">
                                          <Trash2 className="w-4 h-4" />
                                        </button>
                                      </form>
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )
                })}

              </div>
            )}

            {activeTab === 'toestellen' && (
              <div className="space-y-8">
                <div className="bg-gray-50 p-4 rounded-lg border">
                  <h3 className="font-bold mb-4 flex items-center gap-2">
                    <Plus className="w-4 h-4" /> Nieuw Toestel Toevoegen
                  </h3>
                  <form action={addDevice} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                    <div>
                      <label className="block text-sm font-medium mb-1">Naam</label>
                      <Input type="text" name="name" required placeholder="Bijv. Galaxy S23" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Merk</label>
                      <FormSelect 
                        name="brandId" 
                        placeholder="Kies merk..." 
                        options={brands.map(b => ({ value: b.id, label: b.name }))} 
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Type</label>
                      <FormSelect 
                        name="type" 
                        defaultValue={editingDeviceInfo ? editingDeviceInfo.type : ''}
                        placeholder="Kies type..." 
                        options={deviceTypeOptions} 
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Afbeelding URL</label>
                      <Input type="url" name="imageUrl" placeholder="https://..." />
                    </div>
                    <div className="col-span-full">
                      <Button type="submit" className="bg-primary hover:bg-primary-dark text-white w-full h-auto whitespace-normal">
                        Toevoegen & Standaard Reparaties Genereren
                      </Button>
                    </div>
                  </form>
                </div>

                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold">Toestellen per merk</h3>
                      <p className="text-sm text-gray-600">Elke merk-sectie heeft een eigen volgorde.</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <Button asChild className={`${sortDevices === 'order' ? 'bg-primary text-white' : 'bg-gray-100 text-gray-800 hover:bg-gray-200'} text-sm px-2 py-1`}>
                        <a href={`/admin?tab=toestellen&sortDevices=order`}>Handmatig</a>
                      </Button>
                      <form action={saveOrderSequence} className="inline-flex">
                        <input type="hidden" name="entity" value="device" />
                        <input type="hidden" name="ordered" value={orderedDeviceIdsByBrandAsc.join(',')} />
                        <input type="hidden" name="redirectTo" value={`/admin?tab=toestellen&sortDevices=order`} />
                        <Button type="submit" className="bg-gray-100 text-gray-800 hover:bg-gray-200 text-sm px-2 py-1">A–Z toepassen</Button>
                      </form>
                      <form action={saveOrderSequence} className="inline-flex">
                        <input type="hidden" name="entity" value="device" />
                        <input type="hidden" name="ordered" value={orderedDeviceIdsByBrandDesc.join(',')} />
                        <input type="hidden" name="redirectTo" value={`/admin?tab=toestellen&sortDevices=order`} />
                        <Button type="submit" className="bg-gray-100 text-gray-800 hover:bg-gray-200 text-sm px-2 py-1">Z–A toepassen</Button>
                      </form>
                      <form action={saveDeviceOrderByBrand} className="inline-flex ml-2">
                        <input type="hidden" name="ordered" value={orderedDeviceIdsByBrand.join(',')} />
                        <input type="hidden" name="redirectTo" value={`/admin?tab=toestellen&sortDevices=order`} />
                        <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white text-sm px-2 py-1">Opslaan huidige volgorde</Button>
                      </form>
                    </div>
                  </div>

                  <DeviceAccordion
                    repairTypes={repairTypes.map(({ id, name, imageUrl, order }) => ({ id, name, imageUrl, order }))}
                    pricedByDevice={pricedByDevice}
                    groups={[...devicesByBrand]
                      .sort((a, b) => (brandLookup.get(a.key)?.order ?? 999) - (brandLookup.get(b.key)?.order ?? 999))
                      .map((group) => ({
                        key: group.key,
                        brand: { id: group.key, name: group.label, imageUrl: brandLookup.get(group.key)?.imageUrl },
                        label: group.key.startsWith('apple') ? `Apple ${group.label}` : group.label,
                        tablet: brandLookup.get(group.key)?.sectionId === 'iPad/Tablet',
                        devices: group.devices.map(({ id, name, type, brandId, imageUrl }) => ({ id, name, type, brandId, imageUrl })),
                      }))}
                  />
                </div>

                
              </div>
            )}

            {activeTab === 'reparaties' && (
              <div className="space-y-6">
                <div className="bg-brand-tint p-4 rounded-lg border border-primary/30 mb-6">
                  <h3 className="font-bold mb-2 text-foreground">ℹ️ Reparatie Types Beheren</h3>
                  <p className="text-sm text-primary">
                    Hier beheer je de standaard reparaties (zoals "Scherm vervangen"). 
                    Als je hier een type toevoegt, wordt deze automatisch toegevoegd aan <strong>alle bestaande toestellen</strong>.
                    Als je een naam wijzigt, wordt dit aangepast voor alle toestellen.
                  </p>
                </div>

                <div className="bg-gray-50 p-4 rounded-lg border">
                  <h3 className="font-bold mb-4 flex items-center gap-2">
                    <Plus className="w-4 h-4" /> Nieuw Reparatie Type Toevoegen
                  </h3>
                  <form action={addRepairType} className="flex flex-col gap-4 sm:flex-row sm:items-end">
                    <div className="flex-1">
                      <label className="block text-sm font-medium mb-1">Naam</label>
                      <Input type="text" name="name" required placeholder="Bijv. Achterkant vervangen" />
                    </div>
                    <div className="flex-1">
                      <label className="block text-sm font-medium mb-1">Afbeelding URL (Optioneel)</label>
                      <Input type="url" name="imageUrl" placeholder="https://..." />
                    </div>
                    <div className="flex-1">
                      <label className="block text-sm font-medium mb-1">Garantie (maanden)</label>
                      <Input type="number" name="warrantyMonths" min="0" placeholder="Bijv. 3" />
                    </div>
                    <div className="flex-1">
                      <label className="block text-sm font-medium mb-1">Garantie tekst (optioneel)</label>
                      <Input type="text" name="warrantyText" placeholder="Bijv. 3 maanden garantie op reparatie" />
                    </div>
                    <Button type="submit" className="h-auto w-full whitespace-normal bg-primary py-2 text-white hover:bg-primary-dark sm:w-auto">Toevoegen aan Alle Toestellen</Button>
                  </form>
                  <div className="mt-4">
                    <form action={syncRepairsToAllDevices} className="flex items-center gap-2">
                      <input type="hidden" name="redirectTo" value={`/admin?tab=reparaties`} />
                      <Button type="submit" className="h-auto w-full whitespace-normal bg-emerald-600 py-2 text-white hover:bg-emerald-700 sm:w-auto">Synchroniseer reparaties met alle toestellen</Button>
                    </form>
                  </div>
                </div>

                  <div className="flex items-center justify-between mb-3">
                    <div className="text-sm text-gray-600">Sorteren (eenmalig toepassen):</div>
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <Button asChild className={`${sortRepairTypes === 'order' ? 'bg-primary text-white' : 'bg-gray-100 text-gray-800 hover:bg-gray-200'} text-sm px-2 py-1`}>
                        <a href={`/admin?tab=reparaties&sortRepairTypes=order`}>Handmatig</a>
                      </Button>
                      <form action={saveOrderSequence} className="inline-flex">
                        <input type="hidden" name="entity" value="repairType" />
                        <input type="hidden" name="ordered" value={[...repairTypes].sort((a,b)=>new Intl.Collator('nl',{sensitivity:'base'}).compare(a.name,b.name)).map(t=>t.id).join(',')} />
                        <input type="hidden" name="redirectTo" value={`/admin?tab=reparaties&sortRepairTypes=order`} />
                        <Button type="submit" className="bg-gray-100 text-gray-800 hover:bg-gray-200 text-sm px-2 py-1">A–Z toepassen</Button>
                      </form>
                      <form action={saveOrderSequence} className="inline-flex">
                        <input type="hidden" name="entity" value="repairType" />
                        <input type="hidden" name="ordered" value={[...repairTypes].sort((a,b)=>new Intl.Collator('nl',{sensitivity:'base'}).compare(b.name,a.name)).map(t=>t.id).join(',')} />
                        <input type="hidden" name="redirectTo" value={`/admin?tab=reparaties&sortRepairTypes=order`} />
                        <Button type="submit" className="bg-gray-100 text-gray-800 hover:bg-gray-200 text-sm px-2 py-1">Z–A toepassen</Button>
                      </form>
                      <form action={saveOrderSequence} className="inline-flex ml-2">
                        <input type="hidden" name="entity" value="repairType" />
                        <input type="hidden" name="ordered" value={repairTypes.map(t=>t.id).join(',')} />
                        <input type="hidden" name="redirectTo" value={`/admin?tab=reparaties&sortRepairTypes=order`} />
                        <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white text-sm px-2 py-1">Opslaan huidige volgorde</Button>
                      </form>
                    </div>
                  </div>

                <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-2">Afbeelding</th>
                      <th className="text-left py-2">Naam</th>
                      <th className="text-left py-2">ID</th>
                      <th className="text-left py-2">Volgorde</th>
                      <th className="text-right py-2">Acties</th>
                    </tr>
                  </thead>
                  <tbody>
                    {repairTypes.map((type) => (
                      <tr key={type._id} className="border-b">
                        <td className="py-2">
                          {type.imageUrl && <img src={repairIcon(type.imageUrl)} alt={type.name} className="w-8 h-8 object-contain dark:rounded dark:bg-[#fff]" />}
                        </td>
                        <td className="py-2 font-medium">{type.name}</td>
                        <td className="py-2 text-gray-500 text-sm">{type.id}</td>
                        <td className="py-2">
                          <div className="flex items-center gap-1">
                            <form action={reorderItem} className="inline-block">
                              <input type="hidden" name="entity" value="repairType" />
                              <input type="hidden" name="id" value={type.id} />
                              <input type="hidden" name="direction" value="up" />
                              <input type="hidden" name="redirectTo" value={`/admin?tab=reparaties&sortRepairTypes=order`} />
                              <button type="submit" className="p-1 rounded hover:bg-gray-100" title="Omhoog">
                                <ChevronUp className="w-4 h-4" />
                              </button>
                            </form>
                            <form action={reorderItem} className="inline-block">
                              <input type="hidden" name="entity" value="repairType" />
                              <input type="hidden" name="id" value={type.id} />
                              <input type="hidden" name="direction" value="down" />
                              <input type="hidden" name="redirectTo" value={`/admin?tab=reparaties&sortRepairTypes=order`} />
                              <button type="submit" className="p-1 rounded hover:bg-gray-100" title="Omlaag">
                                <ChevronDown className="w-4 h-4" />
                              </button>
                            </form>
                          </div>
                        </td>
                        <td className="py-2 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <a 
                              href={`/admin?tab=reparaties&editRepairType=${type.id}`}
                              className="text-primary hover:text-primary-dark p-1" 
                              title="Bewerken"
                            >
                              <Edit2 className="w-4 h-4" />
                            </a>
                            <form action={deleteRepairType} className="inline-block">
                              <input type="hidden" name="id" value={type.id} />
                              <input type="hidden" name="name" value={type.name} />
                              <button type="submit" className="text-red-500 hover:text-red-700 p-1" title="Verwijderen">
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </form>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
                
                {repairTypes.length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    Nog geen reparatie types. Voeg er een toe om te beginnen.
                  </div>
                )}
              </div>
            )}
          </div>

        {/* Edit Repair Type Modal */}
        {editingRepairType && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
              <div className="p-6 border-b flex items-center justify-between bg-gray-50">
                <h2 className="text-xl font-bold">Reparatie Type Bewerken</h2>
                <a href={`/admin?tab=reparaties`} className="p-2 hover:bg-gray-200 rounded-full">
                  <X className="w-6 h-6" />
                </a>
              </div>
              
              <div className="p-6">
                <form action={updateRepairType} className="space-y-4">
                  <input type="hidden" name="id" value={editingRepairType.id} />
                  <input type="hidden" name="oldName" value={editingRepairType.name} />
                  
                  <div>
                    <label className="block text-sm font-medium mb-1">Naam</label>
                    <Input 
                      type="text" 
                      name="name" 
                      defaultValue={editingRepairType.name} 
                      required 
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Let op: Als je de naam wijzigt, wordt dit aangepast voor alle toestellen die deze reparatie hebben.
                    </p>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium mb-1">Afbeelding URL</label>
                    <Input 
                      type="url" 
                      name="imageUrl" 
                      defaultValue={editingRepairType.imageUrl} 
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">Garantie (maanden)</label>
                    <Input
                      type="number"
                      name="warrantyMonths"
                      min="0"
                      defaultValue={editingRepairType.warrantyMonths ?? ""}
                      placeholder="Bijv. 3"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">Garantie tekst (optioneel)</label>
                    <Input
                      type="text"
                      name="warrantyText"
                      defaultValue={editingRepairType.warrantyText ?? ""}
                      placeholder="Bijv. 3 maanden garantie op reparatie"
                    />
                  </div>
                  
                  <div className="pt-4 flex justify-end gap-2">
                    <Button asChild className="bg-gray-200 text-gray-800 hover:bg-gray-300">
                      <a href={`/admin?tab=reparaties`}>
                        Annuleren
                      </a>
                    </Button>
                    <Button type="submit" className="bg-primary hover:bg-primary-dark text-white">
                      Opslaan
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Edit Brand Modal */}
        {editingBrand && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
              <div className="p-6 border-b flex items-center justify-between bg-gray-50">
                <h2 className="text-xl font-bold">Merk bewerken</h2>
                <a href={`/admin?tab=merken`} className="p-2 hover:bg-gray-200 rounded-full">
                  <X className="w-6 h-6" />
                </a>
              </div>
              <div className="p-6">
                <form action={updateBrand} className="space-y-4">
                  <input type="hidden" name="id" value={editingBrand.id} />
                  <input type="hidden" name="redirectTo" value={`/admin?tab=merken`} />
                  <div>
                    <label className="block text-sm font-medium mb-1">Naam</label>
                    <Input type="text" name="name" defaultValue={editingBrand.name} required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Afbeelding URL</label>
                    <Input type="url" name="imageUrl" defaultValue={editingBrand.imageUrl} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Type</label>
                    <FormSelect name="sectionId" placeholder="Kies type" options={brandTypeOptions} defaultValue={editingBrand.sectionId || ''} />
                  </div>
                  <div className="pt-2 flex justify-end gap-2">
                    <Button asChild className="bg-gray-200 text-gray-800 hover:bg-gray-300">
                      <a href={`/admin?tab=merken`}>Annuleren</a>
                    </Button>
                    <Button type="submit" className="bg-primary hover:bg-primary-dark text-white">Opslaan</Button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Edit Device Info Modal */}
        {editingDeviceInfo && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
              <div className="p-6 border-b flex items-center justify-between bg-gray-50">
                <h2 className="text-xl font-bold">Toestel bewerken</h2>
                <Link href="/admin?tab=toestellen" scroll={false} className="p-2 hover:bg-gray-200 rounded-full">
                  <X className="w-6 h-6" />
                </Link>
              </div>
              <div className="p-6">
                <form action={updateDevice} className="space-y-4">
                  <input type="hidden" name="id" value={editingDeviceInfo.id} />
                  <input type="hidden" name="redirectTo" value={`/admin?tab=toestellen`} />
                  <div>
                    <label className="block text-sm font-medium mb-1">Naam</label>
                    <input type="text" name="name" defaultValue={editingDeviceInfo.name} className="w-full px-3 py-2 border rounded" required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Merk</label>
                    <FormSelect 
                      name="brandId" 
                      defaultValue={editingDeviceInfo.brandId} 
                      placeholder="Kies merk..." 
                      options={brands.map(b => ({ value: b.id, label: b.name }))} 
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Type</label>
                    <FormSelect 
                      name="type" 
                      defaultValue={editingDeviceInfo.type} 
                      placeholder="Kies type..." 
                      options={[
                        { value: 'phone', label: 'Telefoon' },
                        { value: 'tablet', label: 'Tablet' },
                        { value: 'laptop', label: 'Laptop' },
                      ]} 
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Afbeelding URL</label>
                    <input type="url" name="imageUrl" defaultValue={editingDeviceInfo.imageUrl} className="w-full px-3 py-2 border rounded" />
                  </div>
                  <div className="pt-2 flex justify-end gap-2">
                    <Button asChild className="bg-gray-200 text-gray-800 hover:bg-gray-300">
                      <Link href="/admin?tab=toestellen" scroll={false}>Annuleren</Link>
                    </Button>
                    <Button type="submit" className="bg-primary hover:bg-primary-dark text-white">Opslaan</Button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}


      </div>
    </div>
  )
}
