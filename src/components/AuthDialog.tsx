// src/components/AuthDialog.tsx
// Sania Beauty Studio — lia-learning-project
// Reuses the existing styles: .dialog-backdrop, .booking-dialog,
// .dialog-close, .dialog-flower, .eyebrow, .button, .button-dark.
// The small .auth-* classes live in src/App.css.
//
// Behaviour, matching what cosmic decided on 2026-12-07:
//  - One popup, Login / Create Account tabs, email + password.
//  - Create Account always creates a CLIENT. Nobody can sign up as admin.
//    Admin is set afterwards, by hand, in Supabase (see README in
//    workspace/sania-login).
//  - The role comes from public.profiles after login; the popup never
//    decides it, and the admin wording is kept as-is for now, per
//    cosmic's choice on 2026-12-07.
//  - Login errors are deliberately generic: "Invalid email or password".
//  - If Supabase email confirmation is ON, signup returns no session
//    and the user is told to check their email first.
//  - If Supabase is not configured yet (no anon key), the popup shows
//    a clear "not set up yet" message instead of crashing or failing
//    silently — the homepage still loads.

import { useState } from 'react'
import type { FormEvent } from 'react'
import { supabase, fetchProfile, isSupabaseConfigured, supabaseNotConfiguredMessage } from '../lib/supabase'
import type { SignedInUser } from '../lib/supabase'

interface AuthDialogProps {
  onClose: () => void
  onSignedIn: (user: SignedInUser) => void
}

export default function AuthDialog({ onClose, onSignedIn }: AuthDialogProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setNotice('')

    if (!isSupabaseConfigured || !supabase) {
      setError(supabaseNotConfiguredMessage)
      return
    }

    if (mode === 'signup') {
      if (!fullName.trim()) return setError('Please enter your full name.')
      if (password !== confirmPassword)
        return setError('Passwords do not match.')
      if (password.length < 6)
        return setError('Password must be at least 6 characters.')
    }

    setBusy(true)
    try {
      if (mode === 'signup') {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName.trim() } },
        })
        if (signUpError) throw new Error(signUpError.message)
        // With email confirmation ON, there is no session yet.
        if (!data.session) {
          setNotice(
            'Account created — please check your email to confirm it, then log in.',
          )
          setMode('login')
          return
        }
        if (!data.user) throw new Error('Could not create your account.')
        onSignedIn(await fetchProfile(data.user))
      } else {
        const { data, error: signInError } =
          await supabase.auth.signInWithPassword({ email, password })
        if (signInError) throw new Error('Invalid email or password.')
        if (!data.user) throw new Error('Invalid email or password.')
        onSignedIn(await fetchProfile(data.user))
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className="dialog-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        className="booking-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
      >
        <button
          className="dialog-close"
          type="button"
          aria-label="Close login"
          onClick={onClose}
        >
          ×
        </button>
        <span className="dialog-flower" aria-hidden="true">✳</span>
        <p className="eyebrow"><span /> Welcome back</p>
        <h2 id="auth-title">
          {mode === 'login' ? <>Log <em>in.</em></> : <>Create <em>account.</em></>}
        </h2>

        <div className="auth-tabs" role="tablist" aria-label="Login or create account">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={mode === 'login' ? 'is-active' : ''}
            onClick={() => { setMode('login'); setError(''); setNotice('') }}
          >
            Login
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signup'}
            className={mode === 'signup' ? 'is-active' : ''}
            onClick={() => { setMode('signup'); setError(''); setNotice('') }}
          >
            Create Account
          </button>
        </div>

        {!isSupabaseConfigured && (
          <p className="auth-notice" role="status">{supabaseNotConfiguredMessage}</p>
        )}

        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === 'signup' && (
            <label>
              Full name
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                autoComplete="name"
                required
              />
            </label>
          )}
          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </label>
          <label>
            Password
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
            />
          </label>
          {mode === 'signup' && (
            <label>
              Confirm password
              <input
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                required
              />
            </label>
          )}
          <button
            className="auth-show-password"
            type="button"
            onClick={() => setShowPassword(!showPassword)}
          >
            {showPassword ? 'Hide password' : 'Show password'}
          </button>

          {error && <p className="auth-error" role="alert">{error}</p>}
          {notice && <p className="auth-notice" role="status">{notice}</p>}

          <button className="button button-dark auth-submit" type="submit" disabled={busy}>
            {busy
              ? 'Please wait…'
              : mode === 'login'
                ? 'Log in'
                : 'Create account'}
          </button>
        </form>
      </section>
    </div>
  )
}
