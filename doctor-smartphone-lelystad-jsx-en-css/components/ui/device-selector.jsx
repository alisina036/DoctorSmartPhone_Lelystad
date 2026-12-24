"use client"

import { useState, useEffect, useMemo, useRef } from "react"
import { StepStage, SlidingPill, prefersStill } from "@/components/motion/transitions"
import { scrollToElement } from "@/components/motion/smooth-scroll"
import { SelectorSkeleton } from "@/components/skeletons"
import { Search, ChevronRight, Smartphone, Tablet, Laptop, Wrench, ArrowLeft, Trash2 } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import DeviceImage from "@/components/device-image"
import { fetchBundle } from "@/lib/catalog-client"
import { createIndex, search, tokenize } from "@/lib/fuzzy"
import CollapsibleGroup from "@/components/collapsible-group"
import { groupBySeries } from "@/lib/device-series"
import { groupByCategory } from "@/lib/repair-categories"
import BrandLogo from "@/components/brand-logo"
import { repairIcon } from "@/lib/repair-icon"
import ContactActions from "@/components/contact-actions"
import SpringCheck from "@/components/reactbits/SpringCheck"
import TermHelp from "@/components/site/term-help"
import { warrantySummary, siteConfig } from "@/config/siteConfig"
import { isDiagnose, isVisibleRepair, priceKind, repairOptions, repairTitle, warrantyLabel } from "@/lib/repair-display"

const brandKind = (brand) => (/tablet/i.test(brand?.sectionId || "") ? "tablet" : "phone")

export default function DeviceSelector({ initialBrandId }) {
  // --- STATE ---
  const [step, setStep] = useState(1) // 1 = Merk, 2 = Toestel, 3 = Reparatie
  const [kind, setKind] = useState("phone") // tab: "phone" (smartphones) of "tablet"
  const [searchQuery, setSearchQuery] = useState("")
  
  const [brands, setBrands] = useState([])
  const [devices, setDevices] = useState([])
  const [repairs, setRepairs] = useState([])
  const [repairTypes, setRepairTypes] = useState([])
  const [loadingRepairs, setLoadingRepairs] = useState(false)
  
  const [selectedBrand, setSelectedBrand] = useState(null)
  const [selectedDevice, setSelectedDevice] = useState(null)
  
  const [isLoading, setIsLoading] = useState(true)

  // Geselecteerde reparaties over alle toestellen heen
  const [selectedRepairs, setSelectedRepairs] = useState([]) // {deviceId, deviceName, brandId, brandName, repairId, repairName, price}
  // Per-reparatie keuze voor schermkwaliteit (alleen voor 'Beeldscherm en glas')
  const [qualitySelection, setQualitySelection] = useState({}) // { [repairId]: qualityName }

  // --- DATA FETCHING (Simpel gehouden: alles in 1x ophalen) ---
  useEffect(() => {
    const loadData = async () => {
      try {
        setIsLoading(true)
        // Merken, toestellen en reparatiesoorten komen in één aanvraag binnen (en worden gedeeld met het menu)
        const { brands: brandsData, devices: devicesData, repairTypes: typesData } = await fetchBundle()
        
        const collator = new Intl.Collator('nl', { sensitivity: 'base' })
        const byOrderThenName = (a, b) => ((a.order ?? 0) - (b.order ?? 0)) || collator.compare(a.name, b.name)

        setBrands(Array.isArray(brandsData) ? [...brandsData].sort(byOrderThenName) : [])
        setDevices(Array.isArray(devicesData) ? [...devicesData].sort(byOrderThenName) : [])
        setRepairTypes(Array.isArray(typesData) ? [...typesData].sort(byOrderThenName) : [])

        // Op een merkenpagina start de kiezer direct bij de modellen van dat merk.
        const preselected = Array.isArray(brandsData) && brandsData.find((b) => b.id === initialBrandId)
        if (preselected) {
          setSelectedBrand(preselected)
          setKind(brandKind(preselected))
          setStep(2)
        }
      } catch (error) {
        console.error("Fout bij laden data:", error)
        // Fallback data voor als de API faalt (zodat de site niet leeg is)
        const fallbackBrands = [
          { id: 'apple', name: 'Apple' },
          { id: 'samsung', name: 'Samsung' }
        ]
        const collator2 = new Intl.Collator('nl', { sensitivity: 'base' })
        setBrands(fallbackBrands.sort((a,b)=>collator2.compare(a.name,b.name)))
      } finally {
        setIsLoading(false)
      }
    }
    
    loadData()
  }, [initialBrandId])

  // Alleen de reparaties van het gekozen toestel ophalen (de catalogus telt duizenden regels).
  useEffect(() => {
    if (!selectedDevice) return
    let cancelled = false
    setRepairs([])
    setLoadingRepairs(true)
    fetch(`/api/repairs?deviceId=${encodeURIComponent(selectedDevice.id)}`)
      .then((res) => res.json())
      .then((data) => {
        if (cancelled || !Array.isArray(data)) return
        // Zelfde volgorde als de reparatiesoorten in het admin-paneel.
        const typeOrder = new Map(repairTypes.map((t) => [t.name, t.order ?? 0]))
        setRepairs(
          [...data].sort(
            (a, b) =>
              (typeOrder.get(a.name) ?? 999) - (typeOrder.get(b.name) ?? 999) || a.name.localeCompare(b.name, "nl"),
          ),
        )
      })
      .catch((error) => console.error("Fout bij laden reparaties:", error))
      .finally(() => !cancelled && setLoadingRepairs(false))
    return () => {
      cancelled = true
    }
  }, [selectedDevice, repairTypes])

  // --- LOGICA ---

  // Fouttolerant zoeken; de index wordt maar één keer opgebouwd.
  const { brandIndex, deviceIndex } = useMemo(() => {
    const brandName = new Map(brands.map((b) => [b.id, b.name]))
    return {
      brandIndex: createIndex(brands, (b) => b.name, (b) => b.id),
      deviceIndex: createIndex(devices, (d) => d.name, (d) => d.brandId).map((entry) => ({
        ...entry,
        words: [...new Set([...entry.words, ...tokenize(brandName.get(entry.item.brandId))])],
      })),
    }
  }, [brands, devices])

  const searchResults = useMemo(
    () =>
      searchQuery.trim()
        ? { foundBrands: search(brandIndex, searchQuery), foundDevices: search(deviceIndex, searchQuery).slice(0, 24) }
        : null,
    [searchQuery, brandIndex, deviceIndex],
  )

  // Na een stap die de bezoeker zelf zet, gaat de focus mee naar de kop van die stap.
  const card = useRef(null)
  const focusNext = useRef(false)
  useEffect(() => {
    if (!focusNext.current) return
    focusNext.current = false
    const heading = card.current?.querySelector("[data-step-heading]")
    if (!heading) return
    heading.focus({ preventScroll: true })
    // Staat de bovenkant van de kiezer onder het menu of erboven uit beeld, breng hem dan terug.
    if (card.current.getBoundingClientRect().top < 80) {
      if (prefersStill()) card.current.scrollIntoView()
      else scrollToElement(card.current)
    }
  }, [step])

  // Navigatie helpers
  const goToStep = (next) => {
    if (next === step) return
    focusNext.current = true
    setStep(next)
  }

  const selectBrand = (brand) => {
    setSelectedBrand(brand)
    setKind(brandKind(brand))
    setSelectedDevice(null)
    focusNext.current = step !== 2
    setStep(2)
    setSearchQuery("")
  }

  const selectDevice = (device) => {
    // Als we via zoeken komen, moeten we ook het merk zetten
    if (!selectedBrand) {
      const brand = brands.find(b => b.id === device.brandId)
      setSelectedBrand(brand)
    }
    // Meteen op "laden" zetten, anders flitst heel even "Prijs op aanvraag" voorbij.
    if (device.id !== selectedDevice?.id) {
      setRepairs([])
      setLoadingRepairs(true)
    }
    setSelectedDevice(device)
    focusNext.current = step !== 3
    setStep(3)
    setSearchQuery("")
  }

  // Toevoegen/verwijderen van reparaties aan "winkelmandje"
  const addRepair = (repair) => {
    if (!selectedDevice) return
    const options = repairOptions(repair)
    const chosen = options.find((o) => o.name === qualitySelection[repair.id]) || options[0]
    if (!(chosen.price > 0)) return
    const already = selectedRepairs.some((r) => r.deviceId === selectedDevice.id && r.repairId === repair.id)
    if (already) return
    const brand = brands.find((b) => b.id === selectedDevice.brandId)
    setSelectedRepairs((prev) => [
      ...prev,
      {
        deviceId: selectedDevice.id,
        deviceName: selectedDevice.name,
        brandId: brand?.id,
        brandName: brand?.name,
        repairId: repair.id,
        repairName: chosen.name ? `${repair.name} — ${chosen.name}` : repair.name,
        price: chosen.price,
        warrantyMonths: chosen.warrantyMonths,
      },
    ])
  }

  const removeRepair = (deviceId, repairId) => {
    setSelectedRepairs((prev) => prev.filter((r) => !(r.deviceId === deviceId && r.repairId === repairId)))
  }

  const clearRepairs = () => setSelectedRepairs([])

  const subtotal = useMemo(() => selectedRepairs.reduce((sum, r) => sum + Number(r.price || 0), 0), [selectedRepairs])
  const discount = useMemo(() => (selectedRepairs.length >= 2 ? 15 : 0), [selectedRepairs])
  const total = useMemo(() => Math.max(subtotal - discount, 0), [subtotal, discount])

  // --- RENDER HELPERS ---

  const renderStepIndicator = () => (
    <div className="mb-8">
      <div className="flex justify-center">
      <div className="flex items-center gap-1 text-xs min-[380px]:text-sm sm:gap-4 sm:text-base">
        <button 
          onClick={() => goToStep(1)}
          aria-current={step === 1 ? "step" : undefined}
          className={`min-h-11 whitespace-nowrap px-2 py-2 sm:px-4 rounded-full font-medium transition-colors ${
            step === 1 ? "bg-primary text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
          }`}
        >
          1. Merk
        </button>
        <ChevronRight className="hidden w-4 h-4 text-gray-400 sm:block" />
        <button 
          onClick={() => selectedBrand && goToStep(2)}
          aria-current={step === 2 ? "step" : undefined}
          disabled={!selectedBrand}
          className={`min-h-11 whitespace-nowrap px-2 py-2 sm:px-4 rounded-full font-medium transition-colors ${
            step === 2 ? "bg-primary text-white" : 
            selectedBrand ? "bg-gray-100 text-gray-600 hover:bg-gray-200" : "text-gray-300 cursor-not-allowed"
          }`}
        >
          2. Toestel
        </button>
        <ChevronRight className="hidden w-4 h-4 text-gray-400 sm:block" />
        <button 
          onClick={() => selectedDevice && goToStep(3)}
          aria-current={step === 3 ? "step" : undefined}
          disabled={!selectedDevice}
          className={`min-h-11 whitespace-nowrap px-2 py-2 sm:px-4 rounded-full font-medium transition-colors ${
            step === 3 ? "bg-primary text-white" : 
            selectedDevice ? "bg-gray-100 text-gray-600 hover:bg-gray-200" : "text-gray-300 cursor-not-allowed"
          }`}
        >
          3. Reparatie
        </button>
      </div>
      </div>
      <div
        role="progressbar"
        aria-label="Voortgang reparatiekiezer"
        aria-valuemin={1}
        aria-valuemax={3}
        aria-valuenow={step}
        aria-valuetext={`Stap ${step} van 3`}
        className="mx-auto mt-4 h-1.5 max-w-sm overflow-hidden rounded-full bg-gray-100"
      >
        <div
          className="h-full origin-left rounded-full bg-primary transition-transform duration-300 ease-out motion-reduce:transition-none"
          style={{ transform: `scaleX(${step / 3})` }}
        />
      </div>
    </div>
  )

  const renderRepair = (repair) => (
    <RepairCard
      key={repair.id}
      repair={repair}
      deviceName={selectedDevice?.name}
      iconUrl={repairTypes.find((t) => t.name === repair.name)?.imageUrl}
      selectedQuality={qualitySelection[repair.id]}
      onSelectQuality={(name) => setQualitySelection((prev) => ({ ...prev, [repair.id]: name }))}
      inCart={selectedRepairs.some((it) => it.deviceId === selectedDevice?.id && it.repairId === repair.id)}
      onAdd={() => addRepair(repair)}
      onRemove={() => removeRepair(selectedDevice.id, repair.id)}
    />
  )

  if (isLoading) return <SelectorSkeleton />

  return (
    <section className="py-12 bg-white border-y border-gray-100">
      <div className="container mx-auto px-4 max-w-6xl">

        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold mb-2">Kies uw reparatie</h2>
          <p className="text-gray-500">In 3 simpele stappen</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Wizard Card */}
          <Card ref={card} className="scroll-mt-24 lg:col-span-2 p-6 border shadow-sm bg-white">
            {/* Zoekbalk */}
            <div className="max-w-xl mb-6 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
              <Input
                placeholder="Zoek merk of toestel..."
                className="pl-10 h-12 text-lg border-gray-300 focus:border-primary focus:ring-primary"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {/* Stap Indicator (alleen als we niet zoeken) */}
            {!searchQuery && renderStepIndicator()}

            {/* CONTENT AREA */}
            <StepStage
              className="min-h-[300px]"
              swapKey={searchQuery ? "zoek" : `stap-${step}`}
              heightKey={searchQuery ? "zoek" : `${step}-${step === 1 ? kind : ""}-${step === 3 && loadingRepairs}`}
              order={step}
            >

          {/* ZOEKRESULTATEN */}
          {searchQuery && searchResults && (
            <div className="space-y-8">
              {/* Toestellen resultaten */}
              {searchResults.foundDevices.length > 0 && (
                <div>
                  <h3 className="font-bold text-lg mb-4 text-primary">Toestellen</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                    {searchResults.foundDevices.map(device => (
                      <Card 
                        key={device.id} 
                        onClick={() => selectDevice(device)}
                        className="p-6 min-h-[180px] cursor-pointer hover:ring-2 hover:ring-primary transition-all flex flex-col items-center justify-center text-center"
                      >
                        <div className="flex flex-col items-center gap-3">
                          <div className="w-24 h-24 rounded-lg flex items-center justify-center overflow-hidden bg-gray-50">
                            <DeviceImage src={device.imageUrl} alt={device.name} className="w-full h-full object-contain" />
                          </div>
                          <span className="font-semibold">{device.name}</span>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {/* Merken resultaten */}
              {searchResults.foundBrands.length > 0 && (
                <div>
                  <h3 className="font-bold text-lg mb-4 text-primary">Merken</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                    {searchResults.foundBrands.map(brand => (
                      <Card 
                        key={brand.id} 
                        onClick={() => selectBrand(brand)}
                        className="p-4 cursor-pointer hover:border-primary hover:shadow-md transition-all text-center"
                      >
                        <span className="font-medium">{brand.name}</span>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {searchResults.foundDevices.length === 0 && searchResults.foundBrands.length === 0 && (
                <div className="text-center py-10 text-gray-500">
                  Geen resultaten gevonden voor "{searchQuery}"
                </div>
              )}
            </div>
          )}

          {/* NORMALE FLOW (Geen zoekopdracht) */}
          {!searchQuery && (
            <>
              {/* STAP 1: MERKEN */}
              {step === 1 && (
                <div className="space-y-6">
                  <h3 data-step-heading tabIndex={-1} className="sr-only">Kies uw merk</h3>
                  <div role="tablist" aria-label="Soort toestel" className="relative inline-flex flex-wrap rounded-xl bg-gray-100 p-1">
                    <SlidingPill activeKey={kind} className="rounded-lg bg-white shadow-sm" />
                    {[
                      { id: "phone", label: "Smartphones", Icon: Smartphone },
                      { id: "tablet", label: "Tablets", Icon: Tablet },
                    ].map(({ id, label, Icon }) => (
                      <button
                        key={id}
                        type="button"
                        role="tab"
                        aria-selected={kind === id}
                        onClick={() => setKind(id)}
                        className={`relative inline-flex min-h-11 items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold sm:px-5 sm:text-base transition-colors ${
                          kind === id ? "text-primary" : "text-gray-600 hover:text-primary"
                        }`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                        {label}
                        <span className="text-xs font-normal text-gray-400">{brands.filter((b) => brandKind(b) === id).length}</span>
                      </button>
                    ))}
                  </div>
                  <div key={kind} className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-300">
                    {brands
                      .filter((brand) => brandKind(brand) === kind)
                      .map((brand) => (
                        <Card
                          key={brand.id}
                          onClick={() => selectBrand(brand)}
                          className="p-6 cursor-pointer hover:border-primary hover:shadow-lg transition-all flex flex-col items-center gap-4 group"
                        >
                          <BrandLogo brand={brand} className="h-12 w-24 text-gray-800 group-hover:text-primary" />
                          <span className="font-semibold text-center group-hover:text-primary">{brand.name}</span>
                        </Card>
                      ))}
                  </div>
                </div>
              )}

              {/* STAP 2: TOESTELLEN */}
              {step === 2 && (
                <div>
                  <div className="flex items-center gap-2 mb-6">
                    <Button variant="ghost" onClick={() => goToStep(1)} className="gap-2 pl-0 hover:bg-transparent hover:text-primary">
                      <ArrowLeft className="w-4 h-4" /> Terug naar merken
                    </Button>
                  </div>
                  <h3 data-step-heading tabIndex={-1} className="text-xl font-bold mb-6">Kies uw {selectedBrand?.name} model</h3>
                  
                  <SeriesPicker
                    key={selectedBrand?.id}
                    brandId={selectedBrand?.id}
                    devices={devices.filter((d) => d.brandId === selectedBrand?.id)}
                    onSelect={selectDevice}
                  />
                  {devices.filter(d => d.brandId === selectedBrand?.id).length === 0 && (
                    <p className="text-center text-gray-500">Geen toestellen gevonden.</p>
                  )}
                </div>
              )}

              {/* STAP 3: REPARATIES */}
              {step === 3 && (
                <div>
                  <div className="flex items-center gap-2 mb-6">
                    <Button variant="ghost" onClick={() => goToStep(2)} className="gap-2 pl-0 hover:bg-transparent hover:text-primary">
                      <ArrowLeft className="w-4 h-4" /> Terug naar toestellen
                    </Button>
                  </div>
                  <h3 data-step-heading tabIndex={-1} className="text-xl font-bold mb-2">Reparaties voor {selectedDevice?.name}</h3>
                  <div className="mb-4 flex flex-wrap gap-x-4">
                    <TermHelp label="Uitleg garantie">
                      {siteConfig.warrantyMonths} maanden garantie op onderdelen en arbeid, tenzij bij de reparatie een andere termijn staat. Niet op nieuwe val- of waterschade.
                    </TermHelp>
                    <TermHelp label="Uitleg schermtypes">
                      Staan er meerdere kwaliteiten bij een reparatie, dan verschillen ze in prijs en soms in garantie. Twijfelt u? Vraag het ons in de winkel of bel even.
                    </TermHelp>
                  </div>

                  {(() => {
                    const visible = repairs.filter((r) => r.deviceId === selectedDevice?.id).filter(isVisibleRepair)
                    const hasOnlyDiagnose = visible.every((r) => isDiagnose(r.name))
                    return (
                      <div key={loadingRepairs ? "laden" : "klaar"} className="motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-300">
                        {!loadingRepairs && hasOnlyDiagnose && (
                          <div className="mb-4 space-y-3 rounded-xl border border-brand-light bg-brand-tint p-5">
                            <p className="font-semibold text-primary-dark">Prijs op aanvraag</p>
                            <p className="text-sm text-gray-600">
                              Voor de {selectedDevice?.name} maken we graag een prijs op maat. Gratis diagnose is altijd inbegrepen.
                            </p>
                            <ContactActions quote={{ device: selectedDevice?.name }} message={`Hallo, ik wil graag een prijs voor een reparatie aan mijn ${selectedDevice?.name}.`} />
                          </div>
                        )}
                        <RepairCategories
                          key={selectedDevice?.id}
                          repairs={hasOnlyDiagnose ? [] : visible}
                          renderRepair={renderRepair}
                          isSelected={(repair) => selectedRepairs.some((it) => it.deviceId === selectedDevice?.id && it.repairId === repair.id)}
                        />
                      </div>
                    )
                  })()}
                  {loadingRepairs && <p className="text-center text-gray-500">Reparaties laden...</p>}
                </div>
              )}
            </>
          )}
            </StepStage>
          </Card>

          {/* Selection / Winkelmandje Card */}
          <Card className="p-6 border shadow-sm bg-white lg:sticky lg:top-6">
            <h3 className="text-xl font-bold mb-4">Uw selectie</h3>

            {selectedRepairs.length === 0 ? (
              <p className="text-gray-500">Nog geen reparaties geselecteerd. Kies een toestel en voeg reparaties toe.</p>
            ) : (
              <div className="space-y-4">
                <div className="space-y-3">
                  {selectedRepairs.map((item) => (
                    <div key={`${item.deviceId}-${item.repairId}`} className="flex items-start justify-between border rounded-lg p-3">
                      <div>
                        <div className="text-sm text-gray-500">{item.brandName} • {item.deviceName}</div>
                        <div className="font-medium">{item.repairName}</div>
                        {warrantyLabel(item.warrantyMonths) && <div className="text-xs text-gray-500">{warrantyLabel(item.warrantyMonths)}</div>}
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="font-semibold text-primary">€{Number(item.price || 0)}</div>
                        <button
                          className="text-gray-400 hover:text-red-600"
                          aria-label="Verwijderen"
                          onClick={() => removeRepair(item.deviceId, item.repairId)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t pt-4 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Subtotaal</span>
                    <span>€{subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Korting {selectedRepairs.length >= 2 ? "(2+ reparaties)" : ""}</span>
                    <span className={discount > 0 ? "text-green-600 font-medium" : "text-gray-500"}>
                      {discount > 0 ? `-€${discount.toFixed(2)}` : "€0.00"}
                    </span>
                  </div>
                  <div className="flex justify-between font-bold text-lg">
                    <span>Totaal</span>
                    <span>€{total.toFixed(2)}</span>
                  </div>
                </div>

                <div>
                  <Button variant="outline" onClick={clearRepairs}>Leegmaken</Button>
                </div>

                <div className="text-xs text-gray-500">
                  <p className="mb-1 font-medium text-gray-700">Garantie</p>
                  <p className="mb-3">{warrantySummary}.</p>
                  Tip: U kunt gerust doorgaan met kiezen van een ander merk of toestel. De selectie blijft bewaard.
                </div>
              </div>
            )}
          </Card>
        </div>

      </div>
    </section>
  )
}
    
function RepairCard({ repair, deviceName, iconUrl, selectedQuality, onSelectQuality, inCart, onAdd, onRemove }) {
  const options = repairOptions(repair)
  const chosen = options.find((o) => o.name === selectedQuality) || options[0]
  const kind = priceKind(chosen, repair.name)
  const multiple = options.length > 1
  return (
    <Card className="p-4 rounded-xl flex flex-col gap-3 hover:shadow-md transition-shadow">
      <div className="flex items-start gap-3 min-w-0">
        <div className="w-10 h-10 bg-gray-50 dark:bg-[#fff] rounded-lg flex items-center justify-center overflow-hidden shrink-0">
          {repairIcon(iconUrl) ? <img src={repairIcon(iconUrl)} alt="" loading="lazy" decoding="async" className="w-full h-full object-contain" /> : <Wrench className="w-4 h-4 text-primary" />}
        </div>
        <div className="min-w-0">
          <h4 className="font-semibold leading-tight text-sm">{repairTitle(repair.name)}</h4>
          {!multiple && warrantyLabel(chosen.warrantyMonths) && <p className="text-[11px] text-gray-500">{warrantyLabel(chosen.warrantyMonths)}</p>}
          {!multiple && !warrantyLabel(chosen.warrantyMonths) && !isDiagnose(repair.name) && <p className="text-[11px] text-gray-500">Klaar terwijl u wacht</p>}
        </div>
      </div>

      {multiple && (
        <div role="radiogroup" aria-label={`Kwaliteit ${repair.name}`} className="grid gap-2">
          {options.map((option) => {
            const active = option.name === chosen.name
            const optionKind = priceKind(option, repair.name)
            return (
              <button
                key={option.name}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={inCart}
                onClick={() => onSelectQuality(option.name)}
                className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                  active ? "border-primary bg-brand-tint ring-1 ring-primary" : "border-gray-200 bg-white hover:border-primary"
                } ${inCart ? "opacity-60" : ""}`}
              >
                <span className="min-w-0">
                  <span className="block font-medium leading-tight">{option.name}</span>
                  {warrantyLabel(option.warrantyMonths) && <span className="block text-[11px] text-gray-500">{warrantyLabel(option.warrantyMonths)}</span>}
                </span>
                <span className="shrink-0 font-semibold text-primary">
                  {optionKind === "price" ? `€${option.price}` : optionKind === "free" ? "Gratis" : "Op aanvraag"}
                </span>
              </button>
            )
          })}
        </div>
      )}

      <div className="mt-auto pt-2">
        {kind === "price" && (
          <div className="space-y-2">
            <div className="text-left leading-tight">
              <span className="block text-base font-bold text-primary">€{chosen.price}</span>
              <span className="text-[10px] text-gray-400">incl. BTW</span>
            </div>
            {/* Aan- en uitvinken: het vinkje veert op als bevestiging van de keuze. */}
            <SpringCheck
              className={`!w-full rounded-lg border-2 px-3 ${inCart ? "border-primary bg-brand-tint" : "border-primary/50 hover:border-primary"}`}
              label={inCart ? "Gekozen" : "Toevoegen"}
              ariaLabel={`${repairTitle(repair.name)} ${inCart ? "gekozen" : "toevoegen"}`}
              checked={inCart}
              onChange={(next) => (next ? onAdd() : onRemove())}
              color="var(--foreground)"
              fillColor="var(--primary)"
              checkColor="var(--primary-foreground)"
              fontSize={16}
              boxSize={26}
              strike="none"
              doneOpacity={1}
            />
          </div>
        )}
        {kind === "free" && <span className="block text-base font-bold text-primary">Gratis <span className="text-xs font-normal text-gray-500">(altijd inbegrepen)</span></span>}
        {kind === "request" && (
          <div className="space-y-2">
            <span className="block text-base font-bold text-primary">Op aanvraag</span>
            <ContactActions compact quote={{ device: deviceName, repair: `${repairTitle(repair.name)}${chosen.name ? ` (${chosen.name})` : ""}` }} message={`Hallo, ik wil graag een prijs voor ${repair.name}${chosen.name ? ` (${chosen.name})` : ""} van mijn ${deviceName}.`} />
          </div>
        )}
      </div>
    </Card>
  )
}

function SeriesPicker({ brandId, devices, onSelect }) {
  const series = groupBySeries(devices, brandId)
  // Alleen de nieuwste serie staat open.
  const [open, setOpen] = useState(series[0]?.label)

  return (
    <div className="space-y-2">
      {series.map((group) => (
        <CollapsibleGroup
          key={group.label}
          title={group.label}
          meta={`${group.devices.length} ${group.devices.length === 1 ? "model" : "modellen"}`}
          open={open === group.label}
          onToggle={() => setOpen(open === group.label ? null : group.label)}
        >
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {group.devices.map((device) => (
              <button
                type="button"
                key={device.id}
                onClick={() => onSelect(device)}
                className="flex flex-col items-center gap-2 rounded-xl border bg-white p-3 text-center hover:border-primary hover:ring-2 hover:ring-primary"
              >
                <DeviceImage src={device.imageUrl} alt="" className="h-24 w-24 object-contain" />
                <span className="text-sm font-semibold">{device.name}</span>
              </button>
            ))}
          </div>
        </CollapsibleGroup>
      ))}
    </div>
  )
}

function RepairCategories({ repairs, renderRepair, isSelected }) {
  const [open, setOpen] = useState("scherm")

  return (
    <div className="space-y-2">
      {groupByCategory(repairs).map((category) => {
        const chosen = category.items.filter(isSelected).length
        return (
          <CollapsibleGroup
            key={category.id}
            title={category.label}
            meta={chosen > 0 ? `${chosen} gekozen` : `${category.items.length}`}
            open={open === category.id}
            onToggle={() => setOpen(open === category.id ? null : category.id)}
          >
            {category.id === "scherm" && (
              <p className="mb-3 rounded-lg bg-brand-tint px-3 py-2 text-sm text-primary-dark">
                Gratis diagnose is altijd inbegrepen.
              </p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">{category.items.map(renderRepair)}</div>
          </CollapsibleGroup>
        )
      })}
    </div>
  )
}
