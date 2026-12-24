"use client"

import { useEffect } from "react"
import { Moon, Sun } from "lucide-react"

// Het thema staat als class op <html> (zie het script in app/layout.tsx). Welk icoon zichtbaar is
// regelt CSS, zodat server en browser altijd dezelfde HTML opbouwen.
export default function ThemeToggle() {
  // Facturen en bonnen worden altijd licht afgedrukt.
  useEffect(() => {
    let wasDark = false
    const before = () => {
      wasDark = document.documentElement.classList.contains("dark")
      document.documentElement.classList.remove("dark")
    }
    const after = () => wasDark && document.documentElement.classList.add("dark")
    window.addEventListener("beforeprint", before)
    window.addEventListener("afterprint", after)
    return () => {
      window.removeEventListener("beforeprint", before)
      window.removeEventListener("afterprint", after)
    }
  }, [])

  const toggle = () => {
    const dark = document.documentElement.classList.toggle("dark")
    try {
      localStorage.setItem("theme", dark ? "dark" : "light")
    } catch {}
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Wissel tussen licht en donker thema"
      title="Licht / donker"
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border text-foreground transition-colors hover:border-primary hover:text-primary"
    >
      <Moon className="h-5 w-5 dark:hidden" aria-hidden="true" />
      <Sun className="hidden h-5 w-5 dark:block" aria-hidden="true" />
    </button>
  )
}
