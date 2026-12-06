import { createClient } from '@supabase/supabase-js'

// La clave "anon" es pública por diseño: la seguridad la ponen las reglas (RLS) de Supabase.
const supabaseUrl = "https://srpzqbdctswcosoufqvj.supabase.co"
const supabaseKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNycHpxYmRjdHN3Y29zb3VmcXZqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMwODQ4NTMsImV4cCI6MjA4ODY2MDg1M30.6mQZXzhm7fK9qa1XPfrGJWt8rPkGu306sMmVKPjhj78"

export const supabase = createClient(supabaseUrl, supabaseKey, {
  // PKCE: los enlaces de los correos llegan como ?code=… y no chocan con las rutas #/…
  auth: { flowType: 'pkce' },
})
