'use client'

/** Printen vanuit de browser; "Opslaan als pdf" zit in hetzelfde venster. */
export function PrintKnop() {
  return (
    // Tweede knop: de eerste is "Probeer de eerste les" (75e review). Korte tekst, zodat
    // hij op 320 niet over twee regels loopt.
    <button type="button" className="btn btn--big" onClick={() => window.print()}>
      <span aria-hidden="true">🖨️</span> Printen of pdf
    </button>
  )
}
