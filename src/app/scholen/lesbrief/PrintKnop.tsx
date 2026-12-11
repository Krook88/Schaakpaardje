'use client'

/** Printen vanuit de browser; "Opslaan als pdf" zit in hetzelfde venster. */
export function PrintKnop() {
  return (
    <button type="button" className="btn btn--primary btn--big" onClick={() => window.print()}>
      <span aria-hidden="true">🖨️</span> Printen of als pdf bewaren
    </button>
  )
}
