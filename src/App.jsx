import { useEffect } from 'react'
import Cabecera from './components/Cabecera'
import ToastProvider from './components/ToastProvider'
import { nombreDe } from './lib/auth'
import { useRecetas } from './hooks/useRecetas'
import { useRuta } from './hooks/useRuta'
import { useSesion } from './hooks/useSesion'
import Entrar from './pages/Entrar'
import FormReceta from './pages/FormReceta'
import Inicio from './pages/Inicio'
import NuevaContrasena from './pages/NuevaContrasena'
import Receta, { RecetaNoEncontrada } from './pages/Receta'

export default function App() {
  const ruta = useRuta()
  const datos = useRecetas()
  const { usuario, listo } = useSesion()
  const [seccion, id, accion] = ruta
  const clave = ruta.join('/')

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [clave])

  // Ya con sesión, la pantalla de entrar no tiene sentido: vamos al destino.
  useEffect(() => {
    if (seccion === 'entrar' && usuario) window.location.replace('#/' + ruta.slice(1).join('/'))
  }, [seccion, usuario, ruta])

  const esAutor = (r) => Boolean(usuario && r?.user_id && r.user_id === usuario.id)
  const pedirSesion = (destino, motivo) =>
    listo ? <Entrar key={destino} destino={destino} motivo={motivo} /> : <RecetaNoEncontrada cargando />

  const crear = (d) => datos.crear({ ...d, user_id: usuario.id, autor_nombre: nombreDe(usuario) })

  let pagina
  if (seccion === 'entrar') {
    pagina = <Entrar key={clave} destino={'/' + ruta.slice(1).join('/')} />
  } else if (seccion === 'nueva-contrasena') {
    pagina = listo ? <NuevaContrasena usuario={usuario} /> : <RecetaNoEncontrada cargando />
  } else if (seccion === 'nueva') {
    pagina = usuario ? (
      <FormReceta key="nueva" onGuardar={crear} />
    ) : (
      pedirSesion('/nueva', 'Entra o crea una cuenta para añadir recetas.')
    )
  } else if (seccion === 'receta') {
    const receta = datos.recetas.find((r) => String(r.id) === id)
    if (!receta) pagina = <RecetaNoEncontrada cargando={datos.estado === 'cargando'} />
    else if (accion === 'editar' && !usuario) pagina = pedirSesion(`/receta/${id}/editar`, 'Entra para editar tus recetas.')
    else if (accion === 'editar' && esAutor(receta))
      pagina = <FormReceta key={`editar-${id}`} receta={receta} onGuardar={(d) => datos.actualizar(receta.id, d)} />
    else pagina = <Receta key={id} receta={receta} esAutor={esAutor(receta)} onEliminar={datos.eliminar} />
  } else {
    pagina = <Inicio {...datos} />
  }

  const enFormulario = seccion === 'nueva' || accion === 'editar' || seccion === 'entrar' || seccion === 'nueva-contrasena'

  return (
    <ToastProvider>
      <Cabecera usuario={usuario} listo={listo} mostrarNueva={!enFormulario} />
      {pagina}
    </ToastProvider>
  )
}
