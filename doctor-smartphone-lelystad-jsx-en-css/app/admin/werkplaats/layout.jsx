import { requireModule } from "@/lib/require-module"

// Tweede slot naast de proxy: bij een uitgeschakelde module komt de pagina niet eens tot renderen.
export default async function Layout({ children }) {
  await requireModule("werkplaats")
  return children
}
