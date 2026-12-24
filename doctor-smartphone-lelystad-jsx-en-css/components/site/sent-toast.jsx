"use client"

import { CheckCircle2 } from "lucide-react"
import SwipeToast from "@/components/reactbits/SwipeToast"

/** Bevestiging na versturen: weg te vegen of te sluiten, en pauzeert zolang je ernaar wijst. */
export default function SentToast({ open, onClose, title, description }) {
  if (!open) return null
  return (
    <SwipeToast
      title={title}
      description={description}
      icon={<CheckCircle2 size={20} />}
      onClose={onClose}
      background="#0f172a"
      color="#ffffff"
      fuseColor="#3ca0de"
      duration={7000}
      closeButton
      className="!bottom-24 !text-base"
    />
  )
}
