// src/lib/supabase.ts
// Sania Beauty Studio — lia-learning-project
// Project: sania-beauty-studio — https://nvzhgwvwxwlchhgkxnim.supabase.co
// Table already created 2026-12-07: public.profiles
//   (id uuid PK/FK to auth.users, email unique, full_name,
//    role 'admin'/'client' default 'client', created_at; RLS on;
//    handle_new_user() trigger auto-creates a profile on signup.)
//
// Setup: set these in Vercel > Environment Variables (and in a local
// .env.local, never committed):
//   VITE_SUPABASE_URL=https://nvzhgwvwxwlchhgkxnim.supabase.co
//   VITE_SUPABASE_ANON_KEY=<anon / publishable key — the ANON key only.
//     NEVER paste the service_role key into frontend code.>
//
// SAFETY NOTE (2026-12-08): this file deliberately does NOT throw at
// import time when the env vars are missing. The anon key has not been
// supplied yet and Vercel redeploys automatically, so a throw here
// would crash the whole homepage. Instead `supabase` is null until
// the vars are set: the homepage still loads, and the login popup
// shows a clear "not set up yet" message.

import { createClient } from '@supabase/supabase-js'
import type { Session, SupabaseClient, User } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const isSupabaseConfigured = Boolean(url && anonKey)

export const supabaseNotConfiguredMessage =
  'Login is not set up yet — add the Supabase anon key in Vercel Environment Variables.'

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url as string, anonKey as string)
  : null

export type Role = 'admin' | 'client'

export interface SignedInUser {
  id: string
  email: string
  fullName: string | null
  role: Role
}

/** Read the role from public.profiles — the database decides, never the browser. */
export async function fetchProfile(user: User): Promise<SignedInUser> {
  if (!supabase) throw new Error(supabaseNotConfiguredMessage)
  const { data, error } = await supabase
    .from('profiles')
    .select('full_name, role')
    .eq('id', user.id)
    .single()

  if (error || !data) {
    throw new Error('Could not load your profile. Please try logging in again.')
  }
  return {
    id: user.id,
    email: user.email ?? '',
    fullName: data.full_name as string | null,
    role: data.role as Role,
  }
}

/** Resolve a Supabase session to a signed-in user (or null when logged out). */
export async function userFromSession(
  session: Session | null,
): Promise<SignedInUser | null> {
  if (!session?.user || !supabase) return null
  return fetchProfile(session.user)
}

export async function signOut() {
  if (!supabase) return
  const { error } = await supabase.auth.signOut()
  if (error) throw new Error(error.message)
}
