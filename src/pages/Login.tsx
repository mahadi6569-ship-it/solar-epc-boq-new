import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { toast } from '../components/ui'
import { supabase } from '../lib/supabase'
import {
  Sun, Loader2, Eye, EyeOff, ArrowLeft, Mail, CheckCircle2,
  ShieldAlert, KeyRound, RefreshCw,
} from 'lucide-react'

type View = 'login' | 'forgot-confirm' | 'forgot-email' | 'forgot-sent' | 'reset-password'

export default function Login() {
  const { signIn } = useAuth()
  const navigate = useNavigate()

  // Login form
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [loginLoading, setLoginLoading] = useState(false)
  const [loginError, setLoginError] = useState('')

  // Forgot password flow
  const [view, setView] = useState<View>('login')
  const [recoveryEmail, setRecoveryEmail] = useState('')
  const [recoveryLoading, setRecoveryLoading] = useState(false)
  const [recoveryError, setRecoveryError] = useState('')

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoginLoading(true)
    setLoginError('')
    const { error } = await signIn(email, password)
    setLoginLoading(false)
    if (error) {
      setLoginError('Invalid email or password. Please try again.')
    } else {
      toast('Welcome back!', 'success')
      navigate('/')
    }
  }

  const handleSendRecovery = async () => {
    if (!recoveryEmail.trim()) {
      setRecoveryError('Please enter your email address.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recoveryEmail)) {
      setRecoveryError('Please enter a valid email address.')
      return
    }
    setRecoveryLoading(true)
    setRecoveryError('')
    const { error } = await supabase.auth.resetPasswordForEmail(recoveryEmail, {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    setRecoveryLoading(false)
    if (error) {
      setRecoveryError(error.message)
    } else {
      setView('forgot-sent')
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', background: 'var(--neutral-50)' }}>
      {/* Left brand panel */}
      <div
        className="brand-panel"
        style={{
          flex: 1,
          background: 'linear-gradient(145deg, #0f172a 0%, #1e3a8a 60%, #0c4a6e 100%)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '64px',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Decorative circles */}
        <div style={{ position: 'absolute', top: -80, right: -80, width: 340, height: 340, borderRadius: '50%', background: 'rgba(59,130,246,0.12)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', bottom: -100, left: -60, width: 280, height: 280, borderRadius: '50%', background: 'rgba(6,182,212,0.1)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', top: '45%', right: '15%', width: 120, height: 120, borderRadius: '50%', background: 'rgba(250,204,21,0.06)', pointerEvents: 'none' }} />

        <div style={{ position: 'relative', zIndex: 1, animation: 'slideUp 0.5s ease-out' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 44 }}>
            <div style={{
              width: 54, height: 54, borderRadius: 16,
              background: 'linear-gradient(135deg, #3b82f6, #06b6d4)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 8px 24px rgba(59,130,246,0.4)',
            }}>
              <Sun size={28} color="white" />
            </div>
            <div>
              <div style={{ fontSize: 22, fontWeight: 800, color: 'white', letterSpacing: -0.5 }}>Solar EPC</div>
              <div style={{ fontSize: 13, color: '#94a3b8' }}>BOQ Team Platform</div>
            </div>
          </div>

          <h2 style={{ fontSize: 34, fontWeight: 800, color: 'white', lineHeight: 1.2, marginBottom: 18, maxWidth: 400, letterSpacing: -0.5 }}>
            Manage your solar<br />projects, together.
          </h2>
          <p style={{ fontSize: 16, color: '#94a3b8', lineHeight: 1.7, maxWidth: 380 }}>
            Bill of Quantities, product catalog, team communication, and automated backups — all in one place for your solar EPC team.
          </p>

          <div style={{ display: 'flex', gap: 28, marginTop: 48 }}>
            {[
              { value: '7-day', label: 'Team chat history' },
              { value: '2-day', label: 'AI chat history' },
              { value: 'Auto', label: 'Daily Drive backup' },
            ].map(s => (
              <div key={s.value}>
                <div style={{ fontSize: 26, fontWeight: 800, color: '#22d3ee' }}>{s.value}</div>
                <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right panel */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 32px' }}>
        <div style={{ width: '100%', maxWidth: 400 }}>

          {/* ───── LOGIN VIEW ───── */}
          {view === 'login' && (
            <div style={{ animation: 'slideUp 0.35s ease-out' }}>
              <h1 style={{ fontSize: 28, fontWeight: 800, color: 'var(--neutral-900)', marginBottom: 6, letterSpacing: -0.5 }}>Sign in</h1>
              <p style={{ fontSize: 14, color: 'var(--neutral-500)', marginBottom: 32 }}>
                Enter your credentials to access your workspace.
              </p>

              <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <label style={labelStyle}>Email address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    required
                    autoComplete="email"
                    style={inputStyle}
                    onFocus={e => focusInput(e.currentTarget)}
                    onBlur={e => blurInput(e.currentTarget)}
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <label style={labelStyle}>Password</label>
                    <button
                      type="button"
                      onClick={() => setView('forgot-confirm')}
                      style={{ fontSize: 13, color: 'var(--primary-600)', fontWeight: 600, background: 'none', padding: 0, cursor: 'pointer', border: 'none' }}
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showPw ? 'text' : 'password'}
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      placeholder="••••••••"
                      required
                      autoComplete="current-password"
                      style={{ ...inputStyle, paddingRight: 44 }}
                      onFocus={e => focusInput(e.currentTarget)}
                      onBlur={e => blurInput(e.currentTarget)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw(p => !p)}
                      style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--neutral-400)', background: 'none', border: 'none', cursor: 'pointer', display: 'flex' }}
                    >
                      {showPw ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </div>

                {loginError && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', borderRadius: 'var(--radius-sm)', background: 'var(--error-50)', border: '1px solid var(--error-100)' }}>
                    <ShieldAlert size={16} color="var(--error-500)" />
                    <span style={{ fontSize: 13, color: 'var(--error-600)' }}>{loginError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loginLoading}
                  style={{
                    padding: '13px', borderRadius: 'var(--radius-sm)', fontSize: 15, fontWeight: 700,
                    background: loginLoading ? 'var(--primary-400)' : 'var(--primary-600)',
                    color: 'white', cursor: loginLoading ? 'not-allowed' : 'pointer',
                    transition: 'background 0.15s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                    border: 'none', marginTop: 4,
                  }}
                >
                  {loginLoading ? <><Loader2 size={18} className="animate-spin" /> Signing in...</> : 'Sign in'}
                </button>
              </form>

              <p style={{ marginTop: 28, fontSize: 14, color: 'var(--neutral-500)', textAlign: 'center' }}>
                No account?{' '}
                <Link to="/signup" style={{ color: 'var(--primary-600)', fontWeight: 700 }}>Create one</Link>
              </p>
            </div>
          )}

          {/* ───── FORGOT: CONFIRMATION DIALOG ───── */}
          {view === 'forgot-confirm' && (
            <div style={{ animation: 'scaleIn 0.25s ease-out' }}>
              <div style={{
                background: 'var(--neutral-0)', borderRadius: 'var(--radius-lg)',
                border: '1px solid var(--neutral-200)', padding: 32,
                boxShadow: 'var(--shadow-lg)',
              }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', marginBottom: 28 }}>
                  <div style={{
                    width: 68, height: 68, borderRadius: '50%',
                    background: 'var(--warning-50)', border: '2px solid var(--warning-100)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16,
                  }}>
                    <KeyRound size={30} color="var(--warning-600)" />
                  </div>
                  <h2 style={{ fontSize: 22, fontWeight: 800, color: 'var(--neutral-900)', marginBottom: 8, letterSpacing: -0.3 }}>
                    Forgot your password?
                  </h2>
                  <p style={{ fontSize: 14, color: 'var(--neutral-500)', lineHeight: 1.6, maxWidth: 300 }}>
                    We'll send a secure password reset link to your registered email address.
                  </p>
                </div>

                <div style={{ display: 'flex', gap: 12 }}>
                  <button
                    onClick={() => setView('login')}
                    style={{
                      flex: 1, padding: '12px', borderRadius: 'var(--radius-sm)', fontSize: 14, fontWeight: 600,
                      background: 'var(--neutral-100)', color: 'var(--neutral-700)',
                      border: '1px solid var(--neutral-200)', cursor: 'pointer', transition: 'all 0.15s',
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--neutral-200)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'var(--neutral-100)'}
                  >
                    No, go back
                  </button>
                  <button
                    onClick={() => setView('forgot-email')}
                    style={{
                      flex: 1, padding: '12px', borderRadius: 'var(--radius-sm)', fontSize: 14, fontWeight: 600,
                      background: 'var(--primary-600)', color: 'white',
                      border: 'none', cursor: 'pointer', transition: 'all 0.15s',
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--primary-700)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'var(--primary-600)'}
                  >
                    Yes, reset it
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ───── FORGOT: ENTER EMAIL ───── */}
          {view === 'forgot-email' && (
            <div style={{ animation: 'slideUp 0.3s ease-out' }}>
              <button onClick={() => setView('login')} style={{
                display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13,
                color: 'var(--neutral-500)', marginBottom: 24, cursor: 'pointer', background: 'none', border: 'none',
              }}>
                <ArrowLeft size={15} /> Back to sign in
              </button>

              <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 24 }}>
                <div style={{
                  width: 48, height: 48, borderRadius: 14, background: 'var(--primary-50)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                }}>
                  <Mail size={24} color="var(--primary-600)" />
                </div>
                <div>
                  <h2 style={{ fontSize: 22, fontWeight: 800, color: 'var(--neutral-900)', letterSpacing: -0.3 }}>Reset your password</h2>
                  <p style={{ fontSize: 13, color: 'var(--neutral-500)', marginTop: 2 }}>Step 1 of 2: Enter your email</p>
                </div>
              </div>

              {/* Step indicators */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 28 }}>
                <StepDot active filled label="1" />
                <div style={{ flex: 1, height: 2, background: 'var(--neutral-200)', borderRadius: 2 }} />
                <StepDot active={false} filled={false} label="2" />
              </div>

              <p style={{ fontSize: 14, color: 'var(--neutral-600)', lineHeight: 1.6, marginBottom: 24 }}>
                Enter the email address linked to your account. We'll send a secure password reset link.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 20 }}>
                <label style={labelStyle}>Email address</label>
                <div style={{ position: 'relative' }}>
                  <Mail size={16} style={{ position: 'absolute', left: 13, top: 12, color: 'var(--neutral-400)' }} />
                  <input
                    type="email"
                    value={recoveryEmail}
                    onChange={e => { setRecoveryEmail(e.target.value); setRecoveryError('') }}
                    placeholder="you@company.com"
                    autoFocus
                    style={{ ...inputStyle, paddingLeft: 38 }}
                    onFocus={e => focusInput(e.currentTarget)}
                    onBlur={e => blurInput(e.currentTarget)}
                    onKeyDown={e => e.key === 'Enter' && handleSendRecovery()}
                  />
                </div>
                {recoveryError && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--error-600)', marginTop: 4 }}>
                    <ShieldAlert size={14} /> {recoveryError}
                  </div>
                )}
              </div>

              <button
                onClick={handleSendRecovery}
                disabled={recoveryLoading}
                style={{
                  width: '100%', padding: '13px', borderRadius: 'var(--radius-sm)', fontSize: 15, fontWeight: 700,
                  background: recoveryLoading ? 'var(--primary-400)' : 'var(--primary-600)',
                  color: 'white', cursor: recoveryLoading ? 'not-allowed' : 'pointer',
                  border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                }}
              >
                {recoveryLoading ? <><Loader2 size={18} className="animate-spin" /> Sending...</> : 'Send reset link'}
              </button>

              <div style={{ marginTop: 20, padding: '14px 16px', background: 'var(--neutral-50)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--neutral-200)' }}>
                <p style={{ fontSize: 13, color: 'var(--neutral-500)', lineHeight: 1.6 }}>
                  Can't access your email? Contact your <strong style={{ color: 'var(--neutral-700)' }}>Super Admin</strong> or <strong style={{ color: 'var(--neutral-700)' }}>Admin</strong> to reset your password from the Access Control panel.
                </p>
              </div>
            </div>
          )}

          {/* ───── FORGOT: EMAIL SENT ───── */}
          {view === 'forgot-sent' && (
            <div style={{ animation: 'slideUp 0.3s ease-out' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 24 }}>
                <div style={{
                  width: 48, height: 48, borderRadius: 14, background: 'var(--success-50)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                }}>
                  <Mail size={24} color="var(--success-600)" />
                </div>
                <div>
                  <h2 style={{ fontSize: 22, fontWeight: 800, color: 'var(--neutral-900)', letterSpacing: -0.3 }}>Check your inbox</h2>
                  <p style={{ fontSize: 13, color: 'var(--neutral-500)', marginTop: 2 }}>Step 2 of 2: Open the email</p>
                </div>
              </div>

              {/* Step indicators */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 28 }}>
                <StepDot active filled label="1" />
                <div style={{ flex: 1, height: 2, background: 'var(--primary-300)', borderRadius: 2 }} />
                <StepDot active filled label="2" />
              </div>

              <div style={{ textAlign: 'center', padding: '32px 24px' }}>
                <div style={{
                  width: 80, height: 80, borderRadius: '50%', background: 'var(--success-50)',
                  border: '3px solid var(--success-100)', display: 'flex', alignItems: 'center',
                  justifyContent: 'center', margin: '0 auto 20px',
                }}>
                  <CheckCircle2 size={40} color="var(--success-600)" />
                </div>
                <h3 style={{ fontSize: 20, fontWeight: 700, color: 'var(--neutral-800)', marginBottom: 10 }}>Reset link sent!</h3>
                <p style={{ fontSize: 14, color: 'var(--neutral-500)', lineHeight: 1.7, marginBottom: 8 }}>
                  A password reset link was sent to:
                </p>
                <p style={{ fontSize: 15, fontWeight: 700, color: 'var(--primary-600)', marginBottom: 24, wordBreak: 'break-word' }}>
                  {recoveryEmail}
                </p>
                <p style={{ fontSize: 13, color: 'var(--neutral-400)', lineHeight: 1.6 }}>
                  Click the link in the email to create a new password. The link expires in 1 hour. Check your spam folder if you don't see it.
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <button
                  onClick={() => { setView('login'); setRecoveryEmail('') }}
                  style={{
                    width: '100%', padding: '13px', borderRadius: 'var(--radius-sm)', fontSize: 15, fontWeight: 700,
                    background: 'var(--primary-600)', color: 'white', border: 'none', cursor: 'pointer',
                    transition: 'background 0.15s',
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--primary-700)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'var(--primary-600)'}
                >
                  Back to sign in
                </button>
                <button
                  onClick={handleSendRecovery}
                  style={{
                    width: '100%', padding: '11px', borderRadius: 'var(--radius-sm)', fontSize: 14, fontWeight: 600,
                    background: 'transparent', color: 'var(--neutral-500)', border: '1px solid var(--neutral-200)',
                    cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                  }}
                >
                  <RefreshCw size={14} /> Resend email
                </button>
              </div>
            </div>
          )}

        </div>
      </div>

      <style>{`
        @media (max-width: 900px) { .brand-panel { display: none !important; } }
      `}</style>
    </div>
  )
}

function StepDot({ active, filled, label }: { active: boolean; filled: boolean; label: string }) {
  return (
    <div style={{
      width: 32, height: 32, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: filled ? 'var(--primary-600)' : active ? 'var(--primary-50)' : 'var(--neutral-100)',
      border: `2px solid ${filled ? 'var(--primary-600)' : active ? 'var(--primary-400)' : 'var(--neutral-200)'}`,
      fontSize: 13, fontWeight: 700,
      color: filled ? 'white' : active ? 'var(--primary-600)' : 'var(--neutral-400)',
      flexShrink: 0, transition: 'all 0.2s',
    }}>
      {filled ? <CheckCircle2 size={16} /> : label}
    </div>
  )
}

const labelStyle: React.CSSProperties = {
  fontSize: 13, fontWeight: 600, color: 'var(--neutral-700)',
}

const inputStyle: React.CSSProperties = {
  width: '100%', padding: '11px 14px',
  border: '1px solid var(--neutral-300)',
  borderRadius: 'var(--radius-sm)', background: 'var(--neutral-0)',
  color: 'var(--neutral-800)', fontSize: 14, outline: 'none', transition: 'border 0.15s, box-shadow 0.15s',
}

function focusInput(el: HTMLInputElement) {
  el.style.borderColor = 'var(--primary-400)'
  el.style.boxShadow = '0 0 0 3px var(--primary-100)'
}

function blurInput(el: HTMLInputElement) {
  el.style.borderColor = 'var(--neutral-300)'
  el.style.boxShadow = 'none'
}
