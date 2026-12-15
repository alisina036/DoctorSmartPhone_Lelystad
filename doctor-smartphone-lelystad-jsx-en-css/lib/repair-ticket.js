// Gedeelde regels voor reparatietickets (admin, bon en e-mail). Geen server-only code, dus ook in client-componenten te gebruiken.

export const TICKET_STATUSES = ["ingenomen", "in_reparatie", "wacht_op_onderdeel", "klaar", "opgehaald"]

export const TICKET_LABEL = {
  ingenomen: "Ingenomen",
  in_reparatie: "In reparatie",
  wacht_op_onderdeel: "Wacht op onderdeel",
  klaar: "Klaar om op te halen",
  opgehaald: "Opgehaald",
}

export const TICKET_STYLE = {
  ingenomen: "bg-gray-100 text-gray-700",
  in_reparatie: "bg-blue-50 text-blue-800",
  wacht_op_onderdeel: "bg-amber-50 text-amber-800",
  klaar: "bg-green-50 text-green-800",
  opgehaald: "bg-gray-50 text-gray-500",
}

/** Statussen waarbij het toestel nog bij ons ligt. */
export const OPEN_TICKET_STATUSES = ["ingenomen", "in_reparatie", "wacht_op_onderdeel", "klaar"]

export const ticketAmountLabel = (amount, euro) => (amount === null || amount === undefined ? "Nader te bepalen" : euro(amount))
