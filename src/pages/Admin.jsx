import { useCallback, useEffect, useState } from 'react'
import Confirmar from '../components/Confirmar'
import { EstadoError } from '../components/Estados'
import Icon from '../components/Icon'
import { cambiarUsuario, leerPanel } from '../lib/api'
import { useToast } from '../lib/toast'

const num = (n) => Number(n ?? 0).toLocaleString('fr-FR')
const tamano = (b) =>
  b >= 1e9
    ? `${(b / 1e9).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Go`
    : `${(b / 1e6).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Mo`
// Las fechas sin hora ("2026-12-12") se leen como día local, no como medianoche UTC.
const aFecha = (d) => new Date(d.length === 10 ? `${d}T00:00` : d)
const dia = (d) => (d ? aFecha(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : '—')
const diaCorto = (d) => aFecha(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
const momento = (d) =>
  new Date(d).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

const ACCIONES = {
  recette_creee: 'a ajouté la recette',
  recette_modifiee: 'a modifié la recette',
  recette_supprimee: 'a supprimé la recette',
  admin_ajoute: 'a nommé administrateur',
  admin_retire: 'a retiré les droits d’administrateur à',
  compte_suspendu: 'a suspendu le compte de',
  compte_reactive: 'a réactivé le compte de',
}

function Bloque({ titulo, nota, children, className = '' }) {
  return (
    <section className={`min-w-0 rounded-3xl border border-line bg-card p-5 sm:p-7 ${className}`}>
      <h2 className="font-display text-2xl font-semibold">{titulo}</h2>
      {nota && <p className="mt-1 text-sm text-muted">{nota}</p>}
      <div className="mt-5">{children}</div>
    </section>
  )
}

function Dato({ etiqueta, valor, detalle }) {
  return (
    <div className="rounded-2xl border border-line bg-card p-4 sm:p-5">
      <dt className="text-sm text-muted">{etiqueta}</dt>
      <dd className="mt-1 font-display text-3xl font-semibold sm:text-4xl">{valor}</dd>
      <dd className="mt-1 text-sm text-muted">{detalle}</dd>
    </div>
  )
}

function GraficoVistas({ serie }) {
  const [activo, setActivo] = useState(null)
  const max = Math.max(...serie.map((d) => d.vistas), 1)
  const d = serie[activo]

  return (
    <>
      <p className="h-6 text-sm text-muted" aria-live="polite">
        {d ? (
          <>
            <span className="font-semibold text-ink">
              {num(d.vistas)} vue{d.vistas > 1 ? 's' : ''}
            </span>{' '}
            · {num(d.visitas)} visite{d.visitas > 1 ? 's' : ''} · {diaCorto(d.dia)}
          </>
        ) : (
          `Maximum : ${num(max)} par jour`
        )}
      </p>
      <div className="mt-2 flex h-44 items-stretch border-b border-line" onPointerLeave={() => setActivo(null)} aria-hidden="true">
        {serie.map((p, i) => (
          <div key={p.dia} className="flex flex-1 items-end px-px" onPointerEnter={() => setActivo(i)} onPointerDown={() => setActivo(i)}>
            <div
              className={`w-full rounded-t bg-accent transition-opacity ${activo === null || activo === i ? '' : 'opacity-40'}`}
              style={{ height: `${(p.vistas / max) * 100}%`, minHeight: p.vistas ? 3 : 0 }}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-xs text-muted" aria-hidden="true">
        <span>{diaCorto(serie[0].dia)}</span>
        <span>{diaCorto(serie[serie.length - 1].dia)}</span>
      </div>
      <details className="mt-4 text-sm">
        <summary className="cursor-pointer text-muted hover:text-ink">Voir les chiffres</summary>
        <div className="mt-3 max-h-64 overflow-y-auto">
          <table className="w-full text-left tabular-nums">
            <thead className="text-muted">
              <tr>
                <th className="py-1 font-medium">Jour</th>
                <th className="py-1 text-right font-medium">Recettes vues</th>
                <th className="py-1 text-right font-medium">Visites</th>
              </tr>
            </thead>
            <tbody>
              {[...serie].reverse().map((p) => (
                <tr key={p.dia} className="border-t border-line">
                  <td className="py-1.5">{diaCorto(p.dia)}</td>
                  <td className="py-1.5 text-right">{num(p.vistas)}</td>
                  <td className="py-1.5 text-right">{num(p.visitas)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  )
}

function FilaUsuario({ u, esYo, onPedir }) {
  return (
    <li className="flex flex-col gap-4 py-5 lg:flex-row lg:items-center lg:justify-between">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2 font-semibold">
          <span className="truncate">{u.nombre || u.email}</span>
          {esYo && <span className="text-sm font-normal text-muted">(vous)</span>}
          {u.rol === 'admin' && <span className="rounded-full bg-herb-soft px-2.5 py-0.5 text-xs text-herb">Administrateur</span>}
          {u.suspendido && <span className="rounded-full border border-danger px-2.5 py-0.5 text-xs text-danger">Suspendu</span>}
        </p>
        <p className="truncate text-sm text-muted">{u.email}</p>
        <p className="mt-1 text-sm text-muted">
          {num(u.recetas)} recette{u.recetas > 1 ? 's' : ''} · {num(u.vistas)} vue{u.vistas > 1 ? 's' : ''} en 30 jours · Inscription&nbsp;: {dia(u.creado)} ·
          Dernière activité&nbsp;: {dia(u.ultima_actividad)}
        </p>
      </div>
      {!esYo && (
        <div className="flex shrink-0 flex-wrap gap-2">
          <button className="btn btn-ghost" onClick={() => onPedir(u, { rol: u.rol === 'admin' ? 'membre' : 'admin' })}>
            {u.rol === 'admin' ? 'Retirer les droits' : 'Nommer administrateur'}
          </button>
          <button className={`btn btn-ghost ${u.suspendido ? '' : 'text-danger'}`} onClick={() => onPedir(u, { suspendido: !u.suspendido })}>
            {u.suspendido ? 'Réactiver' : 'Suspendre'}
          </button>
        </div>
      )}
    </li>
  )
}

function textoConfirmar({ u, cambio }) {
  const quien = u.nombre || u.email
  if (cambio.rol === 'admin')
    return { titulo: 'Nommer administrateur ?', accion: 'Nommer', peligro: false, texto: `${quien} pourra modifier et supprimer toutes les recettes et gérer les comptes.` }
  if (cambio.rol === 'membre')
    return { titulo: 'Retirer les droits ?', accion: 'Retirer', peligro: true, texto: `${quien} ne pourra plus gérer que ses propres recettes.` }
  if (cambio.suspendido)
    return { titulo: 'Suspendre ce compte ?', accion: 'Suspendre', peligro: true, texto: `${quien} ne pourra plus ajouter, modifier ni supprimer de recettes. Ses recettes restent visibles.` }
  return { titulo: 'Réactiver ce compte ?', accion: 'Réactiver', peligro: false, texto: `${quien} pourra de nouveau publier des recettes.` }
}

export default function Admin({ usuario }) {
  const toast = useToast()
  const [panel, setPanel] = useState(null)
  const [error, setError] = useState(null)
  const [pedido, setPedido] = useState(null)
  const [abierto, setAbierto] = useState(false)
  const [ocupado, setOcupado] = useState(false)

  const cargar = useCallback(
    () =>
      leerPanel()
        .then((p) => {
          setPanel(p)
          setError(null)
        })
        .catch(setError),
    [],
  )

  useEffect(() => {
    document.title = 'Administration · Recettier'
    cargar()
  }, [cargar])

  const aplicar = async () => {
    const { u, cambio } = pedido
    setOcupado(true)
    try {
      await cambiarUsuario(u.id, { rol: u.rol, suspendido: u.suspendido, ...cambio })
      toast('Compte mis à jour')
      await cargar()
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setOcupado(false)
      setAbierto(false)
    }
  }

  if (!panel) {
    if (error) return <main className="px-4"><EstadoError mensaje={error.message} onReintentar={cargar} /></main>
    return (
      <main className="mx-auto max-w-6xl px-4 pt-10 pb-24 sm:px-6" role="status" aria-label="Chargement">
        <div className="skeleton h-14 w-72 rounded-xl" />
        <div className="mt-10 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="skeleton h-32 rounded-2xl" />
          ))}
        </div>
      </main>
    )
  }

  const { resumen: r, usuarios, registro } = panel
  const hayVistas = r.serie.some((d) => d.vistas > 0)

  return (
    <main className="mx-auto max-w-6xl px-4 pt-10 pb-24 sm:px-6">
      <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-6xl">Administration</h1>
      <p className="mt-3 text-muted">Usage des 30 derniers jours, comptes et modifications.</p>

      <dl className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Dato etiqueta="Membres" valor={num(r.usuarios)} detalle={`+${num(r.usuarios_nuevos)} en 30 jours`} />
        <Dato etiqueta="Membres actifs" valor={num(r.activos_30)} detalle={`dont ${num(r.activos_7)} sur 7 jours`} />
        <Dato etiqueta="Visites" valor={num(r.visitas)} detalle="avec ou sans compte" />
        <Dato etiqueta="Recettes vues" valor={num(r.vistas)} detalle={r.visitas ? `${(r.vistas / r.visitas).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} par visite` : 'en 30 jours'} />
        <Dato etiqueta="Mode cuisine" valor={num(r.cocinas)} detalle="lancements en 30 jours" />
        <Dato etiqueta="Recettes" valor={num(r.recetas)} detalle="publiées au total" />
        <Dato etiqueta="Photos" valor={tamano(r.bytes_fotos)} detalle="1 Go inclus (offre gratuite)" />
        <Dato etiqueta="Base de données" valor={tamano(r.bytes_base)} detalle="500 Mo inclus (offre gratuite)" />
      </dl>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Bloque titulo="Recettes vues par jour">
          {hayVistas ? <GraficoVistas serie={r.serie} /> : <p className="text-muted">Pas encore de données. Le compteur démarre avec cette version.</p>}
        </Bloque>
        <Bloque titulo="Les plus consultées">
          {r.top.length ? (
            <ol className="divide-y divide-line">
              {r.top.map((t) => (
                <li key={t.id} className="py-3 first:pt-0">
                  <a href={`#/recette/${t.id}`} className="font-semibold hover:text-accent">
                    {t.nombre}
                  </a>
                  <p className="text-sm text-muted">
                    {num(t.vistas)} vue{t.vistas > 1 ? 's' : ''} · cuisinée {num(t.cocinas)} fois
                  </p>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-muted">Aucune recette consultée pour l’instant.</p>
          )}
        </Bloque>
      </div>

      <Bloque
        titulo="Membres"
        nota={r.usuarios > usuarios.length ? `Les ${usuarios.length} plus récents sur ${num(r.usuarios)}.` : undefined}
        className="mt-6"
      >
        <ul className="-my-5 divide-y divide-line">
          {usuarios.map((u) => (
            <FilaUsuario
              key={u.id}
              u={u}
              esYo={u.id === usuario.id}
              onPedir={(quien, cambio) => {
                setPedido({ u: quien, cambio })
                setAbierto(true)
              }}
            />
          ))}
        </ul>
      </Bloque>

      <Bloque titulo="Dernières modifications" nota="Les 30 plus récentes." className="mt-6">
        {registro.length ? (
          <ul className="-my-3 divide-y divide-line">
            {registro.map((g) => (
              <li key={g.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:justify-between sm:gap-6">
                <p className="min-w-0">
                  <span className="font-semibold">{g.autor || 'Compte supprimé'}</span> {ACCIONES[g.accion] ?? g.accion}{' '}
                  {g.receta_id ? (
                    <a href={`#/recette/${g.receta_id}`} className="font-semibold hover:text-accent">
                      {g.detalle}
                    </a>
                  ) : (
                    <span className="font-semibold">{g.detalle}</span>
                  )}
                </p>
                <time dateTime={g.creado} className="shrink-0 text-sm text-muted">
                  {momento(g.creado)}
                </time>
              </li>
            ))}
          </ul>
        ) : (
          <p className="flex items-center gap-2 text-muted">
            <Icon name="list" size={16} /> Aucune modification enregistrée pour l’instant.
          </p>
        )}
      </Bloque>

      {pedido && (
        <Confirmar
          {...textoConfirmar(pedido)}
          abierto={abierto}
          enCurso="Enregistrement…"
          ocupado={ocupado}
          onConfirmar={aplicar}
          onCancelar={() => setAbierto(false)}
        />
      )}
    </main>
  )
}
