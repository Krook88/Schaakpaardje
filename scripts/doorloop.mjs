/**
 * De app spelen als kind, en controleren of hij zich gedraagt.
 *
 *   npm run build
 *   npm run doorloop
 *
 * Dit bestaat omdat er een hele soort fouten is die de gewone controles niet zien.
 * `npm run check` kijkt naar types, naar de content en naar losse functies — en dat
 * werkt: de contentcontrole heeft echte fouten in de stellingen gevonden. Maar vijf
 * fouten op één avond kwamen er ongehinderd doorheen, en het waren stuk voor stuk
 * fouten die pas ontstaan als je de app daadwerkelijk gebruikt:
 *
 *   · Het lesscherm tekende de antwoorden van een quiz in een andere volgorde dan de
 *     lesmotor ze nakeek. Een kind dat het goede plaatje aantikte kreeg te horen dat
 *     het fout was. Beide lijsten bestonden, beide waren geldig, en het verschil zat
 *     in één woord in de JSX. Geen enkele test die naar functies kijkt, ziet dat.
 *   · De opdracht in Pips ballon werd overschreven door de fouttip en kwam nooit
 *     terug. Dat is pas te zien nadat je expres een fout hebt gemaakt.
 *   · Een minispel had geen einde: bij niveau zes bleef het rondjes uitdelen.
 *
 * Vandaar deze doorloop. Hij maakt geen schermafbeeldingen om naar te kijken — dat
 * doet de layout-reviewer — maar hij bewéért dingen, en valt om als ze niet kloppen.
 * De regels hieronder zijn allemaal geleerd van een echte fout.
 */
import { chromium } from 'playwright'
import { spawn, spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'node:net'

const URL = process.env.DOORLOOP_URL ?? 'http://localhost:4173'
const CHROMIUM = process.env.CHROMIUM_PAD ?? '/opt/pw-browsers/chromium'

const uitkomsten = []
const meld = (naam, goed, uitleg = '') => {
  uitkomsten.push({ naam, goed, uitleg })
  console.log(`${goed ? '  ✓' : '  ✗'} ${naam}${uitleg ? ` — ${uitleg}` : ''}`)
}

const browser = await chromium.launch({ executablePath: CHROMIUM })
const context = await browser.newContext({ viewport: { width: 420, height: 950 } })
const page = await context.newPage()

/**
 * Fouten in de console zijn altijd fout, ook als het scherm er goed uitziet.
 *
 * Met één uitzondering, en die is met opzet: staan er geen opnames klaar, dan bestaan
 * `audio/manifest.json` en `sfx/manifest.json` niet en geeft de browser een 404. Dat is
 * precies de bedoeling — de app valt dan netjes terug op de stem van het apparaat, en
 * die lege manifesten meeleveren zou de opnames op de server juist onbruikbaar maken
 * (zie scripts/hosting-klaar.ts). Zou ik ze hier laten meetellen, dan zou de doorloop
 * altijd rood staan en gaat er niemand meer naar kijken.
 */
// Ook het manifest van een tweede stem (audio/berend/manifest.json): zolang die stem niet
// is ingesproken bestaat het niet, en verbergt het ouderscherm de stemkeuze.
// Ook de namenpakketjes (audio/namen/t.json): die staan niet in git en lokaal dus niet klaar.
const VERWACHTE_404 = /(audio(\/[\w-]+)?|sfx)\/manifest\.json|audio(\/[\w-]+)?\/namen\/[a-z]\.json/
const consolefouten = []
page.on(
  'console',
  (m) => m.type() === 'error' && !VERWACHTE_404.test(m.location()?.url ?? '') && consolefouten.push(m.text()),
)
page.on('pageerror', (e) => consolefouten.push(`PAGEERROR: ${e.message}`))

const ballon = async () =>
  (await page.locator('[class*=ballon]').first().innerText().catch(() => '')).split('\n')[0].trim()

/**
 * Lost het rekenslot op dat op `p` openstaat. Geeft false als er geen som staat.
 * Eén plek, zodat de drie stappen die erlangs moeten niet uit elkaar lopen.
 */
async function losRekenslot(p) {
  const som = await p.getByText(/Hoeveel is \d+ × \d+/).innerText().catch(() => '')
  const m = som.match(/(\d+) × (\d+)/)
  if (!m) return false
  await p.getByRole('textbox').fill(String(Number(m[1]) * Number(m[2])))
  await p.getByRole('button', { name: 'Verder' }).click()
  return true
}

async function nieuwProfiel(leeftijd = 6) {
  await page.goto(URL, { waitUntil: 'networkidle' })
  await page.getByRole('textbox').first().fill('Testkind')
  const jaar = page.getByRole('button', { name: String(leeftijd), exact: true })
  if (await jaar.count()) await jaar.click()
  await page.getByRole('button', { name: /Beginnen/ }).click()
  await page.waitForTimeout(700)
}

/* ------------------------------------------------------------------ *
 * 1. De opdracht komt terug na een fout.
 *
 * Pips ballon is de enige plek waar staat wat er moet gebeuren. Werd hij
 * overschreven door de fouttip, dan kon een kind dat niet leest nergens meer
 * terugvinden wat de bedoeling was — en juist wie een fout maakte heeft dat nodig.
 * ------------------------------------------------------------------ */
/** Hoeveel velden er in dit rondje van "Vind het veld" te vinden zijn ("0 van de N"). */
const teVinden = async () =>
  Number((await page.getByText(/van de \d+/).first().innerText().catch(() => '')).match(/van de (\d+)/)?.[1] ?? 0)

/** Een rondje met meer dan één veld: dan begint een toevallig goede tik geen nieuw rondje. */
async function rondjeMetMeerDanEen() {
  for (let i = 0; i < 10 && (await teVinden()) < 2; i++) {
    await page.getByRole('button', { name: /Ander rondje/ }).click()
    await page.waitForTimeout(700)
  }
  return (await teVinden()) >= 2
}

async function opdrachtKomtTerug() {
  await page.goto(`${URL}/spel/vind-het-veld/`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(900)
  // Een "mis"-tik kan toevallig het laatste goede veld raken; dan begon er een nieuw
  // rondje met een andere opdracht en faalde deze regel zonder dat er iets mis was.
  if (!(await rondjeMetMeerDanEen())) return meld('opdracht komt terug na een fout', false, 'geen rondje met meer dan één veld')
  const opdracht = await ballon()
  if (!opdracht) return meld('opdracht komt terug na een fout', false, 'geen opdracht gevonden')

  // Net zo lang misklikken tot Pip reageert met een tip.
  let getipt = ''
  for (const veld of ['a1', 'a2', 'a3', 'b1', 'b2', 'h8', 'h7', 'g8', 'g7']) {
    await page.locator(`[data-square="${veld}"]`).click()
    await page.waitForTimeout(350)
    const nu = await ballon()
    if (nu && nu !== opdracht) {
      getipt = nu
      break
    }
  }
  if (!getipt) return meld('opdracht komt terug na een fout', false, 'geen enkele misklik gaf een tip')

  await page.waitForTimeout(4500)
  const terug = await ballon()
  meld(
    'opdracht komt terug na een fout',
    terug === opdracht,
    terug === opdracht ? '' : `bleef "${terug}" staan in plaats van "${opdracht}"`,
  )
}

/* ------------------------------------------------------------------ *
 * 2. Een minispel houdt een keer op.
 *
 * Zonder einde is het geen spel maar een lopende band: er is geen moment waarop een
 * kind klaar is, en dus ook geen moment om trots op te zijn.
 * ------------------------------------------------------------------ */
async function minispelEindigt() {
  await page.goto(`${URL}/spel/vind-het-veld/`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(800)

  // Met het tipje kom je er altijd: hij wijst steeds een veld aan dat nog open staat.
  for (let rondje = 0; rondje < 12; rondje++) {
    if (await page.getByRole('button', { name: /Nog een keer/ }).count()) break
    for (let i = 0; i < 15; i++) {
      const tip = page.getByRole('button', { name: /Tipje/ })
      if (!(await tip.count()) || (await tip.isDisabled())) break
      await tip.click()
      await page.waitForTimeout(220)
      const veld = await page.locator('[class*=glow]').first().getAttribute('data-square').catch(() => null)
      if (!veld) break
      await page.locator(`[data-square="${veld}"]`).click()
      await page.waitForTimeout(300)
    }
    await page.waitForTimeout(2600)
  }
  const uit = await page.getByRole('button', { name: /Nog een keer/ }).count()
  meld('een minispel eindigt', uit > 0, uit ? '' : 'na twaalf rondjes nog geen eindscherm')
}

/* ------------------------------------------------------------------ *
 * 3. Het goede quizantwoord wordt goed gerekend.
 *
 * Het scherm tekende de antwoorden in de ene volgorde en de lesmotor keek de andere
 * na, omdat de antwoorden geschud worden. Wie het goede plaatje aantikte kreeg te
 * horen dat het fout was. In een app die geen kind mag straffen is dat de ergste
 * fout die er is, en hij is alleen zo te vinden: door hem echt aan te tikken.
 * ------------------------------------------------------------------ */
async function quizRekentGoedGoed() {
  await page.goto(`${URL}/les/weide-3/`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(700)
  for (let i = 0; i < 8; i++) {
    const door = page.getByRole('button', { name: /^(Verder|Ik ga het proberen)/ })
    if (!(await door.count())) break
    await door.first().click()
    await page.waitForTimeout(450)
  }
  // Doorwerken tot de quiz "Welk veld is rechtsonder?" in beeld staat.
  const antwoorden = {
    'veld rechtsonder aan': ['h1'],
    'vier de hoeken': ['a1', 'h1', 'a8', 'h8'],
    'hoeken zijn licht': ['h1', 'a8'],
    'veld linksonder': ['a1'],
  }
  for (let ronde = 0; ronde < 10; ronde++) {
    const goed = page.getByRole('button', { name: /een licht veld/ })
    if (await goed.count()) {
      await goed.first().click()
      await page.waitForTimeout(1200)
      const na = await ballon()
      // Fout gerekend? Dan zegt Pip iets corrigerends in plaats van iets prijzends.
      const afgekeurd = /niet|bijna|nee|hm|kijk goed|wit rechts/i.test(na)
      return meld(
        'een goed quizantwoord telt als goed',
        !afgekeurd,
        afgekeurd ? `Pip zei "${na}" op het juiste antwoord` : '',
      )
    }
    const vraag = await ballon()
    const treffer = Object.entries(antwoorden).find(([stuk]) => vraag.includes(stuk))
    if (!treffer) break
    for (const veld of treffer[1]) {
      await page.locator(`[data-square="${veld}"]`).click()
      await page.waitForTimeout(250)
    }
    await page.waitForTimeout(2000)
  }
  meld('een goed quizantwoord telt als goed', false, 'de quiz nooit bereikt')
}

/* ------------------------------------------------------------------ *
 * 4. Geen enkel scherm is een doodlopende weg.
 *
 * Een kind dat niet leest kan niet bedenken dat het terug moet met de browserknop.
 * Overal moet minstens één knop of link staan die ergens heen gaat.
 * ------------------------------------------------------------------ */
async function altijdEenUitweg() {
  const schermen = ['/', '/kaart/', '/lessen/', '/over/', '/schaakregels/', '/schaakregels/paard/', '/schaakclub/', '/stal/', '/spelen/', '/opfrissen/', '/ouders/', '/les/weide-1/']
  const zonder = []
  const zonderKop = []
  const metTeken = []
  for (const pad of schermen) {
    await page.goto(URL + pad, { waitUntil: 'networkidle' })
    await page.waitForTimeout(500)
    const knoppen = await page.locator('a[href], button:not([disabled])').count()
    if (knoppen === 0) zonder.push(pad)
    // Precies één hoofdkop: de bovenbalk had een h2, zodat een schermlezer op de kaart,
    // de stal of een les geen h1 vond. Hier ook geteld, want het scheelt een rondje laden.
    const h1 = await page.locator('h1').count()
    // Een schaakteken als letter wordt op een iPhone een emoji; het hoort een tekening te
    // zijn (board/Stuk.tsx, MetStukken).
    if (/[♔-♟]/u.test(await page.locator('body').innerText())) metTeken.push(pad)
    if (h1 !== 1) zonderKop.push(`${pad} (${h1})`)
  }
  meld('elk scherm heeft een uitweg', zonder.length === 0, zonder.join(', '))
  meld('nergens een schaakteken als letter: de stukken zijn getekend', metTeken.length === 0, metTeken.join(', '))
  meld('elk scherm heeft precies één hoofdkop', zonderKop.length === 0, zonderKop.join(', '))
}

/* ------------------------------------------------------------------ *
 * 4b. Het uitlegbord speelt, en stopt als je pauze drukt.
 *
 * De schaakregelpagina's leggen alles uit met een bord dat zichzelf afspeelt. Een
 * bord dat blijft stilstaan valt in de contentcontrole niet op, want de stappen staan
 * gewoon in de HTML; en een pauzeknop die niets doet ook niet. Bij de rokade moet
 * bovendien de toren meeverhuizen, en dat zie je alleen als het bord echt speelt.
 * ------------------------------------------------------------------ */
async function uitlegbordSpeelt() {
  const naam = 'het uitlegbord speelt af en pauzeert'
  await page.goto(`${URL}/schaakregels/rokade/`, { waitUntil: 'networkidle' })
  const bord = page.locator('#rokade-kort-lang')
  await bord.scrollIntoViewIfNeeded()
  const stap = () => bord.locator('li[aria-current="step"]').innerText()
  const eerst = await stap()
  await page.waitForTimeout(4500)
  const later = await stap()
  if (eerst === later) return meld(naam, false, 'na 4,5 seconde nog steeds de eerste stap')
  await bord.getByRole('button', { name: 'Pauze' }).click()
  const stil = await stap()
  await page.waitForTimeout(7000)
  if ((await stap()) !== stil) return meld(naam, false, 'het bord liep door na pauze')
  // Met de hand naar de korte rokade: de toren hoort nu op f1 te staan, niet meer op h1.
  await bord.getByRole('button', { name: /Korte rokade/ }).click()
  await page.waitForTimeout(800)
  const torens = await bord.evaluate((el) => {
    const b = el.querySelector('[role="img"]').getBoundingClientRect()
    return [...el.querySelectorAll('[role="img"] > span[aria-hidden]')]
      .filter((s) => s.querySelector('[data-stuk$="r"]') && getComputedStyle(s).opacity !== '0')
      .map((s) => {
        const r = s.getBoundingClientRect()
        return `${'abcdefgh'[Math.round((r.left - b.left) / r.width)]}${8 - Math.round((r.top - b.top) / r.height)}`
      })
  })
  const goed = torens.includes('f1') && !torens.includes('h1')
  meld(naam, goed, goed ? '' : `torens op ${torens.join(', ')}`)
}

/* ------------------------------------------------------------------ *
 * 4c. Half in beeld: ▶ zegt de waarheid, en een tik erop speelt af.
 *
 * Het bord speelt vanzelf pas als het voor 60% in beeld is. Dwars op een telefoon kwam
 * het terugblikbord na een partij daar nooit aan: het bleef op stap 1 staan, de knop
 * stond intussen op ❚❚, en een tik daarop zette hem juist op pauze (achtenzestigste
 * review, layout 1). Hier nagebootst met een uitlegbord dat maar half in beeld staat.
 * ------------------------------------------------------------------ */
async function uitlegbordHalfInBeeld() {
  const naam = 'uitlegbord half in beeld: knop toont ▶ en een tik speelt af'
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 } })
  const p = await ctx.newPage()
  await p.goto(`${URL}/schaakregels/rokade/`, { waitUntil: 'networkidle' })
  const bord = p.locator('#rokade-kort-lang')
  // Het bord zo neerzetten dat de bovenkant net onder de helft van het scherm begint.
  await bord.locator('[role="img"]').evaluate((el) => {
    const r = el.getBoundingClientRect()
    window.scrollBy(0, r.top - window.innerHeight * 0.55)
  })
  await p.waitForTimeout(600)
  const knop = bord.getByRole('button', { name: /Afspelen|Pauze/ })
  const label = await knop.getAttribute('aria-label')
  if (label !== 'Afspelen') {
    await ctx.close()
    return meld(naam, false, `stilstaand bord toonde "${label}"`)
  }
  const stap = () => bord.locator('li[aria-current="step"]').innerText()
  const eerst = await stap()
  await knop.click()
  await p.waitForTimeout(4500)
  const later = await stap()
  await ctx.close()
  meld(naam, eerst !== later, eerst !== later ? '' : 'na ▶ nog steeds de eerste stap')
}

/* ------------------------------------------------------------------ *
 * 0. Een nieuwe bezoeker schrikt niet van een pratend paardje.
 *
 * Op de welkomstpagina begon Pip vanzelf te praten. Omdat de browser geluid
 * tegenhoudt tot er getikt is, gebeurde dat bij de eerste tik op wat dan ook: in
 * het naamveld, op een plaatje. Nu zwijgt hij daar tot je op de luidspreker tikt,
 * en praat hij pas vanzelf na "Beginnen". Gemeld door Kaj.
 * ------------------------------------------------------------------ */
async function pipZwijgtBijBinnenkomst() {
  const naam = 'nieuwe bezoeker hoort Pip pas als hij erom vraagt'
  const ctx = await browser.newContext({ viewport: { width: 420, height: 950 } })
  // Tel alles wat Pip zegt, via de apparaatstem én via opnames.
  await ctx.addInitScript(() => {
    window.__gezegd = []
    const s = window.speechSynthesis
    if (s) {
      const echt = s.speak.bind(s)
      s.speak = (u) => {
        window.__gezegd.push(u.text)
        echt(u)
      }
    }
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      window.__gezegd.push(this.src)
      return play.call(this)
    }
  })
  const p = await ctx.newPage()
  const gezegd = () => p.evaluate(() => window.__gezegd.length)
  await p.goto(URL, { waitUntil: 'networkidle' })
  await p.waitForTimeout(800)
  await p.getByRole('textbox').first().click()
  await p.getByRole('textbox').first().fill('Testkind')
  await p.waitForTimeout(800)
  const vooraf = await gezegd()
  await p.getByRole('button', { name: 'Zeg het nog eens' }).first().click()
  await p.waitForTimeout(500)
  const naLuidspreker = await gezegd()
  await p.getByRole('button', { name: /Beginnen/ }).click()
  await p.waitForTimeout(1200)
  const naBeginnen = await gezegd()
  // En wie later terugkomt, schrikt ook niet: de site opnieuw openen met het profiel
  // er al, en dan ergens op tikken. Ook gemeld door Kaj: "ik schrik iedere keer".
  await p.reload({ waitUntil: 'networkidle' })
  await p.waitForTimeout(800)
  await p.getByRole('heading', { name: /Hoi Testkind/ }).click()
  await p.waitForTimeout(800)
  const terugkomst = await gezegd()
  await ctx.close()
  if (vooraf > 0) return meld(naam, false, `Pip praatte al ${vooraf} keer voordat er iets gevraagd werd`)
  if (naLuidspreker === 0) return meld(naam, false, 'de luidspreker deed niets')
  if (naBeginnen <= naLuidspreker) return meld(naam, false, 'na Beginnen zei Pip niets')
  meld(naam, terugkomst === 0, terugkomst === 0 ? '' : `bij terugkomst praatte Pip vanzelf (${terugkomst} keer)`)
}

/* ------------------------------------------------------------------ *
 * 7. Een zet die niet mag, krijgt geen fouttip over een zet die wel mag.
 *
 * In "uit schaak: drie manieren" stapte een kind met zijn koning opzij, op de rij van
 * de toren. Dat mag niet, maar Pip zei "Dat was er iets tussen zetten" of zelfs "Je
 * koning is veilig". De fouttip van een opgave gaat over een zet die wél mag en de
 * verkeerde manier is. Zevende review, door alle drie de reviewers gevonden.
 * ------------------------------------------------------------------ */
async function onmogelijkeZetKrijgtRegelzin() {
  const naam = 'een zet waarna je nog schaak staat, krijgt de regel en niet de fouttip'
  await page.goto(`${URL}/les/schaak-3/`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(600)
  // Door de uitleg heen: "Verder" tot de knop naar Meedoen er staat.
  for (let i = 0; i < 10 && !(await page.getByRole('button', { name: /Ik ga het proberen/ }).count()); i++) {
    await page.getByRole('button', { name: /Verder/ }).first().click().catch(() => {})
    await page.waitForTimeout(400)
  }
  await page.getByRole('button', { name: /Ik ga het proberen/ }).click()
  await page.waitForTimeout(600)
  // Meedoen: toren op a1 geeft schaak aan de koning op e1. Kd1 mag niet.
  await page.locator('[data-square="e1"]').click()
  await page.waitForTimeout(200)
  await page.locator('[data-square="d1"]').click()
  await page.waitForTimeout(500)
  const zin = await ballon()
  meld(naam, /nog steeds schaak/.test(zin), /nog steeds schaak/.test(zin) ? '' : `Pip zei "${zin}"`)
}

/* ------------------------------------------------------------------ *
 * 8. Na een tipje komt de opdracht terug.
 *
 * In "Vind het veld" verving het tipje de opdracht, en die kwam het hele rondje niet
 * meer terug. Het kind moest nog twee stukken vinden zonder te weten welke.
 * ------------------------------------------------------------------ */
async function opdrachtKomtTerugNaTipje() {
  const naam = 'opdracht komt terug na een tipje'
  await page.goto(`${URL}/spel/vind-het-veld/`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(900)
  // Alleen een rondje met meer dan één veld te vinden: wijst het tipje het laatste
  // veld aan, dan begint er een nieuw rondje met een andere opdracht, en dan meet deze
  // regel iets anders dan bedoeld. Zo faalde hij eerst af en toe zonder dat er iets mis was.
  if (!(await rondjeMetMeerDanEen())) return meld(naam, false, 'geen rondje met meer dan één veld gevonden (of de teller "x van de N" staat er niet meer)')
  const opdracht = await ballon()
  await page.getByRole('button', { name: /Tipje/ }).click()
  await page.waitForTimeout(300)
  const veld = await page.locator('[class*=glow]').first().getAttribute('data-square').catch(() => null)
  if (!veld) return meld(naam, false, 'het tipje wees niets aan')
  await page.locator(`[data-square="${veld}"]`).click()
  await page.waitForTimeout(5000)
  const terug = await ballon()
  // Was dit het laatste veld, dan is het rondje klaar en mag er iets anders staan.
  const klaar = await page.getByRole('button', { name: /Nog een keer/ }).count()
  const goed = klaar > 0 || terug === opdracht
  meld(naam, goed, goed ? '' : `"${terug}" in plaats van "${opdracht}"`)
}

/* ------------------------------------------------------------------ *
 * 9. Na een gespeeld minispel telt de dag als geoefend.
 *
 * De teller zit in de opslag en is daar getest, maar de koppeling vanuit het
 * minispelscherm niet. Draait direct na `minispelEindigt`, dat zes rondjes haalt.
 * ------------------------------------------------------------------ */
async function dagTeltNaMinispel() {
  const naam = 'na een minispel staat er een dag geoefend'
  await page.goto(URL, { waitUntil: 'networkidle' })
  await page.waitForTimeout(600)
  const tekst = await page.locator('main').first().innerText()
  const goed = /📅\s*1 dag/.test(tekst)
  meld(naam, goed, goed ? '' : 'geen "📅 1 dag" op het beginscherm')
}

/* ------------------------------------------------------------------ *
 * 10. Samen spelen: de uitslag hoort bij een kleur, niet bij "jij".
 *
 * Won zwart, dan kreeg het kind van dit profiel "verloren" te horen, ook als het zelf
 * zwart speelde. Nu kiest het tweede kind wie het is, draait het bord mee, en staat
 * er wie er wint. Gespeeld met het snelste mat dat er is.
 * ------------------------------------------------------------------ */
async function samenSpelenKentDeWinnaar() {
  const naam = 'samen spelen: zet blijft staan, bord draait, winnaar heeft een naam, telt één keer'
  await page.goto(`${URL}/spelen/samen/`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(600)
  await page.getByRole('button', { name: 'Kies vos' }).click()
  await page.getByRole('button', { name: 'Beginnen', exact: true }).click()
  await page.waitForTimeout(400)
  const zet = async (a, z) => {
    await page.locator(`[data-square="${a}"]`).click()
    await page.locator(`[data-square="${z}"]`).click()
    await page.waitForTimeout(1300)
  }
  // Tik direct na de zet nog eens op dezelfde plekken, zoals een kind dat denkt dat het
  // niet lukte. Eerst draaide het bord meteen en deed dat de zet van het andere kind.
  const plek = async (v) => {
    const b = await page.locator(`[data-square="${v}"]`).boundingBox()
    return [b.x + b.width / 2, b.y + b.height / 2]
  }
  const [ax, ay] = await plek('d2')
  const [bx, by] = await plek('d4')
  await page.locator('[data-square="d2"]').click()
  await page.locator('[data-square="d4"]').click()
  await page.mouse.click(ax, ay)
  await page.mouse.click(bx, by)
  await page.waitForTimeout(1300)
  // Na één witte zet hoort zwart aan zet te zijn. Draaide het bord meteen, dan werd de
  // tweede tik op een gedraaid bord e7-e5, en was wit weer aan de beurt.
  const beurt = await page.getByText(/is aan zet \((wit|zwart)\)/).first().innerText().catch(() => '')
  if (!/\(zwart\)/.test(beurt)) return meld(naam, false, `een dubbele tik na de zet deed ook de zet van zwart ("${beurt}")`)
  const gedraaid = (await page.locator('[data-square]').first().getAttribute('data-square')) === 'h1'
  if (!gedraaid) return meld(naam, false, 'het bord draaide niet naar zwart')
  // Snelste mat, met wit dat al d4 speelde: 1.d4 e5 2.g4 ... wit heeft geen snel mat
  // tegen zich, dus speel opnieuw vanaf het begin.
  await page.getByRole('button', { name: /Nog een keer/ }).first().click()
  await page.waitForTimeout(500)
  await zet('f2', 'f3')
  await zet('e7', 'e5')
  await zet('g2', 'g4')
  await zet('d8', 'h4')
  const kop = (await page.locator('.card h2').first().innerText().catch(() => '')).replace(/\s+/g, ' ')
  // Het maatje staat er sinds ronde 50 als tekening, niet meer als emoji.
  const vosErbij = await page.locator('.card h2 img[src*="maatje-vos"]').first().count()
  if (!/Vos wint/.test(kop) || !vosErbij) return meld(naam, false, `de uitslag zei "${kop}", tekening ${vosErbij ? 'ja' : 'nee'}`)
  // Terugnemen na mat en opnieuw mat zetten is nog steeds één partij.
  await page.getByRole('button', { name: /Terugnemen/ }).click()
  await page.waitForTimeout(1300)
  await zet('d8', 'h4')
  const telling = await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('schaakmaatje-v1')).state
    const g = s.gespeeld[s.actiefId] ?? {}
    return (g.gewonnen ?? 0) + (g.verloren ?? 0) + (g.remise ?? 0)
  })
  meld(naam, telling === 1, `na terugnemen en opnieuw mat stonden er ${telling} partijen`)
}

/* ------------------------------------------------------------------ *
 * 11. Op afstand: één zet, dan op slot; versturen achter het rekenslot; de link
 * werkt aan de andere kant, en een kapotte link geeft een uitweg.
 * ------------------------------------------------------------------ */
async function opAfstandSpelen() {
  const naam = 'op afstand: een zet, op slot, link via het rekenslot, werkt bij het vriendje'
  await page.goto(`${URL}/spelen/afstand/`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(600)
  await page.locator('[data-square="e2"]').click()
  await page.locator('[data-square="e4"]').click()
  await page.waitForTimeout(300)
  if (!(await page.locator('[data-square="d2"]').isDisabled())) return meld(naam, false, 'na de zet kon er nog een zet bij')
  // Verversen (iOS doet dat zelf bij het wisselen van app) mag het slot niet opheffen:
  // anders deed het kind ook de zet van het vriendje.
  await page.reload({ waitUntil: 'networkidle' })
  await page.waitForTimeout(600)
  if (!(await page.locator('[data-square="d2"]').isDisabled())) return meld(naam, false, 'na verversen kon het kind ook de zet van het vriendje doen')
  // En dan staat er dat je moet wachten, niet nog eens "versturen" als opdracht.
  const wacht = await page.locator('p.muted[aria-live=polite]').innerText().catch(() => '')
  if (!/Wachten op/.test(wacht)) return meld(naam, false, `na verversen geen wachtstand ("${wacht}")`)
  await page.getByRole('button', { name: /versturen/ }).click()
  await page.waitForTimeout(300)
  if (!(await losRekenslot(page))) return meld(naam, false, 'versturen ging niet langs het rekenslot')
  await page.waitForTimeout(400)
  const link = await page.getByRole('textbox', { name: 'Link met de zet' }).inputValue().catch(() => '')
  if (!/\/spelen\/afstand\/#[A-Za-z0-9_-]+$/.test(link)) return meld(naam, false, `geen bruikbare link ("${link}")`)
  // Aan de andere kant: een aparte browser met eigen opslag, zoals een tweede apparaat.
  // Een tabblad in dezelfde browser deelt de opslag, en herkent de link als eigen link.
  const anderApparaat = await browser.newContext({ viewport: { width: 420, height: 950 } })
  const ander = await anderApparaat.newPage()
  await ander.goto(link.replace(/^https?:\/\/[^/]+/, URL), { waitUntil: 'networkidle' })
  await ander.waitForTimeout(600)
  const beurt = await ander.locator('p.muted[aria-live=polite]').innerText().catch(() => '')
  const omgedraaid = (await ander.locator('[data-square]').first().getAttribute('data-square')) === 'h1'
  const e4 = (await ander.locator('[data-square="e4"] [data-stuk]').count()) > 0
  await ander.goto(`${URL}/spelen/afstand/#rommel`, { waitUntil: 'networkidle' })
  await ander.waitForTimeout(400)
  const uitweg = await ander.getByRole('link', { name: /nieuwe partij/ }).count()
  await anderApparaat.close()
  const goed = /\(zwart\)/.test(beurt) && omgedraaid && e4 && uitweg > 0
  meld(naam, goed, goed ? '' : `beurt "${beurt}", gedraaid ${omgedraaid}, e4 ${e4}, uitweg ${uitweg}`)
}

/* ------------------------------------------------------------------ *
 * 12. De oudste groep kiest zelf waar een pion in verandert.
 *
 * Eerst werd een pion altijd een dame. Voor kinderen in de modus schaker (8 tot 10)
 * komt er nu een keuze; jongere kinderen houden de dame. Samen spelen, zodat beide
 * kanten met de hand gaan: wit loopt met de a-pion door en slaat op a8.
 * ------------------------------------------------------------------ */
async function promotieMetKeuze() {
  const naam = 'modus schaker: bij promotie kies je het stuk (hier een paard)'
  // De modus in de opslag zetten; de volgende pagina leest hem in.
  const zetModus = async (m) => {
    await page.goto(URL, { waitUntil: 'networkidle' })
    return page.evaluate((m) => {
      const j = JSON.parse(localStorage.getItem('schaakmaatje-v1'))
      const prof = j.state.profielen.find((p) => p.id === j.state.actiefId)
      const oud = prof.modus
      prof.modus = m
      localStorage.setItem('schaakmaatje-v1', JSON.stringify(j))
      return oud
    }, m)
  }
  const was = await zetModus('schaker')
  await page.goto(`${URL}/spelen/samen/`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(600)
  await page.getByRole('button', { name: 'Beginnen', exact: true }).click()
  await page.waitForTimeout(400)
  const zet = async (a, z) => {
    await page.locator(`[data-square="${a}"]`).click()
    await page.locator(`[data-square="${z}"]`).click()
    await page.waitForTimeout(300)
    // Zwart krijgt aan het eind terecht een waarschuwing: wit gaat promoveren, wat zwart
    // ook doet. Dan tikt het kind "Toch doen".
    if (await page.getByRole('alertdialog').count()) await page.getByRole('button', { name: 'Toch doen' }).click()
    await page.waitForTimeout(1000)
  }
  // Zwart springt heen en weer met een paard: veilig, dus geen blunderwaarschuwing die
  // de regel zou ophouden.
  for (const [a, z] of [['a2', 'a4'], ['g8', 'f6'], ['a4', 'a5'], ['f6', 'g8'], ['a5', 'a6'], ['g8', 'f6'], ['a6', 'b7'], ['f6', 'g8']]) await zet(a, z)
  // Op telefoonmaat: op het grote doorloopscherm paste de kiezer onder het bord nog net.
  const groot = page.viewportSize()
  await page.setViewportSize({ width: 360, height: 640 })
  await page.locator('[data-square="b7"]').click()
  await page.locator('[data-square="a8"]').click()
  await page.waitForTimeout(400)
  const dialoog = page.getByRole('dialog', { name: /Wat wordt je pion/ })
  const kiezer = await dialoog.count()
  // Hij moet ook in beeld staan: onder het bord viel hij op een telefoon buiten het
  // scherm, en met het bord op slot leek de app dan vast te lopen.
  const vak = kiezer ? await dialoog.boundingBox() : null
  const hoogte = page.viewportSize()?.height ?? 0
  const inBeeld = Boolean(vak && vak.y >= 0 && vak.y + vak.height <= hoogte)
  if (kiezer) await page.getByRole('button', { name: 'Paard', exact: true }).click()
  await page.waitForTimeout(500)
  if (groot) await page.setViewportSize(groot)
  const opA8 = await page.locator('[data-square="a8"] [data-stuk]').getAttribute('data-stuk', { timeout: 2000 }).catch(() => null)
  await zetModus(was)
  meld(
    naam,
    kiezer > 0 && inBeeld && opA8 === 'wn',
    !kiezer ? 'er kwam geen keuze' : !inBeeld ? 'de keuze stond niet in beeld' : `op a8 staat "${opA8}"`,
  )
}

/**
 * 13. Het contactformulier zegt eerlijk dat versturen mislukte. Hier draait geen PHP, en
 * dan gaf de server 200 met de broncode terug: het formulier zei "Dank je wel" terwijl
 * het bericht nergens heen ging.
 */
async function contactformulierIsEerlijk() {
  const naam = 'contactformulier: zonder werkende server geen "verstuurd"'
  // Eerst de weg ernaartoe: de link onderaan de startpagina.
  await page.goto(URL, { waitUntil: 'networkidle' })
  const link = page.getByRole('link', { name: /^contact$/i }).first()
  if (!(await link.count())) return meld(naam, false, 'geen link naar contact op de startpagina')
  await link.click()
  await page.waitForURL(/\/contact\/$/)
  await page.getByLabel('Je bericht').fill('Een bericht uit de doorloop.')
  await page.getByRole('button', { name: 'Versturen' }).click()
  await page.waitForTimeout(800)
  const bedankt = await page.getByText('Dank je wel! Je bericht is verstuurd.').count()
  const fout = await page.getByRole('alert').filter({ hasText: 'Versturen lukte niet' }).count()
  meld(naam, !bedankt && fout > 0, bedankt ? 'het formulier zei "verstuurd"' : fout ? 'foutmelding verscheen' : 'geen melding')
}

/* ------------------------------------------------------------------ *
 * 14. Live met een vriendje: twee apparaten, één link, de zetten komen vanzelf over.
 *
 * Hier is PHP voor nodig (public/live/index.php). `npx serve` draait dat niet, dus
 * start de doorloop zelf PHP's eigen webserver op de gebouwde app. Zonder PHP op de
 * machine wordt dit stuk overgeslagen, en dat staat er dan ook.
 * ------------------------------------------------------------------ */
/** Vraag het systeem om een vrije poort, en geef hem meteen weer vrij. */
const vrijePoort = () =>
  new Promise((ok, fout) => {
    const srv = createServer()
    srv.once('error', fout)
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address()
      srv.close(() => ok(port))
    })
  })

async function liveMetEenVriendje() {
  const naam = 'live: link via het rekenslot, zetten komen over, verversen, meekijken, nog een keer'
  if (spawnSync('php', ['-v']).status !== 0) return console.log(`  - ${naam} — overgeslagen, geen PHP`)
  const data = mkdtempSync(join(tmpdir(), 'live-doorloop-'))
  // Een vrije poort, geen vaste: met 4176 vast faalde deze regel zodra een tweede
  // doorloop of een `npx serve` die poort al had (zevenenzestigste review, codebase 3).
  const poort = await vrijePoort()
  const BASIS = `http://127.0.0.1:${poort}`
  // Meer werkers: elk scherm houdt een kijkverzoek open (long polling), en intussen moet
  // er een zet door kunnen. Zonder dit handelt PHP's eigen server één verzoek tegelijk af.
  const php = spawn('php', ['-S', `127.0.0.1:${poort}`, '-t', 'out'], {
    stdio: 'ignore',
    env: { ...process.env, LIVE_DATA: data, PHP_CLI_SERVER_WORKERS: '8' },
  })
  const apparaten = []
  const nieuwApparaat = async () => {
    const ctx = await browser.newContext({ viewport: { width: 420, height: 950 } })
    apparaten.push(ctx)
    // Tel wat Pip hardop zegt (apparaatstem of een opname van Pip, niet de bordgeluiden).
    await ctx.addInitScript(() => {
      window.__gezegd = []
      const s = window.speechSynthesis
      if (s) {
        const echt = s.speak.bind(s)
        s.speak = (u) => {
          window.__gezegd.push(u.text)
          echt(u)
        }
      }
      const play = HTMLMediaElement.prototype.play
      HTMLMediaElement.prototype.play = function () {
        if (/\/audio\//.test(this.src)) window.__gezegd.push(this.src)
        return play.call(this)
      }
    })
    const p = await ctx.newPage()
    p.on('pageerror', (e) => consolefouten.push(`LIVE PAGEERROR: ${e.message}`))
    return p
  }
  // Niet wachten op 'networkidle': met long polling staat er altijd een kijkverzoek open.
  /** Wachten tot iets klopt; de schermen kijken elke anderhalve seconde. */
  const wacht = async (fn, ms = 6000) => {
    for (const eind = Date.now() + ms; Date.now() < eind; ) {
      if (await fn().catch(() => false)) return true
      await new Promise((r) => setTimeout(r, 200))
    }
    return false
  }
  const stuk = async (p, veld) => (await p.locator(`[data-square="${veld}"] [data-stuk]`).count()) > 0
  const magZetten = async (p, veld) => !(await p.locator(`[data-square="${veld}"]`).isDisabled())
  const zet = async (p, van, naar) => {
    await p.locator(`[data-square="${van}"]`).click()
    await p.locator(`[data-square="${naar}"]`).click()
  }
  try {
    for (let i = 0; i < 50; i++) {
      try {
        await fetch(`${BASIS}/`)
        break
      } catch {
        await new Promise((r) => setTimeout(r, 100))
      }
    }
    const a = await nieuwApparaat()
    await a.goto(`${BASIS}/spelen/live/`, { waitUntil: 'load' })
    await a.getByRole('button', { name: /Speellink maken/ }).click()
    if (!(await losRekenslot(a))) return meld(naam, false, 'de speellink ging niet langs het rekenslot')
    const veld = a.getByRole('textbox', { name: 'Speellink' })
    await veld.waitFor({ timeout: 5000 }).catch(() => {})
    const link = await veld.inputValue().catch(() => '')
    if (!/\/spelen\/live\/#[a-z2-9]{10}$/.test(link)) return meld(naam, false, `geen bruikbare speellink ("${link}")`)
    // Zonder vriendje nog geen zet: anders speelt het kind tegen niemand.
    if (await magZetten(a, 'e2')) return meld(naam, false, 'wit kon al zetten voor het vriendje er was')
    // Verversen terwijl je wacht: de link moet er nog staan, onder het bord (Kaj: eerst
    // het bord zien). Eerst was hij na verversen weg.
    await a.reload({ waitUntil: 'load' })
    const linkNa = a.getByRole('textbox', { name: 'Speellink' })
    if (!(await wacht(async () => (await linkNa.count()) > 0))) return meld(naam, false, 'na verversen was de speellink weg')
    const bordBoven = (await a.locator('[data-square]').first().boundingBox()).y
    if (bordBoven > (await linkNa.boundingBox()).y) return meld(naam, false, 'de speellink staat boven het bord')

    const b = await nieuwApparaat()
    await b.goto(link.replace(/^https?:\/\/[^/]+/, BASIS), { waitUntil: 'load' })
    const gedraaid = await wacht(async () => (await b.locator('[data-square]').first().getAttribute('data-square')) === 'h1')
    if (!gedraaid) return meld(naam, false, 'het vriendje kreeg het bord niet van de zwarte kant')
    if (!(await wacht(() => magZetten(a, 'e2')))) return meld(naam, false, 'wit merkte niet dat het vriendje er was')
    if (await a.getByRole('textbox', { name: 'Speellink' }).count()) return meld(naam, false, 'de speellink bleef staan toen het vriendje er was')

    // Pip praat niet na elke zet: "Nu jij!" staat alleen in de ballon (Kaj, 16 oktober).
    await a.waitForTimeout(800)
    const gezegdA = () => a.evaluate(() => window.__gezegd.length)
    const voorZetten = await gezegdA()
    await zet(a, 'e2', 'e4')
    if (!(await wacht(() => stuk(b, 'e4')))) return meld(naam, false, 'de zet van wit kwam niet over')
    if (!(await wacht(() => magZetten(b, 'e7')))) return meld(naam, false, 'zwart mocht niet zetten na wit')
    await zet(b, 'e7', 'e5')
    if (!(await wacht(() => stuk(a, 'e5')))) return meld(naam, false, 'de zet van zwart kwam niet over')
    await a.waitForTimeout(500)
    // Belangrijke zinnen mogen hardop (na verversen houdt de browser die vast tot de
    // eerste tik); de zinnen die bij elke zet terugkomen niet.
    const hardop = (await a.evaluate(() => window.__gezegd)).slice(voorZetten)
    const gewoon = hardop.filter((t) => /Nu jij|denkt je vriendje na/.test(t))
    if (gewoon.length) return meld(naam, false, `Pip zei bij gewone zetten iets hardop: ${JSON.stringify(gewoon)}`)

    // Verversen (iOS doet dat zelf bij het wisselen van app): zelfde kant, zelfde stand.
    await a.reload({ waitUntil: 'load' })
    if (!(await wacht(async () => (await stuk(a, 'e5')) && (await magZetten(a, 'f1')))))
      return meld(naam, false, 'na verversen was wit zijn partij kwijt')

    // Weglopen via "terug" en via de kaart terugkomen: de partij moet er nog zijn.
    // Layoutreview van 16 oktober, punt 1 (blokkerend).
    await a.goto(`${BASIS}/spelen/`, { waitUntil: 'load' })
    await a.getByRole('link', { name: /Live met een vriendje/ }).click()
    const verder = a.getByRole('button', { name: /▶️ Verder spelen/ })
    if (!(await wacht(async () => (await verder.count()) > 0))) return meld(naam, false, 'na weglopen en terugkomen was de partij niet terug te vinden')
    await verder.click()
    if (!(await wacht(async () => (await stuk(a, 'e5')) && (await magZetten(a, 'f1')))))
      return meld(naam, false, '"verder spelen" bracht wit niet terug in zijn partij')

    // Even geen verbinding, en dan weer wel: Pip mag niet blijven zeggen dat hij niemand
    // bereikt. Layoutreview van 16 oktober, punt 2.
    const ballonB = async () => (await b.locator('[class*=ballon]').first().innerText().catch(() => '')).split('\n')[0]
    await b.context().setOffline(true)
    // Een kijkverzoek dat al openstond, merkt pas iets als het afloopt (hooguit twintig
    // seconden wacht de server), dus ruim de tijd.
    const kwijt = await wacht(async () => /bereiken/.test(await ballonB()), 35000)
    await b.context().setOffline(false)
    const terugVerbinding = await wacht(async () => !/bereiken/.test(await ballonB()), 15000)
    if (!kwijt || !terugVerbinding) return meld(naam, false, `verbinding weg ${kwijt}, Pip daarna weer normaal ${terugVerbinding} ("${await ballonB()}")`)

    // Een derde met de link kijkt mee en kan niets aanraken.
    const c = await nieuwApparaat()
    await c.goto(link.replace(/^https?:\/\/[^/]+/, BASIS), { waitUntil: 'load' })
    if (!(await wacht(async () => /kijkt mee/.test(await c.locator('p.muted[aria-live=polite]').innerText()))))
      return meld(naam, false, 'een derde met de link kreeg geen meekijkstand')
    if (await magZetten(c, 'f1')) return meld(naam, false, 'een derde met de link kon zetten')

    // Herdersmat, dan nog een keer: kleuren wisselen.
    for (const [p, van, naar, ander, kijk] of [
      [a, 'f1', 'c4', b, 'c4'],
      [b, 'b8', 'c6', a, 'c6'],
      [a, 'd1', 'h5', b, 'h5'],
      [b, 'g8', 'f6', a, 'f6'],
    ]) {
      if (!(await wacht(() => magZetten(p, van)))) return meld(naam, false, `${van} kon niet zetten`)
      await zet(p, van, naar)
      if (!(await wacht(() => stuk(ander, kijk)))) return meld(naam, false, `${van}-${naar} kwam niet over`)
    }
    // Zwart is even weg (app weggeklikt) terwijl wit mat zet en meteen op "Nog een keer"
    // tikt. Zwart moet daarna tóch zien hoe het afliep, en pas dan door. Schaakreview
    // van 16 oktober, punt 1.
    if (!(await wacht(() => magZetten(a, 'h5')))) return meld(naam, false, 'wit kon de matzet niet doen')
    await b.context().setOffline(true)
    await zet(a, 'h5', 'f7')
    if (!(await wacht(async () => /wint/.test(await a.locator('p.muted[aria-live=polite]').innerText()))))
      return meld(naam, false, 'wit zag zijn eigen mat niet')
    await a.getByRole('button', { name: /🔁 Nog een keer/ }).click()
    await a.waitForTimeout(500)
    // Wie zelf op "Nog een keer" tikt, gaat meteen door: geen knop "Naar de nieuwe partij"
    // voor iets wat je zelf deed. Codebase-review 26, punt 2.
    if (await a.getByRole('button', { name: /▶️ Naar de nieuwe partij/ }).count())
      return meld(naam, false, 'wit tikte zelf op "Nog een keer" en kreeg toch "Naar de nieuwe partij"')
    await b.context().setOffline(false)
    const zagMat = await wacht(async () => /wint/.test(await b.locator('p.muted[aria-live=polite]').innerText()), 10000)
    if (!zagMat) return meld(naam, false, 'zwart sprong naar de nieuwe partij zonder de mat te zien')
    // En Pip zegt dan de uitslag, niet meer dat hij het vriendje niet bereikt: de mat kan
    // binnenkomen terwijl er net "geen verbinding" stond. Schaakreview 26, punt 1.
    const pipB = await wacht(async () => /gewonnen/i.test((await b.locator('[class*=ballon]').first().innerText().catch(() => ''))), 5000)
    if (!pipB) return meld(naam, false, `bij de mat zei Pip tegen zwart: "${(await b.locator('[class*=ballon]').first().innerText().catch(() => '')).split('\n')[0]}"`)
    if (!(await b.getByRole('button', { name: /▶️ Naar de nieuwe partij/ }).count())) return meld(naam, false, 'geen knop naar de nieuwe partij')
    await b.getByRole('button', { name: /▶️ Naar de nieuwe partij/ }).click()
    const gewisseld = await wacht(async () => (await a.locator('[data-square]').first().getAttribute('data-square')) === 'h1')
    const bWit = await wacht(() => magZetten(b, 'e2'))
    if (!(gewisseld && bWit)) return meld(naam, false, `na "nog een keer": wit nu zwart ${gewisseld}, zwart mag beginnen ${bWit}`)

    // Halverwege opnieuw: een kind dat nog niet kan matzetten moet eruit kunnen, en de
    // ander hoort dat er niemand verloren heeft. Schaakreview van 16 oktober, punt 2.
    await zet(b, 'e2', 'e4')
    if (!(await wacht(() => stuk(a, 'e4')))) return meld(naam, false, 'in de tweede partij kwam de zet niet over')
    await a.getByRole('button', { name: /↺ Nieuwe partij/ }).click()
    await a.getByRole('button', { name: /Ja, opnieuw/ }).click()
    const terug = await wacht(async () => (await b.locator('[data-square]').first().getAttribute('data-square')) === 'h1')
    const zinB = await b.locator('[class*=ballon]').first().innerText().catch(() => '')
    const goed = terug && /nieuwe partij/i.test(zinB) && (await wacht(() => magZetten(a, 'e2')))
    meld(naam, goed, goed ? '' : `halverwege opnieuw: bord gedraaid ${terug}, Pip zei "${zinB.split('\n')[0]}"`)
  } finally {
    for (const ctx of apparaten) await ctx.close()
    php.kill()
    rmSync(data, { recursive: true, force: true })
  }
}

/* ------------------------------------------------------------------ *
 * 15. Een tweede kind op hetzelfde apparaat.
 *
 * Het formulier om een profiel te maken stond alleen op het scherm zolang er nog
 * geen profiel was. Een broertje kon er dus niet bij, behalve door het eerste kind te
 * wissen. Gevraagd door Kaj. Nu via het ouderscherm, en daarna wissel je op de
 * startpagina.
 * ------------------------------------------------------------------ */
async function tweedeKind() {
  const naam = 'tweede kind: via het ouderscherm, formulier in beeld, terug kan, eigen maatje, wisselen'
  const naarFormulier = async () => {
    await page.goto(`${URL}/ouders/`, { waitUntil: 'networkidle' })
    if (!(await losRekenslot(page))) return 'geen rekenslot voor het ouderscherm'
    const knop = page.getByRole('button', { name: /Profiel voor nog een kind/ })
    if (!(await knop.count())) return 'geen knop voor een tweede kind in het ouderscherm'
    await knop.click()
    await page.waitForURL(/#nieuw-kind$/)
    // Het formulier zelf, niet de landingspagina erboven (review 16, L1).
    const kop = page.getByRole('heading', { name: 'Nieuw profiel' })
    await kop.waitFor({ timeout: 3000 }).catch(() => {})
    if (!(await kop.isVisible().catch(() => false))) return 'na de knop staat het formulier niet in beeld'
    return ''
  }

  // Eerst weglopen zonder iets te doen: het eerste kind moet gewoon actief blijven,
  // anders speelt het een les waarvan niets bewaard wordt (review 16, C1 en L2).
  let fout = await naarFormulier()
  if (fout) return meld(naam, false, fout)
  await page.getByRole('button', { name: /Terug naar .*Testkind/ }).click()
  if (!(await page.getByRole('heading', { name: 'Hoi Testkind!' }).count())) return meld(naam, false, '"terug" bracht het eerste kind niet terug')
  fout = await naarFormulier()
  if (fout) return meld(naam, false, fout)
  await page.goto(`${URL}/lessen/`, { waitUntil: 'networkidle' })
  await page.goto(URL, { waitUntil: 'networkidle' })
  if (!(await page.getByRole('heading', { name: 'Hoi Testkind!' }).count())) return meld(naam, false, 'na weglopen was het eerste kind niet meer actief')

  fout = await naarFormulier()
  if (fout) return meld(naam, false, fout)
  // Niet zelf een maatje kiezen: het formulier hoort er een te nemen dat nog vrij is (L3).
  await page.getByRole('textbox').first().fill('Broertje')
  await page.getByRole('button', { name: '9', exact: true }).click()
  await page.getByRole('button', { name: /Beginnen/ }).click()
  await page.waitForTimeout(700)
  if (!(await page.getByRole('heading', { name: 'Hoi Broertje!' }).count())) return meld(naam, false, 'het tweede profiel begon niet')
  const wie = page.locator('section', { hasText: 'Wie speelt er?' }).getByRole('button')
  const plaatjes = (await wie.allInnerTexts()).map((t) => t.trim().split(' ')[0])
  if (new Set(plaatjes).size !== plaatjes.length) return meld(naam, false, `twee kinderen met hetzelfde maatje: ${plaatjes.join(' ')}`)
  await wie.filter({ hasText: 'Testkind' }).click()
  await page.waitForTimeout(300)
  const terug = await page.getByRole('heading', { name: 'Hoi Testkind!' }).count()
  meld(naam, terug > 0, terug ? '' : 'wisselen naar het eerste kind lukte niet')
}

/* ------------------------------------------------------------------ *
 * Wie zonder profiel speelt, houdt zijn sterren.
 *
 * Op de startpagina staat "Probeer de eerste les", en via Google landt een ouder
 * rechtstreeks op een les. Zonder profiel gooide de opslag de sterren stilletjes weg
 * (`if (!id) return`). Nu: eerste les spelen als gast, bij de beloning een naam kiezen,
 * en dan staat het kind niet weer bij "De eerste les". Achttiende review, SEO2.
 * ------------------------------------------------------------------ */
async function gastHoudtZijnSterren() {
  const naam = 'eerste les zonder profiel: na een naam kiezen staan de sterren er nog'
  const ctx = await browser.newContext({ viewport: { width: 420, height: 950 } })
  const p = await ctx.newPage()
  try {
    await p.goto(URL, { waitUntil: 'networkidle' })
    await p.getByRole('link', { name: /Probeer de eerste les/ }).click()
    await p.waitForURL(/\/les\/weide-1\//)
    await p.waitForTimeout(700)
    for (let i = 0; i < 10 && !(await p.getByRole('button', { name: /Ik ga het proberen/ }).count()); i++) {
      await p.getByRole('button', { name: /Verder/ }).first().click().catch(() => {})
      await p.waitForTimeout(400)
    }
    await p.getByRole('button', { name: /Ik ga het proberen/ }).click()
    await p.waitForTimeout(600)
    // De antwoorden van weide-1, opgave voor opgave: meedoen, zelf (2), toets (2).
    const opgaven = [['a1', 'c1', 'e1', 'g1'], ['b1', 'd1', 'f1', 'h1'], ['a8', 'c8', 'e8', 'g8'], ['d4', 'e5'], ['d5', 'e4']]
    for (const velden of opgaven) {
      for (const veld of velden) {
        await p.locator(`[data-square="${veld}"]`).click()
        await p.waitForTimeout(250)
      }
      // Pip prijst, dan komt de volgende opgave (of de knop naar de volgende fase).
      await p.waitForTimeout(2500)
      for (let i = 0; i < 6; i++) {
        const door = p.getByRole('button', { name: /^(Verder|Ik ga het proberen)/ })
        if (!(await door.count())) break
        await door.first().click()
        await p.waitForTimeout(450)
      }
    }
    await p.getByText('Bewaar je sterren').waitFor({ timeout: 8000 }).catch(() => {})
    if (!(await p.getByText('Bewaar je sterren').count())) {
      return meld(naam, false, 'geen "Bewaar je sterren" bij de beloning (kloppen de antwoorden van weide-1 hierboven nog?)')
    }
    await p.getByRole('link', { name: 'Kies een naam' }).click()
    await p.waitForTimeout(800)
    await p.getByRole('textbox').first().fill('Gastkind')
    await p.getByRole('button', { name: /^Beginnen/ }).click()
    await p.waitForTimeout(800)
    const knop = await p.locator('a[href*="/les/"]').first().innerText().catch(() => '')
    const goed = /Verder leren/.test(knop)
    meld(naam, goed, goed ? '' : `de grote knop zegt "${knop.replace(/\s+/g, ' ')}"`)
  } finally {
    await ctx.close()
  }
}

console.log(`Doorloop tegen ${URL}\n`)
// DOORLOOP_ALLEEN=live npm run doorloop: alleen de regels waarvan de naam erop past,
// om één wisselvallige regel een paar keer achter elkaar te draaien.
/**
 * De telling "Uitleg" (vierenzestigste review). Twee meetfouten zagen de controles niet:
 * de tik die bij een direct geopende les het geluid ontgrendelt, telde als "doorgetikt
 * terwijl Pip praatte", en niets legde vast dat "nog eens kijken" vanuit een opgave
 * geen tweede uitleg meldt. Tellingen gaan alleen weg op schaakmaatje.nl en niet vanuit
 * een geautomatiseerde browser; hier wijst schaakmaatje.nl naar de doorloopserver, doet
 * de browser zich gewoon voor, en vangen we /teller/ af. Er gaat niets naar internet.
 */
async function uitlegTeltEenKeer() {
  const poort = new globalThis.URL(URL).port || '80'
  const b = await chromium.launch({ executablePath: CHROMIUM, args: ['--host-resolver-rules=MAP schaakmaatje.nl 127.0.0.1'] })
  // Een gewone telefoon: "HeadlessChrome" staat op de botlijst en telt dus niet mee.
  const ctx = await b.newContext({
    viewport: { width: 420, height: 950 },
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36',
  })
  await ctx.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }))
  const tellingen = []
  await ctx.route('**/teller/index.php', (r) => {
    try {
      tellingen.push(JSON.parse(r.request().postData() ?? '{}'))
    } catch {}
    return r.fulfill({ status: 204 })
  })
  const p = await ctx.newPage()
  await p.goto(`http://schaakmaatje.nl:${poort}/les/weide-1/`, { waitUntil: 'networkidle' })
  // Rustig, zoals een kind dat luistert: na elke zin even wachten.
  for (let i = 0; i < 10 && !(await p.getByRole('button', { name: /Ik ga het proberen/ }).count()); i++) {
    await p.getByRole('button', { name: /Verder/ }).first().click()
    await p.waitForTimeout(1500)
  }
  await p.getByRole('button', { name: /Ik ga het proberen/ }).click()
  await p.waitForTimeout(600)
  // Vanuit de opgave nog eens kijken, en weer terug.
  await p.getByRole('button', { name: 'Laat de uitleg nog eens zien' }).click()
  await p.waitForTimeout(400)
  for (let i = 0; i < 10 && !(await p.getByRole('button', { name: /Terug naar de opgave/ }).count()); i++) {
    await p.getByRole('button', { name: /Verder/ }).first().click()
    await p.waitForTimeout(200)
  }
  await p.getByRole('button', { name: /Terug naar de opgave/ }).click()
  await p.waitForTimeout(400)
  await p.goto('about:blank')
  await p.waitForTimeout(400)
  const uitleg = tellingen.filter((t) => t.name === 'Uitleg')
  meld(
    'uitleg: één telling, ook na "nog eens kijken", en rustig tikken is niet doorgetikt',
    uitleg.length === 1 && uitleg[0].props?.einde === 'verder' && uitleg[0].props?.doorgetikt === 'geen',
    JSON.stringify(uitleg.map((t) => t.props)),
  )
  // Waar wordt op gespeeld: één keer per bezoek, met het toestel van hierboven.
  const toestel = tellingen.filter((t) => t.name === 'Toestel' && t.props?.moment === 'bezoek')
  meld(
    'toestel: één telling per bezoek, een Android-telefoon in de browser',
    toestel.length === 1 && toestel[0].props.toestel === 'telefoon' && toestel[0].props.systeem === 'android' && toestel[0].props.open === 'browser',
    JSON.stringify(toestel.map((t) => t.props)),
  )
  // Direct op de les binnengekomen, op een leeg apparaat: binnen ja, apparaat nieuw.
  const begonnen = tellingen.find((t) => t.name === 'Les begonnen')?.props ?? {}
  meld(
    'les begonnen: direct binnengekomen op een nieuw apparaat',
    begonnen.binnen === 'ja' && begonnen.apparaat === 'nieuw',
    JSON.stringify(begonnen),
  )
  // Via de app naar de les, en na de kaart terug: dan is het geen binnenkomst (66e review).
  tellingen.length = 0
  await p.goto(`http://schaakmaatje.nl:${poort}/`, { waitUntil: 'networkidle' })
  await p.locator('a[href*="/les/weide-1"]').first().click()
  await p.waitForTimeout(1500)
  const viaApp = tellingen.find((t) => t.name === 'Les begonnen')?.props ?? {}
  meld('les begonnen: via de app is niet "direct binnen"', viaApp.binnen === 'nee', JSON.stringify(viaApp))
  await b.close()
}

/* ------------------------------------------------------------------
 * "Kies een naam voor je kind" landt bij het formulier.
 *
 * Het anker #beginnen stond onderaan de landingspagina, maar het formulier verschijnt
 * pas na het laden: wie vroeg tikte, kreeg niets, en wie later tikte landde op Pip en
 * zijn uitleg in plaats van op "Hoe heet je?" (december 2026). Beide gevallen: tikken
 * na het laden, en binnenkomen met #beginnen (zo ziet een tik vóór het laden eruit).
 * ------------------------------------------------------------------ */
async function naamKiezenLandtBijFormulier() {
  const naam = '"Kies een naam voor je kind" landt bij "Hoe heet je?"'
  const inBeeld = (p) =>
    p.getByText('Hoe heet je?').evaluate((el) => {
      const r = el.getBoundingClientRect()
      return r.top >= 0 && r.bottom <= innerHeight
    })
  // Elk deel in een eigen context. Een goto naar dezelfde URL met hekje laadt niet
  // opnieuw, en dan testte het tweede deel niets (73e review, B2).
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 } })
  try {
    const p = await ctx.newPage()
    await p.goto(URL, { waitUntil: 'networkidle' })
    await p.getByRole('link', { name: /kies eerst een naam voor je kind/i }).click()
    await p.waitForTimeout(600)
    const naTik = await inBeeld(p)
    // Koud binnenkomen op /#beginnen: zo ziet een tik vóór het laden eruit. Het
    // formulier bestaat dan nog niet; Thuis moet er na het laden zelf heen springen.
    const p2 = await ctx2.newPage()
    const antwoord = await p2.goto(`${URL}/#beginnen`, { waitUntil: 'networkidle' })
    await p2.waitForTimeout(800)
    const vroeg = antwoord !== null && (await inBeeld(p2))
    meld(naam, naTik && vroeg, `na tik ${naTik}, koud binnen met #beginnen ${vroeg}`)
  } catch (e) {
    meld(naam, false, e.message.split('\n')[0])
  }
  await ctx.close()
  await ctx2.close()
}

const ALLEEN = process.env.DOORLOOP_ALLEEN ? new RegExp(process.env.DOORLOOP_ALLEEN, 'i') : null
// nieuwProfiel draait altijd mee: de regels erna gaan uit van dat profiel.
let gedraaid = 0
for (const regel of [
  pipZwijgtBijBinnenkomst,
  naamKiezenLandtBijFormulier,
  nieuwProfiel,
  opdrachtKomtTerug,
  minispelEindigt,
  dagTeltNaMinispel,
  quizRekentGoedGoed,
  onmogelijkeZetKrijgtRegelzin,
  opdrachtKomtTerugNaTipje,
  samenSpelenKentDeWinnaar,
  opAfstandSpelen,
  liveMetEenVriendje,
  promotieMetKeuze,
  contactformulierIsEerlijk,
  uitlegbordSpeelt,
  uitlegbordHalfInBeeld,
  altijdEenUitweg,
  tweedeKind,
  gastHoudtZijnSterren,
  uitlegTeltEenKeer,
]) {
  if (!ALLEEN || ALLEEN.test(regel.name) || regel === nieuwProfiel) {
    if (regel !== nieuwProfiel || ALLEEN?.test(regel.name)) gedraaid++
    await regel()
  }
}
if (ALLEEN && !gedraaid) {
  console.error(`Geen regel past op DOORLOOP_ALLEEN=${process.env.DOORLOOP_ALLEEN}.`)
  await browser.close()
  process.exit(1)
}

// Liggend scherm: het bord liep op 1024×768 en 1440×900 onder de rand, en een kind
// moest scrollen voor de onderste rij. Op elk liggend formaat moet het hele bord in
// beeld staan, bij het kijken én bij de eerste opgave (die heeft een ander raster).
for (const [w, h] of [[1024, 768], [1440, 900], [844, 390]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } })
  const p = await ctx.newPage()
  await p.goto(`${URL}/les/weide-1/`, { waitUntil: 'networkidle' })
  await p.waitForSelector('[data-square]')
  for (const fase of ['kijken', 'opgave']) {
  if (fase === 'opgave') {
    const knop = p.getByRole('button', { name: /Verder|proberen/ })
    for (let i = 0; i < 8 && (await knop.count()); i++) {
      await knop.first().click()
      await p.waitForTimeout(300)
    }
  }
  const { onder, hoog, veld, over } = await p.evaluate(() => {
    const r = document.querySelector('[data-square]').closest('[role=group]').getBoundingClientRect()
    // Pip mag niet onder het bord schuiven: op 1440 breed paste bord + zijkolom niet
    // in de kolom van 940 en lag het bord over de ballon heen.
    const ballon = [...document.querySelectorAll('p, div')].find((e) => e.textContent?.trim() && e.getBoundingClientRect().left > r.left && e.getBoundingClientRect().top < r.bottom && e.closest('[class*=vakPip]'))
    const over = ballon ? ballon.getBoundingClientRect().left < r.right - 1 : false
    return { onder: r.bottom, hoog: document.documentElement.scrollHeight, veld: r.width / 8, over }
  })
  // Ook de pagina zelf: met de 96 px onderrand van .page paste het bord wel, maar
  // verscheen er een scrollbalk en schoof het bord mee (27e review).
  meld(
    `bord past zonder scrollen op ${w}×${h} (${fase})`,
    onder <= h && hoog <= h + 1 && veld >= 44 && !over,
    `onderkant ${Math.round(onder)} px, pagina ${hoog} px, veld ${Math.round(veld)} px${over ? ', bord ligt over Pip' : ''}`,
  )
  }
  await ctx.close()
}

// Delen op het trotse moment: de deelknop op het diploma stuurt alleen de link naar
// de startpagina en een vaste zin. Nooit de naam van het kind, ook al staat die op
// het diploma zelf (CLAUDE.md: niets over een kind naar internet).
{
  const lessen = readdirSync(join(import.meta.dirname, '..', 'out', 'les'))
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } })
  await ctx.addInitScript((lessen) => {
    if (sessionStorage.getItem('gezaaid')) return
    sessionStorage.setItem('gezaaid', '1')
    const id = 'kind-doorloop'
    const voortgang = Object.fromEntries(lessen.map((l) => [l, { sterren: 3, fouten: 0, hints: 0, laatst: '2026-11-01' }]))
    localStorage.setItem('schaakmaatje-v1', JSON.stringify({
      version: 0,
      state: {
        profielen: [{ id, naam: 'Femkeziet', leeftijd: 7, modus: 'pip', avatar: '🦊', gemaakt: '2026-11-01' }],
        actiefId: id,
        voortgang: { [id]: voortgang },
      },
    }))
    window.__gedeeld = []
    Object.defineProperty(navigator, 'share', { value: async (d) => { window.__gedeeld.push({ ...d, files: d.files?.map((f) => f.name) }) } })
    Object.defineProperty(navigator, 'canShare', { value: () => true })
  }, lessen)
  const p = await ctx.newPage()
  await p.goto(`${URL}/diploma/brons/`, { waitUntil: 'networkidle' })
  const knop = p.locator('[data-deelknop]')
  const zichtbaar = (await knop.count()) > 0 && (await p.getByText('Femkeziet').count()) > 0
  meld('diploma behaald: naam op het diploma en een deelknop', zichtbaar)
  if (zichtbaar) {
    await knop.click()
    await p.waitForTimeout(200)
    const gedeeld = await p.evaluate(() => window.__gedeeld)
    const tekst = JSON.stringify(gedeeld)
    meld(
      'deelknop stuurt alleen de link en een vaste zin, geen naam',
      // Met plaatje: de link staat dan in de tekst, en het bestand is het vaste plaatje.
      gedeeld.length === 1 && !tekst.includes('Femkeziet') &&
        (gedeeld[0].files ? gedeeld[0].files.join() === 'schaakmaatje-og.png' && /https:\/\/[^/ ]+\/$/.test(gedeeld[0].text) : /^https:\/\/[^/]+\/$/.test(gedeeld[0].url)),
      tekst.slice(0, 160),
    )
  }
  await ctx.close()
}

// En de terugval zonder deelfunctie (laptop, oudere browser): ook wat er gekopieerd
// wordt, bevat nooit de naam (28e review).
{
  const lessen = readdirSync(join(import.meta.dirname, '..', 'out', 'les'))
  const ctx = await browser.newContext({ viewport: { width: 1024, height: 768 } })
  await ctx.addInitScript((lessen) => {
    if (!sessionStorage.getItem('gezaaid')) {
      sessionStorage.setItem('gezaaid', '1')
      const id = 'kind-doorloop'
      const voortgang = Object.fromEntries(lessen.map((l) => [l, { sterren: 3, fouten: 0, hints: 0, laatst: '2026-11-01' }]))
      localStorage.setItem('schaakmaatje-v1', JSON.stringify({
        version: 0,
        state: {
          profielen: [{ id, naam: 'Femkeziet', leeftijd: 7, modus: 'pip', avatar: '🦊', gemaakt: '2026-11-01' }],
          actiefId: id,
          voortgang: { [id]: voortgang },
        },
      }))
    }
    window.__gekopieerd = []
    Object.defineProperty(navigator, 'share', { value: undefined })
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.__gekopieerd.push(t) } } })
  }, lessen)
  const p = await ctx.newPage()
  await p.goto(`${URL}/diploma/brons/`, { waitUntil: 'networkidle' })
  await p.locator('[data-deelknop]').click().catch(() => {})
  await p.waitForTimeout(200)
  const gekopieerd = await p.evaluate(() => window.__gekopieerd)
  const status = await p.locator('[role=status]').innerText().catch(() => '')
  meld(
    'zonder deelfunctie: gekopieerde tekst heeft de link en geen naam',
    gekopieerd.length === 1 && gekopieerd[0].includes('https://') && !gekopieerd[0].includes('Femkeziet') && /gekopieerd/.test(status),
    JSON.stringify(gekopieerd).slice(0, 160),
  )
  await ctx.close()
}

// Wie beweging heeft uitgezet (prefers-reduced-motion), krijgt geen golf bij het
// eerste bord en geen opstijgend vonkje bij een goed veld: alleen het eindbeeld. En
// andersom: mét beweging zijn ze er wel, anders bewijst "uit" niets (29e review).
// a1 is in weide-1 het eerste goede veld (zie gastHoudtZijnSterren).
for (const beweging of ['reduce', 'no-preference']) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: beweging })
  const p = await ctx.newPage()
  await p.goto(`${URL}/les/weide-1/`, { waitUntil: 'networkidle' })
  await p.waitForSelector('[data-square]')
  const golfAnim = await p.evaluate(() => getComputedStyle(document.querySelector('[data-square]')).animationName)
  for (let i = 0; i < 10 && !(await p.getByRole('button', { name: /Ik ga het proberen/ }).count()); i++) {
    await p.getByRole('button', { name: /Verder/ }).first().click()
    await p.waitForTimeout(300)
  }
  await p.getByRole('button', { name: /Ik ga het proberen/ }).click()
  await p.waitForTimeout(500)
  await p.locator('[data-square="a1"]').click()
  await p.waitForTimeout(100)
  const { bestaat, zichtbaar } = await p.evaluate(() => {
    const v = [...document.querySelectorAll('[data-square="a1"] *')].find((e) => e.textContent === '✨')
    return { bestaat: Boolean(v), zichtbaar: Boolean(v) && getComputedStyle(v).display !== 'none' }
  })
  if (beweging === 'reduce') {
    meld('beweging uit: geen golf en geen vonkje', bestaat && golfAnim === 'none' && !zichtbaar, `golf=${golfAnim} vonk in DOM=${bestaat} zichtbaar=${zichtbaar}`)
  } else {
    meld('beweging aan: golf bij het eerste bord en een vonkje bij een goed veld', golfAnim !== 'none' && zichtbaar, `golf=${golfAnim} vonk=${zichtbaar}`)
  }
  await ctx.close()
}

// De kaart: met drie werelden af staat de les van vandaag (waar Pip staat) na het
// laden in beeld, zonder langs drie volle paden te scrollen (30e review).
{
  // Laag scherm, zodat de les zonder scrollen onder de rand zou staan: anders test
  // dit niet of er gescrold wordt (30e review).
  const lessen = readdirSync(join(import.meta.dirname, '..', 'out', 'les')).filter((l) => /^(weide|toren|loper)-/.test(l))
  // Dwars erbij: daar opende de kaart zonder plank (wow 5 na ronde 22).
  for (const [w, h] of [[390, 500], [844, 390], [667, 375]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' })
  await ctx.addInitScript((lessen) => {
    const id = 'kind-kaart'
    localStorage.setItem('schaakmaatje-v1', JSON.stringify({
      version: 0,
      state: {
        profielen: [{ id, naam: 'Kaartkind', leeftijd: 6, modus: 'pip', avatar: '🦊', gemaakt: '2026-11-01' }],
        actiefId: id,
        voortgang: { [id]: Object.fromEntries(lessen.map((l) => [l, { sterren: 3, fouten: 0, hints: 0, laatst: '2026-11-01' }])) },
      },
    }))
  }, lessen)
  const p = await ctx.newPage()
  await p.goto(`${URL}/kaart/`, { waitUntil: 'networkidle' })
  await p.waitForTimeout(600)
  const r = await p.evaluate(() => {
    const el = document.querySelector('[data-hier]')
    if (!el) return null
    const b = el.getBoundingClientRect()
    return { top: Math.round(b.top), bottom: Math.round(b.bottom), scrollY: Math.round(window.scrollY) }
  })
  meld(`kaart ${w}×${h}: de kaart scrolt naar de les van vandaag`, Boolean(r) && r.scrollY > 0 && r.top >= 0 && r.bottom <= h, JSON.stringify(r))

  // En de trofeeënplank scrolt mee: hij staat vlak boven de wereld van vandaag. Bovenaan
  // de kaart zag niemand hem, omdat de kaart naar Pip scrolt (40e review).
  const plank = await p.evaluate(() => {
    const el = document.getElementById('plank-kop')
    if (!el) return null
    const b = el.getBoundingClientRect()
    return { top: Math.round(b.top), bottom: Math.round(b.bottom) }
  })
  meld(`kaart ${w}×${h}: de trofeeënplank staat in beeld bij binnenkomst`, Boolean(plank) && plank.top >= 0 && plank.bottom <= h, JSON.stringify(plank))
  await ctx.close()
  }
}

// Het veld is leidend, niet het stuk: met 15cqi rekte het stuk de velden op en viel de
// h-lijn half van het bord (44e review). Volle beginstelling, drie formaten.
for (const [w, h] of [[320, 640], [844, 390], [1440, 900]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } })
  const p = await ctx.newPage()
  await p.goto(URL + '/spelen/oscar/', { waitUntil: 'networkidle' })
  await p.waitForTimeout(400)
  const m = await p.evaluate(() => {
    const vak = document.querySelector('[class*="Board_frame"]')?.getBoundingClientRect()
    const v = [...document.querySelectorAll('[class*="Board_square"]')].map((x) => x.getBoundingClientRect())
    if (!vak || v.length !== 64) return null
    const rechts = Math.max(...v.map((b) => b.right)), onder = Math.max(...v.map((b) => b.bottom))
    const hoog = v.map((b) => Math.round(b.height))
    return { bord: Math.round(vak.width), over: Math.round(Math.max(rechts - vak.right, onder - vak.bottom)), rijen: Math.max(...hoog) - Math.min(...hoog) }
  })
  meld(`bord op ${w}×${h}: 8 velden passen precies, rijen even hoog`, Boolean(m) && m.over <= 1 && m.rijen <= 1, JSON.stringify(m))
  await ctx.close()
}

// Speelscherm dwars: bord links, knoppen rechts. Onder elkaar viel het bord half onder
// de rand, velden 34 px (46e review).
{
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 } })
  const p = await ctx.newPage()
  await p.goto(URL + '/spelen/oscar/', { waitUntil: 'networkidle' })
  await p.waitForTimeout(400)
  const m = await p.evaluate(() => {
    const f = document.querySelector('[class*="Board_frame"]')?.getBoundingClientRect()
    const k = [...document.querySelectorAll('button')].find((x) => /Nog een keer/.test(x.textContent))?.getBoundingClientRect()
    return f && k ? { veld: Math.round(f.width / 8), bordOnder: Math.round(f.bottom), knopOnder: Math.round(k.bottom), hoog: document.documentElement.scrollHeight } : null
  })
  // hoog: de rij-truc gaf 230 px leeg scrollen onder de pagina (47e review).
  meld('speelscherm 844×390: velden ≥ 44 px, bord en knoppen in beeld, niets te scrollen', Boolean(m) && m.veld >= 44 && m.bordOnder <= 390 && m.knopOnder <= 390 && m.hoog <= 390, JSON.stringify(m))
  await ctx.close()
}

// Startpagina dwars: knop naar de eerste les en het proefbord met Pip in één beeld. Onder
// elkaar zag je alleen tekst (wow 4 na ronde 22).
for (const [w, h] of [[844, 390], [667, 375]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } })
  const p = await ctx.newPage()
  await p.goto(URL + '/', { waitUntil: 'networkidle' })
  await p.waitForTimeout(400)
  const m = await p.evaluate(() => {
    const k = [...document.querySelectorAll('a')].find((a) => /eerste les/.test(a.textContent))?.getBoundingClientRect()
    const f = document.querySelector('[class*="Board_frame"]')?.getBoundingClientRect()
    return k && f ? { knop: Math.round(k.bottom), bordBoven: Math.round(f.top) } : null
  })
  meld(`startpagina ${w}×${h}: knop en proefbord in beeld`, Boolean(m) && m.knop <= h && m.bordBoven < h - 100, JSON.stringify(m))
  await ctx.close()
}

// Speelscherm op laptops: --naast-bord (410 px) is de opgetelde hoogte van kop, Pip,
// tegenstander en knoppen. Verandert een daarvan, dan vallen de knoppen weg (45e review).
for (const [w, h] of [[1440, 900], [1366, 650], [1280, 800]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } })
  const p = await ctx.newPage()
  await p.goto(URL + '/spelen/oscar/', { waitUntil: 'networkidle' })
  await p.waitForTimeout(400)
  const onder = await p.evaluate(() => Math.round([...document.querySelectorAll('button')].find((x) => /Nog een keer/.test(x.textContent))?.getBoundingClientRect().bottom ?? 1e4))
  meld(`speelscherm ${w}×${h}: knoppen in beeld`, onder <= h, `onderkant ${onder}`)
  await ctx.close()
}

// Speelscherm 667×375: de kop werd een verticale strook letters, knoppen onder de rand
// (54e review). Titel minstens 60 px breed en "Nog een keer" in beeld.
{
  const ctx = await browser.newContext({ viewport: { width: 667, height: 375 } })
  const p = await ctx.newPage()
  await p.goto(URL + '/spelen/oscar/', { waitUntil: 'networkidle' })
  await p.waitForTimeout(400)
  const m = await p.evaluate(() => ({
    titel: Math.round(document.querySelector('header h1')?.getBoundingClientRect().width ?? 0),
    knop: Math.round([...document.querySelectorAll('button')].find((x) => /Nog een keer/.test(x.textContent))?.getBoundingClientRect().bottom ?? 1e4),
  }))
  meld('speelscherm 667×375: kop leesbaar en knoppen in beeld', m.titel >= 60 && m.knop <= 375, JSON.stringify(m))
  await ctx.close()
}

// Na de zet van de bot hoort Pip iets nieuws te zeggen. Eerst bleef de zin van het kind
// staan: "Mooi, schaak!" terwijl de bot net de dame sloeg (wow-meting traject 2).
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const p = await ctx.newPage()
  await p.goto(URL + '/spelen/oscar/', { waitUntil: 'networkidle' })
  await p.waitForTimeout(400)
  await p.locator('[data-square="e2"]').click()
  await p.locator('[data-square="e4"]').click()
  await p.waitForTimeout(3500)
  const zin = await p.evaluate(() => document.querySelector('[aria-live="polite"]')?.textContent ?? '')
  meld('partij: na de botzet zegt Pip iets nieuws', /Jouw beurt|schaak/i.test(zin), JSON.stringify(zin.slice(0, 60)))
  await ctx.close()
}

// Pip legt de knoppen uit (Kaj, december 2026): een kind dat niet leest, wist niet dat het op
// Verder moest drukken. Alleen bij wie nog geen les af heeft, en elke knop valt dan ook op.
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const p = await ctx.newPage()
  await p.goto(URL + '/les/weide-1/', { waitUntil: 'networkidle' })
  const zegt = (re, ms = 12000) =>
    p.waitForFunction((r) => new RegExp(r).test(document.querySelector('[aria-live="polite"]')?.textContent ?? ''), re, { timeout: ms }).then(() => true, () => false)
  const wenk = () => p.evaluate(() => [...document.querySelectorAll('.wenk')].map((e) => e.textContent.trim() || e.getAttribute('aria-label')).join(' | '))
  // Een tik, zoals wie van de startpagina komt: anders houdt de browser het geluid tegen.
  await p.mouse.click(2, 400)
  meld('knoppen: Pip wijst Verder aan', (await zegt('Druk op het driehoekje')) && /Verder/.test(await wenk()), await wenk())
  await p.getByRole('button', { name: /Verder/ }).first().click()
  await p.getByRole('button', { name: /Verder/ }).first().click()
  meld('knoppen: Pip wijst de knop met de handjes aan', (await zegt('knop met de handjes')) && /proberen/.test(await wenk()), await wenk())
  await p.getByRole('button', { name: /Ik ga het proberen/ }).click()
  meld('knoppen: bij stilstaan wijst Pip de luidspreker aan', (await zegt('Druk op de luidspreker', 25000)) && /nog eens/.test(await wenk()), await wenk())
  // Wie doet wat Pip zegt, hoort de opdracht en niet nog eens "druk op de luidspreker".
  await p.getByRole('button', { name: 'Zeg het nog eens' }).click()
  meld('knoppen: de luidspreker geeft de opdracht', (await zegt('Tik de vier donkere velden', 1500)) && !(await wenk()), await wenk())
  meld('knoppen: daarna het lampje', (await zegt('Druk op het lampje', 25000)) && /Help me even/.test(await wenk()), await wenk())
  // Terugkijken tijdens een tip: daarna staat de opdracht er weer.
  await p.getByRole('button', { name: 'Laat de uitleg nog eens zien' }).click()
  for (let i = 0; i < 2; i++) await p.getByRole('button', { name: /Verder/ }).first().click()
  await p.getByRole('button', { name: /Terug naar de opgave/ }).click()
  meld('knoppen: na terugkijken staat de opdracht er', await zegt('Tik de vier donkere velden', 1500))
  await ctx.close()
}

// En de knop waar Pip naar wijst staat in beeld, zonder dat bord of knop verspringt.
await Promise.all([[320, 568], [375, 667], [768, 954]].map(async ([w, h]) => {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } })
  const p = await ctx.newPage()
  await p.goto(URL + '/les/weide-1/', { waitUntil: 'networkidle' })
  await p.mouse.click(2, h / 2)
  const wijst = (re) => p.waitForFunction((r) => [...document.querySelectorAll('.wenk')].some((e) => new RegExp(r).test(e.textContent)), re, { timeout: 60000 }).catch(() => {})
  const plek = () => p.evaluate(() => {
    const r = document.querySelector('.wenk')?.getBoundingClientRect()
    return r ? { boven: Math.round(r.top), onder: Math.round(r.bottom) } : null
  })
  const bord = () => p.evaluate(() => Math.round(document.querySelector('[class*="Board_frame"]').getBoundingClientRect().top + window.scrollY))
  const inBeeld = (r) => Boolean(r) && r.boven >= 0 && r.onder <= h
  const voor = await bord()
  await wijst('Verder')
  await p.waitForTimeout(800)
  const v = await plek()
  const na = await bord()
  meld(`knoppen ${w}×${h}: Verder in beeld en het bord staat stil`, inBeeld(v) && Math.abs(na - voor) <= 2, `${JSON.stringify(v)}, bord ${voor} → ${na}`)
  for (let i = 0; i < 2; i++) await p.getByRole('button', { name: /Verder/ }).first().click()
  await p.getByRole('button', { name: /Ik ga het proberen/ }).click()
  await p.waitForTimeout(400)
  const voor2 = await bord()
  await wijst('Help me even')
  await p.waitForTimeout(800)
  const l = await plek()
  const na2 = await bord()
  meld(`knoppen ${w}×${h}: het lampje in beeld en het bord staat stil`, inBeeld(l) && Math.abs(na2 - voor2) <= 2, `${JSON.stringify(l)}, bord ${voor2} → ${na2}`)
  await ctx.close()
}))

// Wat er in de ballon staat, past bij wie er aan de beurt is (Kaj, december 2026): bij de
// start mag het kind beginnen, en terwijl de tegenstander denkt staat er geen "Jouw beurt!".
// En terugnemen terwijl de tegenstander denkt, laat het kind aan zet: het bord zat dan vast.
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const p = await ctx.newPage()
  await p.goto(URL + '/spelen/mila/', { waitUntil: 'networkidle' })
  await p.waitForTimeout(400)
  const zin = () => p.evaluate(() => document.querySelector('[aria-live="polite"]')?.textContent ?? '')
  const start = await zin()
  meld('partij: Pip begint met wie je tegenstander is', /Je speelt tegen Mila/.test(start) && !/wat je tegenstander doet/.test(start), JSON.stringify(start.slice(0, 80)))
  const zet = async (van, naar) => {
    await p.locator(`[data-square="${van}"]`).click()
    await p.locator(`[data-square="${naar}"]`).click()
  }
  await zet('a2', 'a3')
  const denkt = await zin()
  meld('partij: terwijl de ander denkt is de ander aan de beurt', /Nu is de ander aan de beurt/.test(denkt), JSON.stringify(denkt.slice(0, 80)))
  const wachtOpBeurt = () => p.getByText(/Jij bent aan zet/).waitFor({ timeout: 8000 })
  await wachtOpBeurt()
  await zet('h2', 'h3')
  await p.getByRole('button', { name: /Terugnemen/ }).click()
  await wachtOpBeurt()
  await p.locator('[data-square="h2"]').click()
  await p.locator('[data-square="h3"]').click()
  await p.waitForTimeout(100)
  const na = await p.locator('[data-square="h3"] [data-stuk]').count()
  meld('partij: terugnemen terwijl de ander denkt laat het bord niet vastzitten', na === 1, `stukken op h3: ${na}`)
  // Een tik op de luidspreker hield de ballon vast op die zin (86e review).
  await wachtOpBeurt()
  await p.getByRole('button', { name: 'Zeg het nog eens' }).click()
  await p.waitForTimeout(300)
  await zet('g2', 'g3')
  await p.waitForTimeout(100)
  const naLuister = await zin()
  meld('partij: na de luidspreker loopt de ballon weer mee', /Nu is de ander aan de beurt/.test(naLuister), JSON.stringify(naLuister.slice(0, 80)))
  await ctx.close()
}

// Startpagina staand: het paard met zijn stippen zichtbaar boven de vouw, de knop ook.
for (const [w, h] of [[375, 667], [390, 844]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } })
  const p = await ctx.newPage()
  await p.goto(URL + '/', { waitUntil: 'networkidle' })
  await p.waitForTimeout(400)
  const m = await p.evaluate(() => {
    const pa = [...document.querySelectorAll('[data-square]')].find((x) => /paard/.test(x.getAttribute('aria-label') || ''))?.getBoundingClientRect()
    const k = [...document.querySelectorAll('a')].find((a) => /eerste les/.test(a.textContent))?.getBoundingClientRect()
    const bord = document.querySelector('[class*="Board_frame"]')?.getBoundingClientRect()
    return pa && k && bord ? { paardOnder: Math.round(pa.bottom), knop: Math.round(k.bottom), bordOnder: Math.round(bord.bottom) } : null
  })
  // Het hele veld van het paard: met alleen de bovenkant gemeten zag je op 375×667 maar
  // zijn oren (59e review).
  // Op 390×844 ook het hele bord: een afgesneden bord stuurt niemand door (wow-meting traject 4).
  meld(`startpagina ${w}×${h}: paard en knop boven de vouw${h >= 800 ? ', hele bord in beeld' : ''}`, Boolean(m) && m.paardOnder <= h && m.knop <= h && (h < 800 || m.bordOnder <= h), JSON.stringify(m))
  await ctx.close()
}

// Eerste les op korte telefoons: het hele bord in beeld, bij elke zin en bij de eerste
// opgave. De tweede zin laat de onderste rij oplichten, en de opgave vraagt om de
// donkere velden helemaal onderaan; die vielen eerst onder de vouw (60e review).
for (const [w, h] of [[375, 667], [320, 640], [360, 740], [390, 844]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } })
  const p = await ctx.newPage()
  await p.goto(URL + '/les/weide-1/', { waitUntil: 'networkidle' })
  await p.waitForTimeout(800)
  const onder = () => p.evaluate(() => Math.round(document.querySelector('[class*="Board_frame"]')?.getBoundingClientRect().bottom ?? 1e4))
  // Ook de knop verder (Verder of Ik ga het proberen) bij elke zin: bij zin 2 viel hij op
  // 390×844 onder de vouw toen Pip in de hele kijkfase groot was (wow-meting traject 4).
  const knop = () => p.evaluate(() => Math.round([...document.querySelectorAll('button')].find((b) => /Verder|proberen/.test(b.textContent))?.getBoundingClientRect().bottom ?? 1e4))
  const stappen = [await onder()]
  const knoppen = [await knop()]
  for (let i = 0; i < 2; i++) {
    await p.getByRole('button', { name: /Verder/ }).first().click()
    await p.waitForTimeout(400)
    stappen.push(await onder())
    knoppen.push(await knop())
  }
  meld(`eerste les ${w}×${h}: de knop verder in beeld bij elke zin`, knoppen.every((o) => o <= h), knoppen.join(', '))
  // Het bord blijft staan tussen de zinnen: met een ballon van één of vier regels sprong het
  // 24 px op en neer (wow-meting traject 4). Alleen waar de vaste ballonhoogte geldt.
  if (h > 760) meld(`eerste les ${w}×${h}: het bord springt niet tussen de zinnen`, Math.max(...stappen.slice(0, 3)) - Math.min(...stappen.slice(0, 3)) <= 2, stappen.slice(0, 3).join(', '))
  await p.getByRole('button', { name: /Ik ga het proberen/ }).click()
  await p.waitForTimeout(500)
  stappen.push(await onder())
  meld(`eerste les ${w}×${h}: het hele bord in beeld bij elke zin en de eerste opgave`, stappen.every((o) => o <= h), stappen.join(', '))
  await ctx.close()
}

// Speelscherm op korte telefoons: het hele bord, ook de eigen achterste rij (60e review).
for (const [w, h] of [[320, 640], [375, 667]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } })
  const p = await ctx.newPage()
  await p.goto(URL + '/spelen/oscar/', { waitUntil: 'networkidle' })
  await p.waitForTimeout(400)
  const onder = await p.evaluate(() => Math.round(document.querySelector('[class*="Board_frame"]')?.getBoundingClientRect().bottom ?? 1e4))
  meld(`speelscherm ${w}×${h}: het hele bord in beeld`, onder <= h, `onderkant ${onder}`)
  await ctx.close()
}

// Startpagina: na een tik op het proefbord staat er één Pip-gezicht naast de ballon. Met
// gelijke sleutels bleef het oude gezicht staan: drie Pips in beeld (wow-meting traject 4).
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const p = await ctx.newPage()
  await p.goto(URL + '/', { waitUntil: 'networkidle' })
  await p.waitForTimeout(400)
  const stip = await p.evaluate(() => [...document.querySelectorAll('[data-square]')].find((x) => /heen/.test(x.getAttribute('aria-label') || ''))?.dataset.square)
  await p.locator(`[data-square="${stip}"]`).click()
  await p.waitForTimeout(400)
  const n = await p.evaluate(() => [...document.querySelectorAll('img')].filter((i) => /pip-los-/.test(i.src) && !i.closest('[data-square]') && i.getBoundingClientRect().width > 0).length)
  meld('startpagina: na een tik één Pip-gezicht bij de ballon', n === 1, `${n} gezichten`)
  await ctx.close()
}

// Bij de fasewissel van samen naar zelf sprong het bord 28 px omlaag: in de samen-fase
// stond er geen rij voortgangsbolletjes boven het bord, in de zelf-fase wel (wow-meting
// traject 4). De rij houdt nu altijd zijn plek.
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
  const p = await ctx.newPage()
  await p.goto(URL + '/les/weide-1/', { waitUntil: 'networkidle' })
  await p.waitForTimeout(500)
  const top = () => p.evaluate(() => Math.round(document.querySelector('[class*="Board_frame"]')?.getBoundingClientRect().top ?? -1))
  for (let i = 0; i < 2; i++) { await p.getByRole('button', { name: /Verder/ }).first().click(); await p.waitForTimeout(300) }
  await p.getByRole('button', { name: /Ik ga het proberen/ }).click()
  await p.waitForTimeout(500)
  const samen = await top()
  for (const v of ['a1', 'c1', 'e1', 'g1']) { await p.locator(`[data-square="${v}"]`).click(); await p.waitForTimeout(120) }
  // Wachten tot de volgende opgave er staat (na het feest).
  await p.waitForFunction(() => !document.querySelector('[class*="eersteFeest"]'), null, { timeout: 8000 }).catch(() => {})
  await p.waitForTimeout(2800)
  const daarna = await top()
  meld('eerste les 390×844: het bord springt niet bij de volgende opgave', samen > 0 && Math.abs(daarna - samen) <= 2, `${samen} → ${daarna}`)
  await ctx.close()
}

// Raakvlakken: 64 px op de schermen van het kind, 48 px voor de ouder. De kopknoppen
// waren 56, de luisterknop van Pip 46 (32e review). Links in lopende tekst tellen
// niet mee. Zie ook scripts/raakvlakken.mjs voor de volledige lijst.
for (const [pad, lat] of [['/', 48], ['/les/weide-1/', 64], ['/kaart/', 64]]) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const p = await ctx.newPage()
  await p.goto(URL + pad, { waitUntil: 'networkidle' })
  await p.waitForTimeout(400)
  const klein = await p.evaluate((lat) =>
    [...document.querySelectorAll('a, button, summary, [role=button]')]
      .filter((e) => !e.closest('[data-square]'))
      .map((e) => ({ e, r: e.getBoundingClientRect() }))
      .filter(({ r }) => r.width > 0 && r.height > 0 && (r.width < lat || r.height < lat))
      .filter(({ e }) => !(e.tagName === 'A' && getComputedStyle(e).display === 'inline' && e.closest('p')))
      .map(({ e, r }) => `${Math.round(r.width)}×${Math.round(r.height)} ${(e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 24)}`), lat)
  meld(`raakvlakken op ${pad} minstens ${lat} px`, klein.length === 0, klein.slice(0, 3).join(' | '))
  await ctx.close()
}

// Offline: wie alleen de startpagina heeft geopend, kan daarna zonder internet alle
// lessen van wereld 0–2 en hun minispellen spelen (nulmeting volgende niveau: alleen
// wat al bezocht was werkte offline). Direct openen én vanaf de kaart doortikken.
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const p = await ctx.newPage()
  await p.goto(`${URL}/`, { waitUntil: 'networkidle' })
  // Wachten op precies de voorraad uit sw.js, in de cache met die naam (33e review:
  // een vast getal kon te vroeg offline gaan).
  await p.evaluate(async () => {
    const sw = await (await fetch('./sw.js')).text()
    const naam = sw.match(/const CACHE = '([^']+)'/)[1]
    const nodig = JSON.parse(sw.match(/const VOORAF = (\[.*?\])/)[1]).length
    await navigator.serviceWorker.ready
    for (let i = 0; i < 200; i++) {
      const n = (await caches.has(naam)) ? (await (await caches.open(naam)).keys()).length : 0
      if (n >= nodig) return
      await new Promise((r) => setTimeout(r, 100))
    }
    throw new Error('voorraad niet op tijd binnen')
  })
  await ctx.setOffline(true)
  const resultaten = []
  // Ook het diploma van wereld 0–2: daar tikt een kind heen vanaf het feestscherm, en
  // offline stond er de offlinepagina (74e review).
  for (const pad of ['/les/loper-2/', '/spel/torenjacht/', '/diploma/wereld-weide/', '/kaart/']) {
    const ok = await p.goto(`${URL}${pad}`, { waitUntil: 'load' }).then(() => true).catch(() => false)
    await p.waitForTimeout(800)
    const iets =
      pad === '/kaart/' ? await p.locator('[data-hier]').count()
      : pad.startsWith('/diploma/') ? (/\/offline\/$/.test(p.url()) ? 0 : await p.getByText(/Diploma De Weide/).count())
      : await p.locator('[data-square]').count()
    // Ook de tekeningen: offline was Pip een lege cirkel (37e review). Alleen wat in
    // beeld is en dus geladen hoort te zijn (lazy plaatjes eronder tellen niet).
    const kapot = await p.evaluate(() =>
      [...document.images].filter((i) => i.loading !== 'lazy' && i.complete && i.naturalWidth === 0).map((i) => i.src.split('/').pop()),
    )
    resultaten.push(`${pad}:${ok && iets > 0 && kapot.length === 0 ? 'ja' : `nee${kapot.length ? ` (kapot: ${kapot.join(',')})` : ''}`}`)
  }
  // Doortikken vanaf de kaart: dat gaat via het RSC-bestand, niet via de HTML.
  await p.locator('[data-hier] a').first().click({ force: true }).catch(() => {})
  await p.waitForTimeout(1200)
  const doorgetikt = /\/les\//.test(p.url()) && (await p.locator('[data-square]').count()) > 0
  resultaten.push(`kaart→les:${doorgetikt ? 'ja' : 'nee'}`)
  // En een les die níet in de voorraad zit: de offlinepagina met een weg naar de kaart,
  // niet de startpagina voor ouders onder de URL van de les.
  await p.goto(`${URL}/les/dame-1/`, { waitUntil: 'load' }).catch(() => {})
  await p.waitForTimeout(500)
  const offlinePagina = /\/offline\/$/.test(p.url()) && (await p.getByRole('link', { name: /Naar de kaart/ }).count()) === 1
  resultaten.push(`buiten-voorraad→offlinepagina:${offlinePagina ? 'ja' : 'nee'}`)
  if (offlinePagina) {
    await p.getByRole('link', { name: /Naar de kaart/ }).click()
    await p.waitForTimeout(800)
    resultaten.push(`offlinepagina→kaart:${(await p.locator('[data-hier]').count()) > 0 ? 'ja' : 'nee'}`)
  }
  meld('offline na alleen de startpagina: wereld 0–2 speelt', !resultaten.some((r) => r.includes(':nee')), resultaten.join(' '))
  await ctx.close()
}

// Gevoel: elke tik geeft binnen 100 ms iets zichtbaars. Gemeten van de klik tot de
// eerste verandering op het scherm (een klasse op het veld, een nieuwe zin, een vinkje),
// voor een goed veld, een fout veld en de hulpknop. En met minder beweging: geen enkele
// animatie die eindeloos doorloopt (35e review).
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const p = await ctx.newPage()
  await p.goto(`${URL}/les/weide-1/`, { waitUntil: 'networkidle' })
  for (let i = 0; i < 10 && !(await p.getByRole('button', { name: /Ik ga het proberen/ }).count()); i++) {
    await p.getByRole('button', { name: /Verder/ }).first().click()
    await p.waitForTimeout(300)
  }
  await p.getByRole('button', { name: /Ik ga het proberen/ }).click()
  await p.waitForTimeout(700)
  // Per tik de verandering die een kind ziet, niet de eerste mutatie ergens in de DOM
  // (een aria-live-zin of de praatklasse op Pip zou de klok te vroeg stilzetten):
  // een veld: een nieuwe klasse op dát veld; de hulpknop: een veld met de hintgloed.
  // Gemeten tot ná de verf (rAF + setTimeout 0).
  const reactie = (kies) =>
    p.evaluate(
      (kies) =>
        new Promise((klaar) => {
          const doel = kies === 'hulp'
            ? [...document.querySelectorAll('button')].find((b) => /Help me even/.test(b.textContent))
            : document.querySelector(`[data-square="${kies}"]`)
          if (!doel) return klaar(`geen ${kies} gevonden`)
          const zichtbaar = kies === 'hulp'
            ? () => Boolean(document.querySelector('[data-square][class*=glow]'))
            : (() => { const voor = doel.className; return () => doel.className !== voor })()
          const start = performance.now()
          const kijk = () => {
            if (zichtbaar()) return requestAnimationFrame(() => setTimeout(() => klaar(Math.round(performance.now() - start)), 0))
            if (performance.now() - start > 2000) return klaar(9999)
            requestAnimationFrame(kijk)
          }
          doel.click()
          kijk()
        }),
      kies,
    )
  const goed = await reactie('a1')
  await p.waitForTimeout(400)
  const fout = await reactie('b1')
  await p.waitForTimeout(1500)
  const hulp = await reactie('hulp')
  const ms = [goed, fout, hulp]
  meld('elke tik reageert binnen 100 ms', ms.every((m) => typeof m === 'number' && m <= 100), `goed ${goed} ms, fout ${fout} ms, hulp ${hulp} ms`)
  await ctx.close()

  const rustig = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
  const r = await rustig.newPage()
  const eindeloos = []
  for (const pad of ['/', '/les/weide-1/', '/kaart/', '/spel/torenjacht/']) {
    await r.goto(`${URL}${pad}`, { waitUntil: 'networkidle' })
    await r.waitForTimeout(600)
    eindeloos.push(...(await r.evaluate((pad) =>
      document.getAnimations()
        .filter((a) => a.playState === 'running' && a.effect?.getComputedTiming().iterations === Infinity)
        .map((a) => `${pad} ${a.animationName}`), pad)))
  }
  meld('minder beweging: geen eindeloze animaties', eindeloos.length === 0, eindeloos.slice(0, 4).join(' | '))
  await rustig.close()
}

// Pip knippert, flapt met zijn oren en beweegt zijn mond binnen zijn eigen SVG. Die
// animaties zitten in een <img> en zijn dus onzichtbaar voor document.getAnimations()
// hierboven. Daarom elke Pip los openen: met minder beweging staat alles stil, zonder
// beweegt er wel iets (anders bewijst "stil" niets). En in een les moeten beide
// tekeningen van de knop (gewoon en pratend) echt laden, anders flitst er bij elke zin
// een leeg rondje.
{
  const pips = readdirSync(join('public', 'illustraties', 'pip')).filter((f) => f.endsWith('.svg'))
  const fout = []
  for (const beweging of ['reduce', 'no-preference']) {
    const ctx = await browser.newContext({ viewport: { width: 200, height: 200 }, reducedMotion: beweging })
    const p = await ctx.newPage()
    for (const f of pips) {
      await p.goto(`${URL}/illustraties/pip/${f}`)
      const n = await p.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length)
      if (beweging === 'reduce' ? n > 0 : n === 0) fout.push(`${f} ${beweging}: ${n} animaties`)
    }
    await ctx.close()
  }
  meld(`Pip in zijn tekening: stil bij minder beweging, anders levend (${pips.length} bestanden)`, fout.length === 0, fout.slice(0, 4).join(' | '))

  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const p = await ctx.newPage()
  await p.goto(`${URL}/les/weide-1/`, { waitUntil: 'networkidle' })
  await p.waitForTimeout(400)
  const knop = await p.evaluate(() => {
    const imgs = [...document.querySelectorAll('[data-pip-gezicht] img')]
    return {
      gewoon: imgs.filter((i) => !i.hasAttribute('data-pip-praat') && i.complete && i.naturalWidth > 0).length,
      praat: imgs.filter((i) => i.hasAttribute('data-pip-praat') && i.complete && i.naturalWidth > 0).length,
      zichtbaar: imgs.filter((i) => getComputedStyle(i).opacity !== '0').length,
      // Niet alleen tellen: zolang hij zwijgt, moet het de gewone tekening zijn die je
      // ziet, niet de praattekening (69e review, codebase K6).
      praatZichtbaar: imgs.filter((i) => i.hasAttribute('data-pip-praat') && getComputedStyle(i).opacity !== '0').length,
    }
  })
  meld('les: Pips knop heeft zijn gewone en zijn praattekening geladen, één tegelijk zichtbaar',
    knop.gewoon >= 1 && knop.praat >= 1 && knop.zichtbaar === knop.gewoon && knop.praatZichtbaar === 0, JSON.stringify(knop))
  await ctx.close()

  // Minder beweging zoals een echte gebruiker het instelt. De emulatie van Playwright
  // (reducedMotion: 'reduce') bereikt een SVG in een <img> niet: dan knippert Pip nog
  // en lijkt het stuk, terwijl het bij een echte instelling stilstaat (69e review,
  // layout K4). Dus een eigen browser met de echte vlag, zonder emulatie.
  {
    const rustigeBrowser = await chromium.launch({ executablePath: CHROMIUM, args: ['--force-prefers-reduced-motion'] })
    const r = await (await rustigeBrowser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: null })).newPage()
    await r.goto(`${URL}/les/weide-1/`, { waitUntil: 'networkidle' })
    await r.waitForTimeout(600)
    const beelden = new Set()
    for (let i = 0; i < 8; i++) {
      beelden.add((await r.locator('[data-pip-gezicht]').first().screenshot()).toString('base64'))
      await r.waitForTimeout(800)
    }
    await rustigeBrowser.close()
    meld('minder beweging (echte instelling): Pips knop in de les staat stil', beelden.size === 1, `${beelden.size} verschillende beelden in 6 s`)
  }

  // En de praatmond staat er zolang Pip praat, en daarna niet meer. Pip.tsx vroeg te
  // vroeg wanneer de zin klaar was (vóór speak() eraan begonnen was) en kreeg dan het
  // antwoord van de vorige zin: pratend stond binnen een tik weer uit, en geen kind heeft
  // de praatwiebel ooit gezien. De apparaatstem is hier nep: hij "praat" 1,5 s.
  const praatCtx = await browser.newContext({ viewport: { width: 390, height: 844 } })
  await praatCtx.addInitScript(() => {
    const s = window.speechSynthesis
    if (!s) return
    let huidig = null
    // De stem kijkt zelf of het apparaat nog spreekt (sommige melden nooit "klaar").
    Object.defineProperty(s, 'speaking', { get: () => huidig !== null })
    s.speak = (u) => {
      huidig = u
      setTimeout(() => u.onstart?.(), 20)
      setTimeout(() => { if (huidig === u) { huidig = null; u.onend?.() } }, 1500)
    }
    s.cancel = () => { const u = huidig; huidig = null; u?.onend?.() }
  })
  const q = await praatCtx.newPage()
  await q.goto(`${URL}/les/weide-1/`, { waitUntil: 'networkidle' })
  await q.waitForTimeout(400)
  await q.getByRole('button', { name: /Verder/ }).first().click()
  const praatZichtbaar = () => q.evaluate(() => {
    const i = document.querySelector('[data-pip-gezicht] img[data-pip-praat]')
    return Boolean(i) && getComputedStyle(i).opacity !== '0'
  })
  await q.waitForTimeout(500)
  const tijdens = await praatZichtbaar()
  await q.waitForTimeout(2200)
  const daarna = await praatZichtbaar()
  meld('les: Pips mond beweegt terwijl hij praat, en houdt daarna op', tijdens && !daarna, `tijdens ${tijdens}, daarna ${daarna}`)
  // "Zeg het nog eens": ook dan beweegt de mond. Eerst deed hij dat alleen bij de zin
  // die Pip vanzelf zei (69e review, codebase B1), en de luidspreker is er juist voor
  // het kind dat niet leest.
  await q.getByRole('button', { name: 'Zeg het nog eens' }).first().click()
  await q.waitForTimeout(500)
  const herhaling = await praatZichtbaar()
  await q.waitForTimeout(2200)
  const naHerhaling = await praatZichtbaar()
  meld('les: ook bij "zeg het nog eens" beweegt Pips mond, en daarna niet meer', herhaling && !naHerhaling, `tijdens ${herhaling}, daarna ${naHerhaling}`)
  await praatCtx.close()
}

// Het paard in de held: een stip aantikken laat het springen, een veld zonder stip
// niet, en na drie sprongen staat er een weg naar de eerste les (36e review).
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const p = await ctx.newPage()
  await p.goto(`${URL}/`, { waitUntil: 'networkidle' })
  const bord = p.getByRole('group', { name: /Probeer het zelf/ })
  const paardOp = () => bord.locator('[data-square]').evaluateAll((vs) => vs.filter((v) => /paard/.test(v.getAttribute('aria-label'))).map((v) => v.dataset.square))
  const begin = (await paardOp()).join()
  await bord.locator('[data-square="a1"]').click()
  await p.waitForTimeout(200)
  const naFout = (await paardOp()).join()
  for (const v of ['e7', 'g6', 'e5']) {
    await bord.locator(`[data-square="${v}"]`).click()
    await p.waitForTimeout(250)
  }
  const eind = (await paardOp()).join()
  const link = await p.getByRole('link', { name: /Leer het met Pip/ }).getAttribute('href').catch(() => null)
  meld(
    'held: het paard springt alleen naar een stip, en na drie sprongen naar de les',
    begin === 'd5' && naFout === 'd5' && eind === 'e5' && /\/les\/weide-1\//.test(link ?? ''),
    `begin ${begin}, na fout ${naFout}, eind ${eind}, link ${link}`,
  )
  await ctx.close()
}

// De eerste stap van een nieuwe bezoeker: "Verder" in de kijkfase helemaal in beeld,
// ook op een kleine telefoon. De grotere Pip duwde hem eronder (39e review).
for (const [w, h] of [[360, 740], [375, 667]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } })
  const p = await ctx.newPage()
  await p.goto(`${URL}/les/weide-1/`, { waitUntil: 'networkidle' })
  await p.waitForTimeout(500)
  const r = await p.getByRole('button', { name: /^.?\s*Verder/ }).first().boundingBox()
  meld(`kijkfase: "Verder" in beeld op ${w}×${h}`, Boolean(r) && r.y + r.height <= h, r ? `onderkant ${Math.round(r.y + r.height)} px` : 'geen knop')
  await ctx.close()
}

// Wereld af: "Volgende les" in beeld en de wapenrij altijd 8 + 7, op elke breedte.
// Speelt weide-1 uit met weide-2 en -3 al af (39e review: 7+7+1 op 320, 9+6 op 393).
for (const [w, h] of [[320, 640], [393, 852], [1024, 768], [844, 390], [667, 375]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' })
  await ctx.addInitScript(() => {
    if (sessionStorage.getItem('z')) return
    sessionStorage.setItem('z', '1')
    const id = 'k', r = { sterren: 3, fouten: 0, hints: 0, laatst: 'x' }
    localStorage.setItem('schaakmaatje-v1', JSON.stringify({ version: 0, state: { profielen: [{ id, naam: 'Noor', leeftijd: 7, modus: 'pip', avatar: '🦊', gemaakt: 'x' }], actiefId: id, voortgang: { [id]: { 'weide-2': r, 'weide-3': r } } } }))
  })
  const p = await ctx.newPage()
  await p.goto(`${URL}/les/weide-1/`, { waitUntil: 'networkidle' })
  for (let i = 0; i < 10 && !(await p.getByRole('button', { name: /Ik ga het proberen/ }).count()); i++) {
    await p.getByRole('button', { name: /Verder/ }).first().click()
    await p.waitForTimeout(250)
  }
  await p.getByRole('button', { name: /Ik ga het proberen/ }).click()
  await p.waitForTimeout(500)
  for (const v of [['a1', 'c1', 'e1', 'g1'], ['b1', 'd1', 'f1', 'h1'], ['a8', 'c8', 'e8', 'g8'], ['d4', 'e5'], ['d5', 'e4']]) {
    for (const s of v) { await p.locator(`[data-square="${s}"]`).click(); await p.waitForTimeout(150) }
    await p.waitForTimeout(2300)
    for (let i = 0; i < 6; i++) {
      const d = p.getByRole('button', { name: /^(Verder|Ik ga het proberen)/ })
      if (!(await d.count())) break
      await d.first().click()
      await p.waitForTimeout(350)
    }
  }
  await p.getByText(/is af!/).waitFor({ timeout: 8000 }).catch(() => {})
  await p.waitForTimeout(400)
  const { rijen, knop } = await p.evaluate(() => {
    const ws = [...document.querySelectorAll('[aria-label="Jouw wereldwapens"] > *')]
    const tops = [...new Set(ws.map((e) => Math.round(e.getBoundingClientRect().top)))]
    const per = tops.map((t) => ws.filter((e) => Math.round(e.getBoundingClientRect().top) === t).length)
    const k = [...document.querySelectorAll('a')].find((a) => /Volgende les/.test(a.textContent))
    return { rijen: per.join('+'), knop: k ? Math.round(k.getBoundingClientRect().bottom) : null }
  })
  const pips = await p.evaluate(() => [...document.querySelectorAll('[data-pip-gezicht], [class*="wereldAfPip"]')].filter((e) => e.getBoundingClientRect().width > 0).length)
  // Altijd een Pip die juicht: op 667 dwars bleef er een ballon zonder Pip over (56e review).
  meld(`wereld af op ${w}×${h}: er juicht een Pip`, pips >= 1, `${pips} zichtbaar`)
  meld(`wereld af op ${w}×${h}: wapens 8+7 en "Volgende les" in beeld`, rijen === '8+7' && knop !== null && knop <= h, `rijen ${rijen}, knop onderkant ${knop}`)
  // Fase 2: op het feestscherm staat de weg naar het diploma van deze wereld.
  if (w === 393) {
    const href = await p.getByRole('link', { name: /Je diploma/ }).getAttribute('href').catch(() => null)
    meld('wereld af: een knop naar het diploma van deze wereld', href === '/diploma/wereld-weide/', `href ${href}`)
    // Terug vanaf het diploma mag de net afgemaakte les niet opnieuw beginnen (74e review).
    await p.getByRole('link', { name: /Je diploma/ }).click()
    await p.waitForURL(/\/diploma\/wereld-weide\/$/, { timeout: 5000 }).catch(() => {})
    await p.goBack().catch(() => {})
    await p.waitForTimeout(500)
    meld('wereld af → diploma → terug: niet opnieuw in de les', !/\/les\/weide-1\/$/.test(p.url()), p.url())
  }
  await ctx.close()
}

// Het diploma per wereld (fase 2): op één A4, als afbeelding te bewaren, delen met het
// plaatje maar zonder naam in de tekst, en dicht zolang de wereld niet af is. En het
// ouderscherm toont beide kinderen, met de diploma's van het getoonde kind.
{
  const weide = readdirSync(join(import.meta.dirname, '..', 'out', 'les')).filter((l) => /^weide-/.test(l))
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true })
  await ctx.addInitScript((weide) => {
    if (!sessionStorage.getItem('gezaaid')) {
      sessionStorage.setItem('gezaaid', '1')
      const r = { sterren: 3, fouten: 0, hints: 0, laatst: '2026-11-01' }
      localStorage.setItem('schaakmaatje-v1', JSON.stringify({
        version: 0,
        state: {
          profielen: [
            { id: 'a', naam: 'Femkeziet', leeftijd: 7, modus: 'pip', avatar: '🦊', gemaakt: '2026-11-01' },
            { id: 'b', naam: 'Broertje', leeftijd: 5, modus: 'pip', avatar: '🐻', gemaakt: '2026-11-01' },
          ],
          actiefId: 'a',
          voortgang: { a: Object.fromEntries(weide.map((l) => [l, r])), b: {} },
        },
      }))
    }
    window.__gedeeld = []
    Object.defineProperty(navigator, 'share', { value: async (d) => { window.__gedeeld.push({ ...d, files: d.files?.map((f) => f.name) }) } })
    Object.defineProperty(navigator, 'canShare', { value: () => true })
  }, weide)
  const p = await ctx.newPage()
  await p.goto(`${URL}/diploma/wereld-weide/`, { waitUntil: 'networkidle' })
  meld('wereld-diploma: naam en wereld staan erop', (await p.getByText('Femkeziet').count()) > 0 && (await p.getByRole('heading', { name: /Diploma De Weide/ }).count()) > 0)

  const bewaar = p.getByRole('button', { name: 'Bewaar als afbeelding' })
  await bewaar.waitFor({ timeout: 3000 }).catch(() => {})
  await p.waitForFunction(() => ![...document.querySelectorAll('button')].find((b) => b.textContent === 'Bewaar als afbeelding')?.disabled, null, { timeout: 5000 }).catch(() => {})
  const [download] = await Promise.all([p.waitForEvent('download', { timeout: 5000 }).catch(() => null), bewaar.click().catch(() => {})])
  let grootte = 0, png = false
  if (download) {
    const pad = await download.path()
    const buf = readFileSync(pad)
    grootte = buf.length
    png = buf.subarray(1, 4).toString() === 'PNG'
  }
  meld('wereld-diploma: bewaren geeft een echte PNG', grootte > 10_000 && png, `${download?.suggestedFilename() ?? 'geen download'}, ${grootte} bytes`)

  await p.getByRole('button', { name: 'Delen' }).click().catch(() => {})
  await p.waitForTimeout(200)
  const gedeeld = await p.evaluate(() => window.__gedeeld)
  meld(
    'wereld-diploma: delen stuurt het plaatje, en de tekst heeft geen naam',
    gedeeld.length === 1 && /\.png$/.test(gedeeld[0].files?.[0] ?? '') && !String(gedeeld[0].text).includes('Femkeziet') && !String(gedeeld[0].title).includes('Femkeziet'),
    JSON.stringify(gedeeld).slice(0, 160),
  )

  await p.emulateMedia({ media: 'print' })
  const pdf = (await p.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true })).toString('latin1')
  const paginas = (pdf.match(/\/Type\s*\/Page[^s]/g) ?? []).length
  meld('wereld-diploma: printen past op één A4', paginas === 1, `${paginas} pagina's`)
  await p.emulateMedia({ media: 'screen' })

  await p.goto(`${URL}/diploma/wereld-toren/`, { waitUntil: 'networkidle' })
  meld(
    'wereld-diploma: dicht zolang de wereld niet af is, met een knop naar de volgende les',
    (await p.getByRole('heading', { name: 'Nog even doorzetten' }).count()) > 0 && (await p.getByRole('button', { name: /Printen/ }).count()) === 0 &&
      /^\/les\//.test((await p.getByRole('link', { name: 'Naar de volgende les' }).getAttribute('href').catch(() => '')) ?? ''),
  )

  await p.goto(`${URL}/kaart/`, { waitUntil: 'networkidle' })
  // Zichtbaar, niet alleen in de DOM: in een dichtgeklapte wereld zag niemand hem (74e review).
  meld('kaart: link naar het diploma van een afgemaakte wereld, in beeld te krijgen', await p.locator('a[href="/diploma/wereld-weide/"]').first().isVisible().catch(() => false))

  await p.goto(`${URL}/ouders/`, { waitUntil: 'networkidle' })
  await losRekenslot(p)
  await p.waitForTimeout(300)
  const kinderen = await p.locator('[data-kind]').allInnerTexts()
  const femke = kinderen.find((t) => t.includes('Femkeziet')) ?? ''
  const broer = kinderen.find((t) => t.includes('Broertje')) ?? ''
  meld(
    'ouderscherm: elk kind met werelden, lessen en waar het nu is',
    kinderen.length === 2 && /1 van \d+ werelden af/.test(femke) && /speelt nu/.test(femke) && /0 van \d+ werelden af/.test(broer) && /Volgende les: .*\(De Weide\)/.test(broer),
    kinderen.map((t) => t.replace(/\s+/g, ' ')).join(' | ').slice(0, 200),
  )
  meld('ouderscherm: diploma van het getoonde kind te openen', (await p.locator('a[href="/diploma/wereld-weide/"]').count()) > 0)
  // Wisselen zegt wat het doet: "Bekijk" zette stil een ander kind aan het spel (74e review).
  const wissel = p.getByRole('button', { name: 'Laat Broertje spelen' })
  const heeftWissel = (await wissel.count()) === 1 && (await p.getByRole('button', { name: /^Bekijk/ }).count()) === 0
  if (heeftWissel) await wissel.click()
  await p.waitForTimeout(300)
  const status = await p.locator('[role=status]').filter({ hasText: 'speelt nu' }).innerText().catch(() => '')
  const focus = await p.evaluate(() => document.activeElement?.textContent ?? '')
  const actief = await p.evaluate(() => JSON.parse(localStorage.getItem('schaakmaatje-v1')).state.actiefId)
  meld(
    'ouderscherm: wisselen heet "Laat … spelen", meldt het, en zet de focus op het kind',
    heeftWissel && /Broertje speelt nu/.test(status) && /Wat kan Broertje nu/.test(focus) && actief === 'b',
    `knop ${heeftWissel}, status "${status}", focus "${focus}", actief ${actief}`,
  )
  await ctx.close()
}

// Een gedeelde diplomalink, geopend door iemand die Schaakmaatje nog niet kent: zeg wat
// het is en wijs in één tik naar de eerste les (74e review).
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const p = await ctx.newPage()
  await p.goto(`${URL}/diploma/wereld-toren/`, { waitUntil: 'networkidle' })
  const href = await p.getByRole('link', { name: 'Probeer de eerste les' }).getAttribute('href').catch(() => null)
  const uitleg = (await p.getByRole('heading', { name: 'Een diploma van Schaakmaatje' }).count()) > 0
  meld('diplomalink voor een nieuwe bezoeker: uitleg en de eerste les in één tik', uitleg && href === '/les/weide-1/', `kop ${uitleg}, href ${href}`)
  await ctx.close()
}

// Fase 3: de pagina voor scholen, de lesbrief en het artikelsjabloon. Wie hier via
// Google binnenkomt, moet zonder scrollen bij de eerste les kunnen, en de lesbrief
// moet op A4 passen zonder dat er iets opzij wegvalt.
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const p = await ctx.newPage()
  await p.goto(`${URL}/scholen/`, { waitUntil: 'networkidle' })
  const knop = p.getByRole('link', { name: /Probeer de eerste les/ }).first()
  const onder = await knop.evaluate((e) => e.getBoundingClientRect().bottom).catch(() => 9999)
  const href = await knop.getAttribute('href').catch(() => null)
  const lesbrief = (await p.locator('a[href="/scholen/lesbrief/"]').count()) > 0
  meld('scholen: eerste les boven de vouw, en de lesbrief te vinden', href === '/les/weide-1/' && onder <= 844 && lesbrief, `href ${href}, onderkant ${Math.round(onder)}`)

  await p.goto(`${URL}/scholen/lesbrief/`, { waitUntil: 'networkidle' })
  // Wie via Google op de lesbrief binnenkomt, moet ook hier zonder scrollen naar de les
  // kunnen (75e review: de enige grote knop was printen).
  const lesbriefLes = await p.getByRole('link', { name: /Probeer de eerste les/ }).first().evaluate((e) => [e.getAttribute('href'), e.getBoundingClientRect().bottom]).catch(() => [null, 9999])
  const lesbriefLinks = await p.locator('main table a[href^="/les/"]').count()
  meld(
    'lesbrief: eerste les boven de vouw, en de lessen in de tabel aan te tikken',
    lesbriefLes[0] === '/les/weide-1/' && lesbriefLes[1] <= 844 && lesbriefLinks > 10,
    `les ${lesbriefLes.join(' @ ')}, ${lesbriefLinks} leslinks in de tabel`,
  )
  const breed = await p.evaluate(() => document.documentElement.scrollWidth)
  await p.emulateMedia({ media: 'print' })
  const pdf = (await p.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true })).toString('latin1')
  const paginas = (pdf.match(/\/Type\s*\/Page[^s]/g) ?? []).length
  const knoppenOpPapier = await p.evaluate(() => [...document.querySelectorAll('button, footer, .btn')].filter((e) => e.getBoundingClientRect().height > 0).length)
  await p.emulateMedia({ media: 'screen' })
  meld(
    // Twee A4 sinds de teksten erin staan (december 2026): eerst sloop er een bijna leeg derde blad in.
    'lesbrief: past op het scherm en op twee A4, zonder knoppen op papier',
    breed <= 390 && paginas >= 1 && paginas <= 2 && knoppenOpPapier === 0,
    `breedte ${breed}, ${paginas} pagina's, ${knoppenOpPapier} knoppen of voet op papier`,
  )

  // Elk artikel, in de vorm die het in deze build heeft. Eerst hing deze regel aan één
  // artikel in de conceptbuild, en faalde hij op de gewone build die live gaat (75e review).
  //   "komt binnenkort" (gewone build, niet af): geen placeholder, noindex, geen canonical,
  //     en de eerste les boven de vouw;
  //   volledig (concept, of af): de eerste les boven de vouw en minstens drie leslinks;
  //     noindex precies zolang er geen canonical is (dus zolang het niet af is), en een
  //     artikel dat af is, heeft geen placeholder.
  const slugs = [...readFileSync(join(import.meta.dirname, '..', 'src', 'content', 'artikelen.ts'), 'utf8').matchAll(/slug: '([^']+)'/g)].map((m) => m[1])
  for (const slug of slugs) {
    await p.goto(`${URL}/artikelen/${slug}/`, { waitUntil: 'networkidle' })
    const html = await p.content()
    const robots = (await p.locator('meta[name=robots]').getAttribute('content').catch(() => '')) ?? ''
    const canonical = (await p.locator('link[rel=canonical]').count()) > 0
    const h1 = await p.locator('h1').innerText().catch(() => '')
    const les = await p.getByRole('link', { name: /Probeer de eerste les/ }).first().evaluate((e) => [e.getAttribute('href'), e.getBoundingClientRect().bottom]).catch(() => [null, 9999])
    const lesLinks = await p.locator('main a[href^="/les/"]').count()
    const binnenkort = /Dit artikel komt binnenkort/.test(html)
    const placeholder = /PLACEHOLDER/.test(html)
    const vooraan = h1 !== '' && les[0] === '/les/weide-1/' && les[1] <= 844
    if (binnenkort) {
      meld(
        `artikel ${slug}: "komt binnenkort" zonder placeholder, op noindex, met de eerste les`,
        vooraan && !placeholder && /noindex/.test(robots) && !canonical,
        `h1 "${h1}", les ${les.join(' @ ')}, placeholder ${placeholder}, robots ${robots}, canonical ${canonical}`,
      )
    } else {
      // Een spelletjestegel is helemaal aan te tikken, niet alleen de titel (75e review).
      const tegel = p.locator('main li:has(a[href^="/spel/"])').first()
      let heelTik = true
      if (await tegel.count()) {
        await tegel.scrollIntoViewIfNeeded()
        // Tik onderaan de tegel, op de uitleg: daar zat eerst geen link.
        heelTik = await tegel.evaluate((li) => {
          const r = li.getBoundingClientRect()
          return document.elementFromPoint(r.left + r.width / 2, r.bottom - 6)?.closest('a[href^="/spel/"]') != null
        })
      }
      meld(
        `artikel ${slug}: eerste les boven de vouw, leslinks, noindex zolang niet af, tegels heel tikbaar`,
        vooraan && lesLinks >= 3 && /noindex/.test(robots) === !canonical && !(canonical && placeholder) && heelTik,
        `h1 "${h1}", les ${les.join(' @ ')}, ${lesLinks} leslinks, robots ${robots}, canonical ${canonical}, placeholder ${placeholder}, tegel heel tikbaar ${heelTik}`,
      )
    }
  }

  // De voet met "Scholen" erbij: één regel op 360 breed (de gangbare Android-maat). Op
  // 320 zijn het twee nette regels; vier links van 48 px hoog passen daar niet naast elkaar.
  const smal = await browser.newContext({ viewport: { width: 360, height: 640 } })
  const q = await smal.newPage()
  await q.goto(`${URL}/over/`, { waitUntil: 'networkidle' })
  const rijen = await q.evaluate(() => new Set([...document.querySelectorAll('footer nav li')].map((li) => Math.round(li.getBoundingClientRect().top))).size)
  meld('voet: de links passen op één regel op 360 breed', rijen === 1, `${rijen} regels`)
  await smal.close()
  await ctx.close()
}

// Fase 4: vraagt de browser om niet gevolgd te worden (Global Privacy Control), dan telt de
// app niet mee. Het ouderscherm toont dan geen schakelaar die "aan" zegt maar niets doet:
// hij staat uit, is niet te bedienen, en de uitleg zegt waarom. En zonder dat signaal
// is hij gewoon aan en te bedienen.
{
  for (const gpc of [true, false]) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } })
    if (gpc) await ctx.addInitScript(() => Object.defineProperty(Navigator.prototype, 'globalPrivacyControl', { get: () => true }))
    const p = await ctx.newPage()
    await p.goto(`${URL}/ouders/`, { waitUntil: 'networkidle' })
    await losRekenslot(p)
    const schakel = p.getByRole('checkbox', { name: 'Anoniem meetellen' })
    const aan = await schakel.isChecked().catch(() => null)
    const bedienbaar = await schakel.isEnabled().catch(() => null)
    const uitleg = (await p.getByText(/je browser vraagt om niet gevolgd te worden/i).count()) > 0
    meld(
      gpc ? 'ouderscherm: browser vraagt om niet volgen, schakelaar uit en uitgelegd' : 'ouderscherm: zonder dat signaal staat meetellen aan en is het te bedienen',
      gpc ? aan === false && bedienbaar === false && uitleg : aan === true && bedienbaar === true && !uitleg,
      `aan ${aan}, te bedienen ${bedienbaar}, uitleg ${uitleg}`,
    )
    await ctx.close()
  }
}

/** Sleutel van een zin, zoals zinSleutel() in src/audio/voice.ts (djb2). */
function zinSleutel(tekst) {
  let h = 5381
  const z = tekst.trim().replace(/\s+/g, ' ')
  for (let i = 0; i < z.length; i++) h = ((h << 5) + h + z.charCodeAt(i)) >>> 0
  return h.toString(16).padStart(8, '0')
}
/** Het voorbeeld van de stemkiezer: src/content/voice.ts, STEM_PROEF. Moet in elke stem bestaan. */
const STEM_PROEF = 'Hoi! Zo praat ik nu.'
const stemManifest = () => ({ a: { model: 'eleven_v4' }, [zinSleutel(STEM_PROEF)]: { model: 'eleven_v4' } })
// Zo staat Pip live: naast de zinnen in v4 ook oude zinnen die niet meer in de app staan en
// dus nooit opnieuw worden ingesproken. Die telden eerst mee, en dan bleef de keuze weg.
const pipManifest = () => ({ ...stemManifest(), oud1: {}, oud2: {} })

// De stem van Pip (78e review). Zonder ingesproken Berend geen keuze: een knop die niets
// verandert, laten we niet zien. Met Berend wel, en dan moet hij doen wat hij zegt: "man"
// kiezen blijft staan, ook als een ouder daarna op de tekst "Stem van Pip" tikt (die drukte
// eerst stilletjes "vrouw" in), en "Standaard voor …" gooit de keuze niet weg.
for (const metBerend of [false, true]) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })
  await ctx.addInitScript(() => {
    if (sessionStorage.getItem('s')) return
    sessionStorage.setItem('s', '1')
    localStorage.setItem('schaakmaatje-v1', JSON.stringify({ version: 0, state: { profielen: [{ id: 'k', naam: 'Noor', leeftijd: 5, modus: 'pip', avatar: '🦊', gemaakt: 'x' }], actiefId: 'k', voortgang: {}, instellingen: {} } }))
  })
  const zinnen = stemManifest()
  await ctx.route('**/audio/manifest.json', (r) => r.fulfill({ json: pipManifest() }))
  await ctx.route('**/audio/berend/manifest.json', (r) => (metBerend ? r.fulfill({ json: zinnen }) : r.fulfill({ status: 404, body: '' })))
  const p = await ctx.newPage()
  await p.goto(`${URL}/ouders/`, { waitUntil: 'networkidle' })
  await losRekenslot(p)
  const groep = p.getByRole('group', { name: 'Stem van Pip' })
  await p.waitForTimeout(300)
  if (!metBerend) {
    meld('ouderscherm: zonder ingesproken Berend geen stemkeuze', (await groep.count()) === 0)
  } else {
    await groep.getByRole('button', { name: 'man' }).click()
    await p.getByText('Stem van Pip', { exact: true }).click()
    const naTekst = await groep.getByRole('button', { name: 'man' }).getAttribute('aria-pressed')
    await p.getByRole('button', { name: /Standaard voor/ }).click()
    const naHerstel = await groep.getByRole('button', { name: 'man' }).getAttribute('aria-pressed')
    const vrouwNaam = await groep.getByRole('button').first().getAttribute('aria-pressed')
    meld(
      'ouderscherm: stem "man" blijft gekozen, ook na een tik op de tekst en na "Standaard voor …"',
      naTekst === 'true' && naHerstel === 'true' && vrouwNaam === 'false',
      `na tekst ${naTekst}, na herstel ${naHerstel}`,
    )
  }
  await ctx.close()
}

// De stem kiezen in de stal, door het kind zelf. Zonder ingesproken Berend geen kiezer;
// met Berend kiest één tik de stem, blijft die bewaard, en zegt Pip iets in die stem.
for (const metBerend of [false, true]) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })
  await ctx.addInitScript(() => {
    if (sessionStorage.getItem('s')) return
    sessionStorage.setItem('s', '1')
    localStorage.setItem('schaakmaatje-v1', JSON.stringify({ version: 0, state: { profielen: [{ id: 'k', naam: 'Noor', leeftijd: 4, modus: 'pip', avatar: '🦊', gemaakt: 'x' }], actiefId: 'k', voortgang: {}, instellingen: {} } }))
  })
  const zinnen = stemManifest()
  await ctx.route('**/audio/manifest.json', (r) => r.fulfill({ json: pipManifest() }))
  await ctx.route('**/audio/berend/manifest.json', (r) => (metBerend ? r.fulfill({ json: zinnen }) : r.fulfill({ status: 404, body: '' })))
  // Welke opname er speelt: het voorbeeld moet in de gekozen stem klinken (79e review).
  const gespeeld = []
  await ctx.route('**/audio/**/*.mp3', (r) => {
    gespeeld.push(new globalThis.URL(r.request().url()).pathname)
    return r.fulfill({ status: 204, body: '' })
  })
  await ctx.route('**/audio/*.mp3', (r) => {
    gespeeld.push(new globalThis.URL(r.request().url()).pathname)
    return r.fulfill({ status: 204, body: '' })
  })
  const p = await ctx.newPage()
  await p.goto(`${URL}/stal/`, { waitUntil: 'networkidle' })
  await p.waitForTimeout(300)
  const groep = p.getByRole('radiogroup', { name: 'Hoe klinkt Pip?' })
  if (!metBerend) {
    // Eerst zeker weten dat de stal er is: anders slaagt "geen kiezer" ook op een leeg scherm.
    const stalEr = await p.getByText('De stal van Noor').isVisible().catch(() => false)
    meld('stal: zonder ingesproken Berend geen stemkiezer', stalEr && (await groep.count()) === 0, `stal in beeld ${stalEr}`)
  } else {
    const man = groep.getByRole('radio', { name: /mannenstem/ })
    const hoog = await man.evaluate((el) => el.getBoundingClientRect().height).catch(() => 0)
    await man.click()
    await p.waitForTimeout(300)
    const gekozen = await man.getAttribute('aria-checked')
    const bewaard = await p.evaluate(() => JSON.parse(localStorage.getItem('schaakmaatje-v1') ?? '{}').state?.instellingen?.k?.stem)
    const inStem = gespeeld.at(-1) ?? ''
    meld(
      'stal: een kind kiest de stem met één tik op een grote knop, die blijft bewaard, en Pip klinkt meteen in die stem',
      gekozen === 'true' && bewaard === 'berend' && hoog >= 64 && inStem.startsWith(`/audio/berend/${zinSleutel(STEM_PROEF)}`),
      `gekozen ${gekozen}, bewaard ${bewaard}, hoogte ${Math.round(hoog)}, speelde ${inStem || 'niets'}`,
    )
  }
  await ctx.close()
}

// De blunderwaarschuwing noemt het stuk dat de ander pakt. Een dame die voor een loper weg
// ging (9 min 3 = 6), heette "toren": het scherm raadde het stuk uit het verlies. Gemeld
// door Kaj, december 2026. Samen spelen: 1.e3 e5 2.c3 Lc5 3.Da4 Pf6 4.Db4?
{
  const ctx = await browser.newContext({ viewport: { width: 420, height: 950 } })
  await ctx.addInitScript(() => {
    if (sessionStorage.getItem('b')) return
    sessionStorage.setItem('b', '1')
    localStorage.setItem('schaakmaatje-v1', JSON.stringify({ version: 0, state: { profielen: [{ id: 'k', naam: 'Noor', leeftijd: 8, modus: 'schaker', avatar: '🦊', gemaakt: 'x' }], actiefId: 'k', voortgang: {}, instellingen: {} } }))
  })
  const p = await ctx.newPage()
  await p.goto(`${URL}/spelen/samen/`, { waitUntil: 'networkidle' })
  await p.waitForTimeout(500)
  await p.getByRole('button', { name: 'Beginnen', exact: true }).click()
  await p.waitForTimeout(400)
  for (const [a, z] of [['e2', 'e3'], ['e7', 'e5'], ['c2', 'c3'], ['f8', 'c5'], ['d1', 'a4'], ['g8', 'f6'], ['a4', 'b4']]) {
    await p.locator(`[data-square="${a}"]`).click()
    await p.locator(`[data-square="${z}"]`).click()
    await p.waitForTimeout(700)
  }
  const tekst = (await p.getByRole('alertdialog').textContent().catch(() => '')) ?? ''
  await ctx.close()
  meld('blunderwaarschuwing noemt het stuk dat de ander pakt: je dame, geen toren', /je dame pakken/.test(tekst) && !/toren/.test(tekst), tekst.trim().slice(0, 90) || 'geen waarschuwing')
}

// Pip zegt de naam van een nieuw kind ("Hoi Nova!"), uit het pakketje van de beginletter.
// De naam zelf mag in geen enkel verzoek staan: alleen /audio/namen/n.json. Kaj, december 2026.
{
  const EERSTE_KEER = 'Welkom in mijn stal! Druk op de grote knop, dan gaan we samen beginnen.'
  const ctx = await browser.newContext({ viewport: { width: 420, height: 950 } })
  await ctx.addInitScript(() => {
    window.__gespeeld = []
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      window.__gespeeld.push(this.src.startsWith('data:') ? 'naam' : this.src)
      return play.call(this)
    }
  })
  const verzoeken = []
  ctx.on('request', (r) => verzoeken.push(r.url()))
  await ctx.route('**/audio/manifest.json', (r) => r.fulfill({ json: { [zinSleutel(EERSTE_KEER)]: { model: 'eleven_v4' } } }))
  await ctx.route('**/audio/namen/*.json', (r) => r.fulfill({ json: { nova: { model: 'eleven_v4', mp3: 'SUQz' } } }))
  await ctx.route('**/audio/*.mp3', (r) => r.fulfill({ status: 204, body: '' }))
  const p = await ctx.newPage()
  await p.goto(URL, { waitUntil: 'networkidle' })
  await p.getByRole('textbox').first().fill('Nova')
  await p.waitForTimeout(300)
  // Typen alleen haalt nog niets op: anders ziet de server elke letter (80e review).
  const tijdensTypen = verzoeken.filter((u) => u.includes('/namen/')).length
  await p.getByRole('button', { name: /Beginnen/ }).click()
  await p.waitForTimeout(1500)
  const gespeeld = await p.evaluate(() => window.__gespeeld)
  await ctx.close()
  const lek = verzoeken.filter((u) => u.toLowerCase().includes('nova'))
  const pakket = verzoeken.filter((u) => u.includes('/namen/')).map((u) => new globalThis.URL(u).pathname)
  const daarna = gespeeld.indexOf('naam') >= 0 && gespeeld.slice(gespeeld.indexOf('naam')).some((g) => g.includes(zinSleutel(EERSTE_KEER)))
  meld(
    'nieuw kind: Pip zegt eerst de naam en dan het welkom, en alleen de beginletter gaat over de lijn',
    lek.length === 0 && tijdensTypen === 0 && pakket.length > 0 && pakket.every((u) => u.endsWith('/audio/namen/n.json')) && daarna,
    `tijdens typen ${tijdensTypen}, gespeeld ${JSON.stringify(gespeeld.map((g) => (g === 'naam' ? g : g.split('/').pop())))}, pakket ${pakket.join(' ')}, lek ${lek.join(' ') || 'geen'}`,
  )
}

// Bij terugkomst zegt Pip "Hoi Nova!" voor zijn welkom, op de eerste tik, en één keer per
// bezoek: na een les terug op het beginscherm niet nog eens. Kaj, december 2026.
{
  const ctx = await browser.newContext({ viewport: { width: 420, height: 950 } })
  await ctx.addInitScript(() => {
    window.__gespeeld = []
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      window.__gespeeld.push(this.src.startsWith('data:') ? 'naam' : 'zin')
      return play.call(this)
    }
    // Elke zin heeft een opname, zodat het welkom (welke variant ook) uit een mp3 komt.
    const echtFetch = window.fetch.bind(window)
    window.fetch = (url, ...rest) =>
      String(url).endsWith('/audio/manifest.json')
        ? Promise.resolve({ ok: true, json: async () => new Proxy({}, { has: (_, k) => typeof k === 'string' && /^[0-9a-f]{8}$/.test(k), get: (_, k) => (typeof k === 'string' && /^[0-9a-f]{8}$/.test(k) ? {} : undefined) }) })
        : echtFetch(url, ...rest)
    if (sessionStorage.getItem('t')) return
    sessionStorage.setItem('t', '1')
    localStorage.setItem('schaakmaatje-v1', JSON.stringify({ version: 0, state: { profielen: [{ id: 'k', naam: 'Nova', leeftijd: 6, modus: 'pip', avatar: '🦊', gemaakt: 'x' }], actiefId: 'k', voortgang: { k: { 'weide-1': { sterren: 3, fouten: 0, hints: 0, laatst: 'x' } } }, instellingen: {} } }))
  })
  await ctx.route('**/audio/namen/*.json', (r) => r.fulfill({ json: { nova: { model: 'eleven_v4', mp3: 'SUQz' } } }))
  await ctx.route('**/audio/*.mp3', (r) => r.fulfill({ status: 204, body: '' }))
  const p = await ctx.newPage()
  await p.goto(URL, { waitUntil: 'networkidle' })
  await p.waitForTimeout(500)
  const vooraf = (await p.evaluate(() => window.__gespeeld)).length
  await p.getByRole('button', { name: 'Zeg het nog eens' }).first().click()
  await p.waitForTimeout(1500)
  const eerste = await p.evaluate(() => window.__gespeeld.slice())
  await p.getByRole('button', { name: 'Zeg het nog eens' }).first().click()
  await p.waitForTimeout(1500)
  const tweede = (await p.evaluate(() => window.__gespeeld.slice())).slice(eerste.length)
  await ctx.close()
  meld(
    'terugkomst: Pip zegt de naam voor zijn welkom op de eerste tik, en daarna niet nog eens',
    vooraf === 0 && eerste[0] === 'naam' && !tweede.includes('naam'),
    `vooraf ${vooraf}, eerste tik ${JSON.stringify(eerste)}, tweede tik ${JSON.stringify(tweede)}`,
  )
}

// De installatieknop: verschijnt zodra de browser de installatievraag geeft, en roept
// die pas op als de ouder tikt.
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } })
  await ctx.addInitScript(() => {
    window.__gevraagd = 0
    window.addEventListener('load', () => {
      const e = new Event('beforeinstallprompt', { cancelable: true })
      e.prompt = async () => { window.__gevraagd++ }
      e.userChoice = Promise.resolve({ outcome: 'dismissed' })
      window.dispatchEvent(e)
    })
  })
  const p = await ctx.newPage()
  await p.goto(`${URL}/over/`, { waitUntil: 'networkidle' })
  const knop = p.getByRole('button', { name: 'Zet Pip op je beginscherm' })
  const er = (await knop.count()) > 0
  if (er) await knop.click()
  await p.waitForTimeout(200)
  const gevraagd = await p.evaluate(() => window.__gevraagd)
  meld('installatieknop: verschijnt na de vraag van de browser en vraagt pas bij een tik', er && gevraagd === 1, `knop ${er}, gevraagd ${gevraagd}`)
  await ctx.close()
}

meld('geen fouten in de console', consolefouten.length === 0, consolefouten.slice(0, 3).join(' | '))

await browser.close()

const gezakt = uitkomsten.filter((u) => !u.goed)
console.log(`\n${uitkomsten.length - gezakt.length} van de ${uitkomsten.length} in orde.`)
if (gezakt.length) process.exit(1)
