import { useEffect, useRef, type ReactNode } from 'react'

/** Ventana emergente sobre <dialog>: Esc, foco y fondo los resuelve el navegador. */
export function Ventana({ titulo, alCerrar, children }: { titulo: string; alCerrar: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = ref.current!
    if (!d.open) d.showModal()
    return () => d.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby="titulo-ventana"
      onCancel={(e) => {
        e.preventDefault()
        alCerrar()
      }}
      onClick={(e) => e.target === ref.current && alCerrar()}
    >
      <div className="ventana">
        <header>
          <h2 id="titulo-ventana">{titulo}</h2>
          <button type="button" className="cerrar" onClick={alCerrar} aria-label="Cerrar">
            ×
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
