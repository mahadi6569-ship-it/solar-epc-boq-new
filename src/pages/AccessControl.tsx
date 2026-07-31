import { useEffect, useState } from 'react'
import { supabase, type Profile, type Role } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { Card, Button, Input, Select, Badge, Spinner, EmptyState, Modal, toast, Avatar } from '../components/ui'
import { ShieldCheck, Plus, KeyRound, Trash2, UserCog } from 'lucide-react'

export default function AccessControl() {
  const { profile: currentUser, isSuperAdmin } = useAuth()
  const [users, setUsers] = useState<Profile[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddModal, setShowAddModal] = useState(false)
  const [showPasswordModal, setShowPasswordModal] = useState<Profile | null>(null)
  const [newUser, setNewUser] = useState({ email: '', password: '', full_name: '', username: '', role: 'user' as Role })
  const [newPassword, setNewPassword] = useState('')

  const load = async () => {
    setLoading(true)
    const { data } = await supabase.from('profiles').select('*').order('created_at', { ascending: true })
    setUsers((data as Profile[]) || [])
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const handleAddUser = async () => {
    if (!newUser.email || !newUser.password || !newUser.full_name || !newUser.username) {
      toast('All fields are required', 'error'); return
    }
    if (newUser.password.length < 6) { toast('Password must be at least 6 characters', 'error'); return }

    const { data: sessionData } = await supabase.auth.getSession()
    const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/user-management`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${sessionData.session?.access_token}`,
      },
      body: JSON.stringify(newUser),
    })
    const result = await response.json()
    if (!response.ok || result.error) { toast(result.error || 'Failed to create user', 'error'); return }

    toast('User created successfully')
    setShowAddModal(false)
    setNewUser({ email: '', password: '', full_name: '', username: '', role: 'user' })
    load()
  }

  const handleRoleChange = async (userId: string, role: Role) => {
    const { error } = await supabase.from('profiles').update({ role, updated_at: new Date().toISOString() }).eq('id', userId)
    if (error) { toast(error.message, 'error'); return }
    toast('Role updated')
    load()
  }

  const handleToggleActive = async (user: Profile) => {
    if (user.id === currentUser?.id) { toast('You cannot deactivate yourself', 'error'); return }
    const { error } = await supabase.from('profiles').update({ is_active: !user.is_active, updated_at: new Date().toISOString() }).eq('id', user.id)
    if (error) { toast(error.message, 'error'); return }
    toast(`User ${!user.is_active ? 'activated' : 'deactivated'}`)
    load()
  }

  const handleResetPassword = async () => {
    if (!showPasswordModal) return
    if (newPassword.length < 6) { toast('Password must be at least 6 characters', 'error'); return }
    const { data: sessionData } = await supabase.auth.getSession()
    const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/user-management/reset-password`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${sessionData.session?.access_token}`,
      },
      body: JSON.stringify({ user_id: showPasswordModal.id, new_password: newPassword }),
    })
    const result = await response.json()
    if (!response.ok || result.error) { toast(result.error || 'Failed to reset password', 'error'); return }
    toast('Password reset successfully')
    setShowPasswordModal(null)
    setNewPassword('')
  }

  const handleDeleteUser = async (user: Profile) => {
    if (user.id === currentUser?.id) { toast('You cannot delete yourself', 'error'); return }
    if (user.role === 'super_admin' && !isSuperAdmin) { toast('Only Super Admin can delete admins', 'error'); return }
    if (!confirm(`Delete user "${user.full_name}"? This cannot be undone.`)) return
    const { data: sessionData } = await supabase.auth.getSession()
    const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/user-management/${user.id}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${sessionData.session?.access_token}`,
      },
    })
    const result = await response.json()
    if (!response.ok || result.error) { toast(result.error || 'Failed to delete user', 'error'); return }
    toast('User deleted')
    load()
  }

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><Spinner size={32} /></div>

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, animation: 'fadeIn 0.3s ease-out' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 700, color: 'var(--neutral-900)' }}>Access Control</h2>
          <p style={{ fontSize: 14, color: 'var(--neutral-500)', marginTop: 4 }}>Manage team members, roles, and permissions. Admin & Super Admin only.</p>
        </div>
        <Button onClick={() => setShowAddModal(true)}><Plus size={16} /> Add Team Member</Button>
      </div>

      <Card style={{ padding: 20 }}>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 14px', borderRadius: 999, background: 'var(--error-50)', border: '1px solid var(--error-100)' }}>
            <ShieldCheck size={16} color="var(--error-600)" />
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--error-700)' }}>Super Admin: Full access</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 14px', borderRadius: 999, background: 'var(--primary-50)', border: '1px solid var(--primary-100)' }}>
            <UserCog size={16} color="var(--primary-600)" />
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--primary-700)' }}>Admin: Management access</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 14px', borderRadius: 999, background: 'var(--neutral-100)', border: '1px solid var(--neutral-200)' }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--neutral-600)' }}>User: Day-to-day operations</span>
          </div>
        </div>

        {users.length === 0 ? (
          <EmptyState icon={<ShieldCheck size={36} />} title="No team members yet" message="Add your first team member to get started." />
        ) : (
          <div style={{ overflow: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
              <thead>
                <tr style={{ background: 'var(--neutral-50)', borderBottom: '2px solid var(--neutral-200)' }}>
                  {['Member', 'Username', 'Role', 'Status', 'Actions'].map((h, i) => (
                    <th key={i} style={{ padding: '10px 14px', textAlign: 'left', fontWeight: 600, color: 'var(--neutral-700)', fontSize: 13 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id} style={{ borderBottom: '1px solid var(--neutral-200)' }} onMouseEnter={e => e.currentTarget.style.background = 'var(--neutral-50)'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                    <td style={{ padding: '10px 14px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <Avatar name={u.full_name} color={u.avatar_color} size={32} />
                        <span style={{ fontWeight: 500, color: 'var(--neutral-800)' }}>{u.full_name}</span>
                      </div>
                    </td>
                    <td style={{ padding: '10px 14px', color: 'var(--neutral-600)' }}>@{u.username}</td>
                    <td style={{ padding: '10px 14px' }}>
                      {u.role === 'super_admin' ? (
                        <Badge color="red">Super Admin</Badge>
                      ) : (
                        <Select
                          value={u.role}
                          onChange={v => handleRoleChange(u.id, v as Role)}
                          options={[
                            { value: 'user', label: 'User' },
                            { value: 'admin', label: 'Admin' },
                            ...(isSuperAdmin ? [{ value: 'super_admin', label: 'Super Admin' }] : []),
                          ]}
                        />
                      )}
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <Badge color={u.is_active ? 'green' : 'gray'}>{u.is_active ? 'Active' : 'Inactive'}</Badge>
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button onClick={() => setShowPasswordModal(u)} title="Reset Password" style={{ padding: 6, color: 'var(--neutral-400)' }}>
                          <KeyRound size={15} />
                        </button>
                        <button onClick={() => handleToggleActive(u)} title={u.is_active ? 'Deactivate' : 'Activate'} style={{ padding: 6, color: u.is_active ? 'var(--warning-500)' : 'var(--success-500)' }}>
                          {u.is_active ? '🚫' : '✓'}
                        </button>
                        {(isSuperAdmin || u.role !== 'super_admin') && u.id !== currentUser?.id && (
                          <button onClick={() => handleDeleteUser(u)} title="Delete" style={{ padding: 6, color: 'var(--error-400)' }}>
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal open={showAddModal} onClose={() => setShowAddModal(false)} title="Add Team Member" width={480}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Input label="Full Name" value={newUser.full_name} onChange={v => setNewUser({ ...newUser, full_name: v })} required />
          <Input label="Username" value={newUser.username} onChange={v => setNewUser({ ...newUser, username: v })} required />
          <Input label="Email" type="email" value={newUser.email} onChange={v => setNewUser({ ...newUser, email: v })} required />
          <Input label="Password" type="password" value={newUser.password} onChange={v => setNewUser({ ...newUser, password: v })} required />
          <Select label="Role" value={newUser.role} onChange={v => setNewUser({ ...newUser, role: v as Role })} options={[
            { value: 'user', label: 'User' },
            { value: 'admin', label: 'Admin' },
            ...(isSuperAdmin ? [{ value: 'super_admin', label: 'Super Admin' }] : []),
          ]} />
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
            <Button variant="secondary" onClick={() => setShowAddModal(false)}>Cancel</Button>
            <Button onClick={handleAddUser}>Create User</Button>
          </div>
        </div>
      </Modal>

      <Modal open={!!showPasswordModal} onClose={() => { setShowPasswordModal(null); setNewPassword('') }} title="Reset Password" width={420}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {showPasswordModal && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 12, borderRadius: 'var(--radius-sm)', background: 'var(--neutral-50)' }}>
              <Avatar name={showPasswordModal.full_name} color={showPasswordModal.avatar_color} size={32} />
              <div>
                <div style={{ fontSize: 14, fontWeight: 600 }}>{showPasswordModal.full_name}</div>
                <div style={{ fontSize: 12, color: 'var(--neutral-500)' }}>@{showPasswordModal.username}</div>
              </div>
            </div>
          )}
          <Input label="New Password" type="password" value={newPassword} onChange={setNewPassword} placeholder="Min 6 characters" required />
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
            <Button variant="secondary" onClick={() => { setShowPasswordModal(null); setNewPassword('') }}>Cancel</Button>
            <Button onClick={handleResetPassword}>Reset Password</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
