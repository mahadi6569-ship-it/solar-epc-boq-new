import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase, type Project } from '../lib/supabase'
import { Card, Button, Input, Select, Badge, Spinner, EmptyState, Modal, toast } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { FolderKanban, Plus, Search } from 'lucide-react'

export default function Projects() {
  const { profile } = useAuth()
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ name: '', client_name: '', location: '', capacity_kwp: '', status: 'active' })

  const load = async () => {
    setLoading(true)
    const { data } = await supabase.from('projects').select('*').order('created_at', { ascending: false })
    setProjects((data as Project[]) || [])
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const filtered = projects.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    (p.client_name || '').toLowerCase().includes(search.toLowerCase())
  )

  const handleCreate = async () => {
    if (!form.name.trim()) { toast('Project name is required', 'error'); return }
    const { error } = await supabase.from('projects').insert({
      name: form.name,
      client_name: form.client_name || null,
      location: form.location || null,
      capacity_kwp: form.capacity_kwp ? parseFloat(form.capacity_kwp) : null,
      status: form.status,
      created_by: profile?.id,
    })
    if (error) { toast(error.message, 'error'); return }
    toast('Project created')
    setShowModal(false)
    setForm({ name: '', client_name: '', location: '', capacity_kwp: '', status: 'active' })
    load()
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, animation: 'fadeIn 0.3s ease-out' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 700, color: 'var(--neutral-900)' }}>Projects</h2>
          <p style={{ fontSize: 14, color: 'var(--neutral-500)', marginTop: 4 }}>Manage your solar EPC projects and their BOQ.</p>
        </div>
        <Button onClick={() => setShowModal(true)}><Plus size={16} /> New Project</Button>
      </div>

      <div style={{ position: 'relative', maxWidth: 400 }}>
        <Search size={16} style={{ position: 'absolute', left: 12, top: 11, color: 'var(--neutral-400)' }} />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search projects..."
          style={{ width: '100%', padding: '10px 12px 10px 36px', border: '1px solid var(--neutral-300)', borderRadius: 'var(--radius-sm)', fontSize: 14, outline: 'none' }}
        />
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><Spinner size={32} /></div>
      ) : filtered.length === 0 ? (
        <Card><EmptyState icon={<FolderKanban size={36} />} title="No projects found" message={search ? 'Try a different search term.' : 'Create your first project to get started.'} action={!search && <Button onClick={() => setShowModal(true)}><Plus size={16} /> New Project</Button>} /></Card>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
          {filtered.map(p => (
            <Link key={p.id} to={`/projects/${p.id}`}>
              <Card style={{ padding: 20, transition: 'all 0.15s', height: '100%' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
                  <div style={{ width: 40, height: 40, borderRadius: 10, background: 'var(--primary-50)', color: 'var(--primary-600)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <FolderKanban size={20} />
                  </div>
                  <Badge color={p.status === 'active' ? 'green' : p.status === 'completed' ? 'blue' : p.status === 'on_hold' ? 'amber' : 'red'}>
                    {p.status.replace('_', ' ')}
                  </Badge>
                </div>
                <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--neutral-800)', marginBottom: 4 }}>{p.name}</h3>
                <div style={{ fontSize: 13, color: 'var(--neutral-500)', display: 'flex', flexDirection: 'column', gap: 2 }}>
                  {p.client_name && <span>Client: {p.client_name}</span>}
                  {p.location && <span>Location: {p.location}</span>}
                  {p.capacity_kwp && <span>Capacity: {p.capacity_kwp} kWp</span>}
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}

      <Modal open={showModal} onClose={() => setShowModal(false)} title="New Project" width={480}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Input label="Project Name" value={form.name} onChange={v => setForm({ ...form, name: v })} placeholder="e.g. 500kWp Rooftop Solar" required />
          <Input label="Client Name" value={form.client_name} onChange={v => setForm({ ...form, client_name: v })} placeholder="e.g. ABC Industries Ltd." />
          <Input label="Location" value={form.location} onChange={v => setForm({ ...form, location: v })} placeholder="e.g. Dhaka, Bangladesh" />
          <Input label="Capacity (kWp)" type="number" value={form.capacity_kwp} onChange={v => setForm({ ...form, capacity_kwp: v })} placeholder="e.g. 500" />
          <Select label="Status" value={form.status} onChange={v => setForm({ ...form, status: v })} options={[
            { value: 'active', label: 'Active' },
            { value: 'on_hold', label: 'On Hold' },
            { value: 'completed', label: 'Completed' },
            { value: 'cancelled', label: 'Cancelled' },
          ]} />
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
            <Button variant="secondary" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button onClick={handleCreate}>Create Project</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
