import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { Card, Badge, Spinner, EmptyState, Avatar } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { FolderKanban, Package, DollarSign, TrendingUp, CheckSquare, MessageSquareText } from 'lucide-react'

interface Stats {
  projectCount: number
  productCount: number
  totalValue: number
  pendingApprovals: number
  unreadMentions: number
  activeProjects: number
}

export default function Dashboard() {
  const { profile, isAdmin } = useAuth()
  const [stats, setStats] = useState<Stats | null>(null)
  const [recentProjects, setRecentProjects] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    (async () => {
      const [projects, products, boq, approvals, mentions] = await Promise.all([
        supabase.from('projects').select('*'),
        supabase.from('products').select('*', { count: 'exact', head: true }),
        supabase.from('boq_records').select('total_price'),
        isAdmin ? supabase.from('approval_requests').select('*', { count: 'exact', head: true }).eq('status', 'pending') : Promise.resolve({ count: 0 }),
        supabase.from('chat_notifications').select('*', { count: 'exact', head: true }).eq('recipient_id', profile?.id).eq('is_read', false),
      ])

      const projectData = projects.data || []
      setRecentProjects(projectData.slice(0, 5))
      const totalValue = (boq.data || []).reduce((sum, r) => sum + (r.total_price || 0), 0)
      setStats({
        projectCount: projectData.length,
        activeProjects: projectData.filter(p => p.status === 'active').length,
        productCount: products.count || 0,
        totalValue,
        pendingApprovals: approvals.count || 0,
        unreadMentions: mentions.count || 0,
      })
      setLoading(false)
    })()
  }, [profile?.id, isAdmin])

  if (loading) {
    return <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><Spinner size={32} /></div>
  }

  const statCards = [
    { label: 'Total Projects', value: stats?.projectCount || 0, sub: `${stats?.activeProjects || 0} active`, icon: <FolderKanban size={22} />, color: 'var(--primary-600)', bg: 'var(--primary-50)' },
    { label: 'Products', value: stats?.productCount || 0, sub: 'in catalog', icon: <Package size={22} />, color: 'var(--accent-600)', bg: 'var(--accent-50)' },
    { label: 'Total BOQ Value', value: `৳${(stats?.totalValue || 0).toLocaleString('en-BD', { maximumFractionDigits: 0 })}`, sub: 'all projects', icon: <DollarSign size={22} />, color: 'var(--success-600)', bg: 'var(--success-50)' },
    ...(isAdmin ? [{ label: 'Pending Approvals', value: stats?.pendingApprovals || 0, sub: 'awaiting review', icon: <CheckSquare size={22} />, color: 'var(--warning-600)', bg: 'var(--warning-50)' }] : []),
    { label: 'Unread Mentions', value: stats?.unreadMentions || 0, sub: 'in team chat', icon: <MessageSquareText size={22} />, color: 'var(--error-600)', bg: 'var(--error-50)' },
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, animation: 'fadeIn 0.3s ease-out' }}>
      <div>
        <h2 style={{ fontSize: 22, fontWeight: 700, color: 'var(--neutral-900)' }}>
          Welcome back, {profile?.full_name?.split(' ')[0]}!
        </h2>
        <p style={{ fontSize: 14, color: 'var(--neutral-500)', marginTop: 4 }}>
          Here's an overview of your solar EPC projects and team activity.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
        {statCards.map((s, i) => (
          <Card key={i} style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: 13, color: 'var(--neutral-500)', fontWeight: 500 }}>{s.label}</div>
                <div style={{ fontSize: 26, fontWeight: 700, color: 'var(--neutral-900)', marginTop: 6 }}>{s.value}</div>
                <div style={{ fontSize: 12, color: 'var(--neutral-400)', marginTop: 2 }}>{s.sub}</div>
              </div>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: s.bg, color: s.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {s.icon}
              </div>
            </div>
          </Card>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16 }} className="dashboard-grid">
        <Card style={{ padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--neutral-800)' }}>Recent Projects</h3>
            <Link to="/projects" style={{ fontSize: 13, color: 'var(--primary-600)', fontWeight: 600 }}>View all →</Link>
          </div>
          {recentProjects.length === 0 ? (
            <EmptyState icon={<FolderKanban size={32} />} title="No projects yet" message="Create your first solar EPC project to get started." action={<Link to="/projects" style={{ fontSize: 14, color: 'var(--primary-600)', fontWeight: 600 }}>Go to Projects →</Link>} />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {recentProjects.map(p => (
                <Link key={p.id} to={`/projects/${p.id}`} style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '12px 14px', borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--neutral-200)', transition: 'all 0.15s',
                }} onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--primary-300)'; e.currentTarget.style.background = 'var(--primary-50)' }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--neutral-200)'; e.currentTarget.style.background = 'transparent' }}>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--neutral-800)' }}>{p.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--neutral-500)' }}>{p.client_name || 'No client'} · {p.location || 'No location'}</div>
                  </div>
                  <Badge color={p.status === 'active' ? 'green' : p.status === 'completed' ? 'blue' : p.status === 'on_hold' ? 'amber' : 'red'}>
                    {p.status.replace('_', ' ')}
                  </Badge>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card style={{ padding: 20 }}>
          <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--neutral-800)', marginBottom: 16 }}>Quick Actions</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <Link to="/projects" style={quickActionStyle}>📁 New Project</Link>
            <Link to="/products" style={quickActionStyle}>📦 Add Product</Link>
            <Link to="/chat" style={quickActionStyle}>💬 Chat with Team</Link>
            <Link to="/ai" style={quickActionStyle}>🤖 Ask AI</Link>
            {isAdmin && <Link to="/approvals" style={quickActionStyle}>✅ Review Approvals</Link>}
          </div>
        </Card>
      </div>

      <style>{`
        @media (max-width: 900px) {
          .dashboard-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  )
}

const quickActionStyle: React.CSSProperties = {
  display: 'flex', alignItems: 'center', gap: 10,
  padding: '12px 14px', borderRadius: 'var(--radius-sm)',
  border: '1px solid var(--neutral-200)', fontSize: 14,
  color: 'var(--neutral-700)', fontWeight: 500, transition: 'all 0.15s',
}
