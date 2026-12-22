// Maakt de waarde voor SUPER_ADMIN_PASSWORD_HASH (scrypt). Gebruik:
//   node scripts/hash-super-password.mjs            (vraagt het wachtwoord, typen is onzichtbaar)
//   node scripts/hash-super-password.mjs "wachtwoord"   (let op: blijft dan in de opdrachtgeschiedenis staan)
// Zet de uitvoer in .env.local en in Coolify. Het wachtwoord zelf wordt nergens opgeslagen.
import crypto from "node:crypto"
import readline from "node:readline"

const N = 16384, r = 8, p = 1, KEYLEN = 64

function ask(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true })
    const write = rl._writeToOutput
    rl._writeToOutput = (s) => { if (s.includes(question)) write.call(rl, s) }
    rl.question(question, (answer) => { rl.close(); process.stdout.write("\n"); resolve(answer) })
  })
}

const password = process.argv[2] ?? (await ask("Wachtwoord: "))
if (!password || password.length < 12) {
  console.error("Kies een wachtwoord van minimaal 12 tekens.")
  process.exit(1)
}
const salt = crypto.randomBytes(16)
const hash = crypto.scryptSync(password, salt, KEYLEN, { N, r, p, maxmem: 128 * N * r * 2 })
console.log(`SUPER_ADMIN_PASSWORD_HASH=scrypt:${N}:${r}:${p}:${salt.toString("base64url")}:${hash.toString("base64url")}`)
