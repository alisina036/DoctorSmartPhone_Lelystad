"use client"

import SpotlightCard from "@/components/reactbits/SpotlightCard"

/** Dienstkaart met een zachte lichtvlek die de muis of toetsenbordfocus volgt. Volgt licht en donker thema. */
export default function FeatureCard({ children }) {
  return (
    <SpotlightCard
      spotlightColor="#3ca0de"
      intensity={0.12}
      borderGlow={0.5}
      flare={false}
      className="h-full text-center !rounded-2xl !p-6"
      style={{ "--spotlight-card-surface": "var(--card)", "--spotlight-card-border": "var(--border)", "--spotlight-card-shadow": "none", color: "var(--foreground)" }}
    >
      {children}
    </SpotlightCard>
  )
}
