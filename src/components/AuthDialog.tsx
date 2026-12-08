// src/components/AuthDialog.tsx
// Sania Beauty Studio — lia-learning-project
// Design copied from the "Sania Beauty Studio Preview" artifact
// (2026-12-08): "Welcome back" heading, Client/Admin role pills,
// pill Login / Create Account switcher, rounded inputs with a
// Show toggle inside the password field, and the "How the role
// works" box at the bottom. The admin wording is kept as-is,
// per cosmic's choice on 2026-12-07 ("keep it for now").
//
// Behaviour, matching what cosmic decided on 2026-12-07:
//  - One popup, Login / Create Account tabs, email + password.
//  - Create Account always creates a CLIENT. Nobody can sign up as admin.
//    Admin is set afterwards, by hand, in Supabase.
//  - The role comes from public.profiles after login; the popup never
//    decides it.
//  - Login errors are deliberately generic: "Invalid email or password".
//  - If Supabase email confirmation is ON, signup returns no session
//    and the user is told to check their email first.
//  - If Supabase is not configured yet (no anon key), the popup shows
//    a clear "not set up yet" message instead of crashing or failing
//    silently — the homepage still loads.
//  - "Forgot password?" is a note only for now: it shows a message
//    that password reset is coming soon. No reset flow is invented.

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
  const [validation, setValidation] = useState('')

  function switchMode(next: 'login' | 'signup') {
    setMode(next)
    setError('')
    setNotice('')
    setValidation('')
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setNotice('')
    setValidation('')

    if (!isSupabaseConfigured || !supabase) {
      setError(supabaseNotConfiguredMessage)
      return
    }

    if (mode === 'signup') {
      if (!fullName.trim()) return setValidation('Please enter your full name.')
      if (!email.trim() || !password) return setValidation('Please enter your email and password.')
      if (password !== confirmPassword)
        return setValidation('Passwords do not match.')
      if (password.length < 6)
        return setValidation('Password must be at least 6 characters.')
    } else {
      if (!email.trim() || !password)
        return setValidation('Please enter your email and password.')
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
        className="booking-dialog auth-dialog"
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

        <p className="auth-eyebrow"><span />Sania Beauty Studio<span /></p>
        <h2 id="auth-title" className="auth-title">
          {mode === 'login' ? <>Welcome <em>back</em></> : <>Create <em>account</em></>}
        </h2>
        <p className="auth-sub">
          One login for everyone — clients and admin use the same door.
        </p>

        <div className="auth-chips" aria-label="Who this login is for">
          <span className="auth-chip"><span aria-hidden="true">✦</span><strong>Client</strong> book &amp; view visits</span>
          <span className="auth-chip"><span aria-hidden="true">✦</span><strong>Admin</strong> manage the studio</span>
        </div>

        <div className="auth-tabs" role="tablist" aria-label="Login or create account">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={mode === 'login' ? 'is-active' : ''}
            onClick={() => switchMode('login')}
          >
            Login
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signup'}
            className={mode === 'signup' ? 'is-active' : ''}
            onClick={() => switchMode('signup')}
          >
            Create Account
          </button>
        </div>

        {!isSupabaseConfigured && (
          <p className="auth-notice" role="status">{supabaseNotConfiguredMessage}</p>
        )}

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {mode === 'signup' && (
            <label className="auth-field">
              <span>Full name</span>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                autoComplete="name"
                placeholder="Your full name"
              />
            </label>
          )}
          <label className="auth-field">
            <span>Email address</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              placeholder="you@example.com"
            />
          </label>
          <label className="auth-field">
            <span>Password</span>
            <span className="auth-password-wrap">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                placeholder="Your password"
              />
              <button
                className="auth-show-password"
                type="button"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </span>
          </label>
          {mode === 'signup' && (
            <label className="auth-field">
              <span>Confirm password</span>
              <span className="auth-password-wrap">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  placeholder="Repeat your password"
                />
                <button
                  className="auth-show-password"
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </span>
            </label>
          )}

          <div className="auth-password-row">
            <span className="auth-role-note">Your role comes from your account after you log in.</span>
            <button
              className="auth-forgot"
              type="button"
              onClick={() => setNotice('Password reset is coming soon — please contact the studio for now.')}
            >
              Forgot password?
            </button>
          </div>

          {validation && <p className="auth-message" role="alert">{validation}</p>}
          {error && <p className="auth-error" role="alert">{error}</p>}
          {notice && <p className="auth-notice" role="status">{notice}</p>}

          <button className="button button-dark auth-submit" type="submit" disabled={busy}>
            {busy
              ? 'Please wait…'
              : mode === 'login'
                ? 'LOGIN →'
                : 'CREATE ACCOUNT →'}
          </button>
        </form>

        {mode === 'login' ? (
          <p className="auth-switch">
            New to Sania?{' '}
            <button type="button" onClick={() => switchMode('signup')}>
              Create an account
            </button>
          </p>
        ) : (
          <p className="auth-switch">
            Already have an account?{' '}
            <button type="button" onClick={() => switchMode('login')}>
              Log in
            </button>
          </p>
        )}

        <aside className="auth-role-box">
          <span className="auth-role-icon" aria-hidden="true">✦</span>
          <div>
            <h3>How the role works</h3>
            <p>
              New accounts are created as <strong>Client</strong>. After a
              successful login, the database returns your role —{' '}
              <strong>Admin</strong> or <strong>Client</strong> — and you see
              the right screen. No separate admin login page is needed.
            </p>
          </div>
        </aside>
      </section>
    </div>
  )
}
