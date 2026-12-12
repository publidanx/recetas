import { lazy, Suspense, useEffect } from 'react'
import Cabecera from './components/Cabecera'
import { CuentaSuspendida } from './components/Estados'
import ToastProvider from './components/ToastProvider'
import { nombreDe } from './lib/auth'
import { registrarUso } from './lib/uso'
import { usePerfil } from './hooks/usePerfil'
import { useRecetas } from './hooks/useRecetas'
import { useRuta } from './hooks/useRuta'
import { useSesion } from './hooks/useSesion'
import Entrar from './pages/Entrar'
import FormReceta from './pages/FormReceta'
import Inicio from './pages/Inicio'
import NuevaContrasena from './pages/NuevaContrasena'
import Receta, { RecetaNoEncontrada } from './pages/Receta'

// Solo lo descargan los administradores
const Admin = lazy(() => import('./pages/Admin'))

export default function App() {
  const ruta = useRuta()
  const datos = useRecetas()
  const { usuario, listo } = useSesion()
  const perfil = usePerfil(usuario)
  const [seccion, id, accion] = ruta
  const clave = ruta.join('/')

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [clave])

  // Al saber si hay sesión, para atribuir la visita a su cuenta
  useEffect(() => {
    if (listo) registrarUso('visite')
  }, [listo])

  // Ya con sesión, la pantalla de entrar no tiene sentido: vamos al destino.
  useEffect(() => {
    if (seccion === 'connexion' && usuario) window.location.replace('#/' + ruta.slice(1).join('/'))
  }, [seccion, usuario, ruta])

  const puedeEditar = (r) =>
    perfil.admin || Boolean(usuario && !perfil.suspendido && r?.user_id && r.user_id === usuario.id)
  const cargando = <RecetaNoEncontrada cargando />
  const pedirSesion = (destino, motivo) =>
    listo ? <Entrar key={destino} destino={destino} motivo={motivo} /> : cargando

  const crear = (d) => datos.crear({ ...d, user_id: usuario.id, autor_nombre: nombreDe(usuario) })

  let pagina
  if (seccion === 'connexion') {
    pagina = <Entrar key={clave} destino={'/' + ruta.slice(1).join('/')} />
  } else if (seccion === 'nouveau-mot-de-passe') {
    pagina = listo ? <NuevaContrasena usuario={usuario} /> : cargando
  } else if (seccion === 'admin') {
    if (!usuario) pagina = pedirSesion('/admin', 'Connectez-vous avec un compte administrateur.')
    else if (perfil.cargando) pagina = cargando
    else if (perfil.admin)
      pagina = (
        <Suspense fallback={cargando}>
          <Admin usuario={usuario} />
        </Suspense>
      )
    else pagina = <Inicio {...datos} />
  } else if (seccion === 'nouvelle') {
    if (!usuario) pagina = pedirSesion('/nouvelle', 'Connectez-vous ou créez un compte pour ajouter des recettes.')
    else if (perfil.suspendido) pagina = <CuentaSuspendida />
    else pagina = <FormReceta key="nueva" onGuardar={crear} />
  } else if (seccion === 'recette') {
    const receta = datos.recetas.find((r) => String(r.id) === id)
    if (!receta) pagina = <RecetaNoEncontrada cargando={datos.estado === 'cargando'} />
    else if (accion === 'modifier' && !usuario)
      pagina = pedirSesion(`/recette/${id}/modifier`, 'Connectez-vous pour modifier vos recettes.')
    else if (accion === 'modifier' && puedeEditar(receta))
      pagina = <FormReceta key={`editar-${id}`} receta={receta} onGuardar={(d) => datos.actualizar(receta.id, d)} />
    else pagina = <Receta key={id} receta={receta} puedeEditar={puedeEditar(receta)} onEliminar={datos.eliminar} />
  } else {
    pagina = <Inicio {...datos} />
  }

  const enFormulario = ['nouvelle', 'connexion', 'nouveau-mot-de-passe'].includes(seccion) || accion === 'modifier'

  return (
    <ToastProvider>
      <Cabecera usuario={usuario} admin={perfil.admin} listo={listo} mostrarNueva={!enFormulario} />
      {pagina}
    </ToastProvider>
  )
}
