import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Button, Input, toast } from '../components/ui'
import { Sun, Loader2 } from 'lucide-react'

export default function Signup() {
  const { signUp } = useAuth()
  const navigate = useNavigate()
  const [fullName, setFullName] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (password.length < 6) {
      toast('Password must be at least 6 characters', 'error')
      return
    }
    setLoading(true)
    const { error } = await signUp(email, password, fullName, username)
    setLoading(false)
    if (error) {
      toast(error, 'error')
    } else {
      toast('Account created. Please sign in.', 'success')
      navigate('/login')
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex' }}>
      <div className="brand-panel" style={{
        flex: 1, background: 'linear-gradient(135deg, var(--neutral-900), var(--primary-900))',
        display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '60px',
        position: 'relative', overflow: 'hidden',
      }}>
        <div style={{ position: 'absolute', top: -60, right: -60, width: 300, height: 300, borderRadius: '50%', background: 'rgba(59,130,246,0.15)' }} />
        <div style={{ position: 'relative', zIndex: 1, animation: 'slideUp 0.5s ease-out' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 40 }}>
            <div style={{
              width: 52, height: 52, borderRadius: 14,
              background: 'linear-gradient(135deg, var(--primary-500), var(--accent-500))',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Sun size={28} color="white" />
            </div>
            <div>
              <div style={{ fontSize: 22, fontWeight: 700, color: 'white' }}>Solar EPC</div>
              <div style={{ fontSize: 14, color: 'var(--neutral-400)' }}>BOQ Team Web</div>
            </div>
          </div>
          <h2 style={{ fontSize: 30, fontWeight: 700, color: 'white', lineHeight: 1.3, marginBottom: 16, maxWidth: 400 }}>
            Join your team's BOQ workspace.
          </h2>
          <p style={{ fontSize: 16, color: 'var(--neutral-300)', lineHeight: 1.6, maxWidth: 360 }}>
            Create an account to start collaborating on solar EPC projects.
          </p>
        </div>
      </div>

      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 40, background: 'var(--neutral-50)' }}>
        <div style={{ width: '100%', maxWidth: 380, animation: 'slideUp 0.4s ease-out' }}>
          <h1 style={{ fontSize: 26, fontWeight: 700, color: 'var(--neutral-900)', marginBottom: 6 }}>Create account</h1>
          <p style={{ fontSize: 14, color: 'var(--neutral-500)', marginBottom: 28 }}>
            New accounts start as regular team members.
          </p>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <Input label="Full Name" value={fullName} onChange={setFullName} placeholder="John Doe" required />
            <Input label="Username" value={username} onChange={setUsername} placeholder="johndoe" required />
            <Input label="Email" type="email" value={email} onChange={setEmail} placeholder="you@company.com" required />
            <Input label="Password" type="password" value={password} onChange={setPassword} placeholder="Min 6 characters" required />
            <Button type="submit" size="lg" disabled={loading}>
              {loading ? <Loader2 size={18} className="animate-spin" /> : 'Create account'}
            </Button>
          </form>
          <p style={{ marginTop: 24, fontSize: 14, color: 'var(--neutral-500)', textAlign: 'center' }}>
            Already have an account? <Link to="/login" style={{ color: 'var(--primary-600)', fontWeight: 600 }}>Sign in</Link>
          </p>
        </div>
      </div>

      <style>{`
        @media (max-width: 900px) {
          .brand-panel { display: none !important; }
        }
      `}</style>
    </div>
  )
}
