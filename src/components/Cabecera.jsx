import Icon from './Icon'

export default function Cabecera({ mostrarNueva = true }) {
  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-paper/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <a href="#/" className="flex items-center gap-2.5 rounded-full">
          <span className="grid size-9 place-items-center rounded-full bg-accent text-accent-ink">
            <Icon name="chef" size={18} />
          </span>
          <span className="font-display text-xl font-semibold tracking-tight">Recetario</span>
        </a>
        {mostrarNueva && (
          <a href="#/nueva" className="btn btn-primary">
            <Icon name="plus" size={18} />
            <span className="hidden sm:inline">Nueva receta</span>
            <span className="sm:hidden">Nueva</span>
          </a>
        )}
      </div>
    </header>
  )
}
