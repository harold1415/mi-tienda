import { supabase } from './supabase'

// Iniciar sesión
export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })
  return { data, error }
}

// Cerrar sesión
export async function signOut() {
  const { error } = await supabase.auth.signOut()
  return { error }
}

// Obtener usuario actual
export async function getUser() {
  const { data: { user } } = await supabase.auth.getUser()
  return user
}