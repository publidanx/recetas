import { useEffect } from 'react'
import Cabecera from './components/Cabecera'
import ToastProvider from './components/ToastProvider'
import { useRecetas } from './hooks/useRecetas'
import { useRuta } from './hooks/useRuta'
import FormReceta from './pages/FormReceta'
import Inicio from './pages/Inicio'
import Receta, { RecetaNoEncontrada } from './pages/Receta'

export default function App() {
  const ruta = useRuta()
  const datos = useRecetas()
  const [seccion, id, accion] = ruta
  const clave = ruta.join('/')

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [clave])

  let pagina
  if (seccion === 'nueva') {
    pagina = <FormReceta key="nueva" onGuardar={datos.crear} />
  } else if (seccion === 'receta') {
    const receta = datos.recetas.find((r) => String(r.id) === id)
    if (!receta) pagina = <RecetaNoEncontrada cargando={datos.estado === 'cargando'} />
    else if (accion === 'editar')
      pagina = <FormReceta key={`editar-${id}`} receta={receta} onGuardar={(d) => datos.actualizar(receta.id, d)} />
    else pagina = <Receta key={id} receta={receta} onEliminar={datos.eliminar} />
  } else {
    pagina = <Inicio {...datos} />
  }

  return (
    <ToastProvider>
      <Cabecera mostrarNueva={seccion !== 'nueva' && accion !== 'editar'} />
      {pagina}
    </ToastProvider>
  )
}
