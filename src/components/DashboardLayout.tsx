import { NavLink, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Avatar } from './ui'
import { Outlet } from 'react-router-dom'
import {
  LayoutDashboard, FolderKanban, Package, Settings2, MessageSquareText,
  Bot, CheckSquare, ShieldCheck, Building2, DatabaseBackup, LogOut, Menu,
} from 'lucide-react'
import { useState } from 'react'

export default function DashboardLayout() {
  const { profile, signOut, isAdmin } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const handleSignOut = async () => {
    await signOut()
    navigate('/login')
  }

  const baseLinks = [
    { to: '/', icon: <LayoutDashboard size={18} />, label: 'Dashboard' },
    { to: '/projects', icon: <FolderKanban size={18} />, label: 'Projects' },
    { to: '/products', icon: <Package size={18} />, label: 'Products' },
    { to: '/rules', icon: <Settings2 size={18} />, label: 'System Rules' },
    { to: '/chat', icon: <MessageSquareText size={18} />, label: 'Chat with Team' },
    { to: '/ai', icon: <Bot size={18} />, label: 'AI with Me' },
  ]

  const adminLinks = [
    { to: '/approvals', icon: <CheckSquare size={18} />, label: 'Approvals' },
    { to: '/access-control', icon: <ShieldCheck size={18} />, label: 'Access Control' },
    { to: '/company-settings', icon: <Building2 size={18} />, label: 'Company & Currency' },
    { to: '/backup', icon: <DatabaseBackup size={18} />, label: 'Backup & Restore' },
  ]

  const allLinks = [...baseLinks, ...(isAdmin ? adminLinks : [])]
  const currentPage = allLinks.find(l => l.to === location.pathname)?.label
    || (location.pathname.includes('/projects/') ? 'Project Detail' : 'Solar EPC BOQ')

  const renderLink = (link: { to: string; icon: React.ReactNode; label: string }) => (
    <NavLink
      key={link.to}
      to={link.to}
      end={link.to === '/'}
      onClick={() => setSidebarOpen(false)}
      style={({ isActive }) => ({
        display: 'flex', alignItems: 'center', gap: 12,
        padding: '10px 14px', borderRadius: 'var(--radius-sm)',
        color: isActive ? 'var(--primary-300)' : 'var(--neutral-400)',
        background: isActive ? 'rgba(59,130,246,0.15)' : 'transparent',
        fontWeight: isActive ? 600 : 500, fontSize: 14,
        transition: 'all 0.15s', textDecoration: 'none',
      })}
    >
      <span style={{ display: 'flex', alignItems: 'center', width: 20 }}>{link.icon}</span>
      <span>{link.label}</span>
    </NavLink>
  )

  const sidebarContent = (
    <>
      <div style={{ padding: '20px 16px', display: 'flex', alignItems: 'center', gap: 10, borderBottom: '1px solid var(--neutral-800)' }}>
        <div style={{
          width: 38, height: 38, borderRadius: 10,
          background: 'linear-gradient(135deg, var(--primary-500), var(--accent-500))',
          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
        }}>
          <svg width="22" height="22" viewBox="0 0 64 64" fill="none">
            <path d="M32 14 L42 30 H34 V46 H30 V30 H22 Z" fill="white"/>
          </svg>
        </div>
        <div>
          <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--neutral-0)', lineHeight: 1.2 }}>Solar EPC</div>
          <div style={{ fontSize: 11, color: 'var(--neutral-400)' }}>BOQ Team Web</div>
        </div>
      </div>

      <nav style={{ flex: 1, overflowY: 'auto', padding: '12px 10px', display: 'flex', flexDirection: 'column', gap: 2 }}>
        {baseLinks.map(renderLink)}
        {isAdmin && (
          <>
            <div style={{ padding: '16px 14px 6px', fontSize: 11, fontWeight: 700, color: 'var(--neutral-500)', textTransform: 'uppercase', letterSpacing: 0.5 }}>
              Administration
            </div>
            {adminLinks.map(renderLink)}
          </>
        )}
      </nav>

      <div style={{ padding: 12, borderTop: '1px solid var(--neutral-800)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 8, borderRadius: 'var(--radius-sm)' }}>
          <Avatar name={profile?.full_name || 'User'} color={profile?.avatar_color} size={34} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--neutral-200)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {profile?.full_name}
            </div>
            <div style={{ fontSize: 11, color: 'var(--neutral-500)', textTransform: 'capitalize' }}>
              {profile?.role.replace('_', ' ')}
            </div>
          </div>
          <button onClick={handleSignOut} title="Sign out" style={{ color: 'var(--neutral-400)', padding: 6, borderRadius: 6, display: 'flex' }}>
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </>
  )

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      <aside className="desktop-sidebar" style={{
        width: 'var(--sidebar-w)', flexShrink: 0,
        background: 'var(--neutral-900)', display: 'flex', flexDirection: 'column',
        borderRight: '1px solid var(--neutral-800)',
      }}>
        {sidebarContent}
      </aside>

      {sidebarOpen && (
        <div onClick={() => setSidebarOpen(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 40 }}>
          <aside
            onClick={e => e.stopPropagation()}
            className="mobile-sidebar"
            style={{ width: 'var(--sidebar-w)', height: '100%', background: 'var(--neutral-900)', display: 'flex', flexDirection: 'column' }}
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>
        <header style={{
          height: 56, padding: '0 24px', display: 'flex', alignItems: 'center', gap: 12,
          background: 'var(--neutral-0)', borderBottom: '1px solid var(--neutral-200)', flexShrink: 0,
        }}>
          <button onClick={() => setSidebarOpen(true)} className="mobile-menu-btn" style={{ display: 'none', color: 'var(--neutral-600)' }}>
            <Menu size={22} />
          </button>
          <h1 style={{ fontSize: 16, fontWeight: 600, color: 'var(--neutral-800)' }}>{currentPage}</h1>
        </header>
        <main style={{ flex: 1, overflow: 'auto', padding: '24px' }} className="page-content">
          <Outlet />
        </main>
      </div>

      <style>{`
        @media (max-width: 768px) {
          .desktop-sidebar { display: none !important; }
          .mobile-menu-btn { display: flex !important; }
          .page-content { padding: 16px !important; }
        }
      `}</style>
    </div>
  )
}
