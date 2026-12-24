"use client"

import FoldSend from "@/components/reactbits/FoldSend"

/** Verstuurknop van de formulieren. `onSend` moet een fout gooien als het niet lukt. */
export default function SendButton({ label, onSend, onSuccess }) {
  return (
    <div className="flex justify-center">
      <FoldSend
        label={label}
        pendingLabel="Versturen…"
        successLabel="Verstuurd"
        retryLabel="Opnieuw versturen"
        onSend={onSend}
        onSuccess={onSuccess}
        width={300}
        height={56}
        radius={12}
        foldDuration={320}
        flightDuration={380}
        background="var(--primary)"
        color="var(--primary-foreground)"
        successColor="var(--primary-foreground)"
        errorColor="var(--primary-foreground)"
      />
    </div>
  )
}
