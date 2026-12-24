import { ALLE_LESSEN } from '@/content'
import { alleOpgaven, type Exercise } from '@/content/types'

/**
 * De knoppen uitleggen, op het moment dat een kind ze voor het eerst nodig heeft.
 *
 * Pip vertelde alles over het bord maar niets over het scherm: na "Hoi! Ik ben Pip" moest
 * een kind dat niet leest zelf bedenken dat het op Verder moest drukken (Kaj, december
 * 2026). Geen rondleiding vooraf: wie voor het eerst ergens is, onthoudt één ding.
 */
type Voortgang = Record<string, { sterren?: number } | undefined>

/** Nog geen les met twee sterren: dan wijst Pip de knoppen aan. Met één ster is de volgende
 *  les nog dicht, en juist dat kind kan de uitleg gebruiken. */
export function isNieuweling(voortgang: Voortgang): boolean {
  return !Object.values(voortgang).some((v) => (v?.sterren ?? 0) >= 2)
}

/** Opgaven waarin je eerst een stuk aantikt en dan een veld. */
export function isZetOpgave(o: Exercise): boolean {
  return o.kind === 'move' || o.kind === 'reach' || o.kind === 'captureAll' || o.kind === 'regelZet'
}

/** Nog geen les af waarin een stuk verzet moest worden: dan legt Pip dat eerst uit. */
export function nogNooitGezet(voortgang: Voortgang): boolean {
  return !ALLE_LESSEN.some((l) => (voortgang[l.id]?.sterren ?? 0) > 0 && alleOpgaven(l).some(isZetOpgave))
}
