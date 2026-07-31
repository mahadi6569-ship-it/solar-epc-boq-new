import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase, type BoqRecord, type Project } from '../lib/supabase'
import { Card, Button, Input, Textarea, Select, Badge, Spinner, EmptyState, Modal, toast } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { ArrowLeft, Plus, Pencil, Trash2, Download } from 'lucide-react'

interface BoqForm {
  sl_no: string; category: string; description: string; unit: string;
  quantity: string; unit_price: string; brand: string; origin: string; remarks: string;
}

const emptyForm: BoqForm = { sl_no: '', category: '', description: '', unit: '', quantity: '', unit_price: '', brand: '', origin: '', remarks: '' }

export default function ProjectDetail() {
  const { id } = useParams()
  const { profile } = useAuth()
  const [project, setProject] = useState<Project | null>(null)
  const [records, setRecords] = useState<BoqRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<BoqForm>(emptyForm)

  const load = async () => {
    if (!id) return
    setLoading(true)
    const [{ data: proj }, { data: recs }] = await Promise.all([
      supabase.from('projects').select('*').eq('id', id).maybeSingle(),
      supabase.from('boq_records').select('*').eq('project_id', id).order('sl_no', { ascending: true, nullsFirst: false }),
    ])
    setProject(proj as Project | null)
    setRecords((recs as BoqRecord[]) || [])
    setLoading(false)
  }

  useEffect(() => { load() }, [id])

  const totalValue = records.reduce((sum, r) => sum + (r.total_price || 0), 0)

  const handleSave = async () => {
    if (!form.description.trim()) { toast('Description is required', 'error'); return }
    const payload = {
      project_id: id,
      sl_no: form.sl_no ? parseInt(form.sl_no) : null,
      category: form.category || null,
      description: form.description,
      unit: form.unit || null,
      quantity: parseFloat(form.quantity) || 0,
      unit_price: parseFloat(form.unit_price) || 0,
      brand: form.brand || null,
      origin: form.origin || null,
      remarks: form.remarks || null,
      created_by: profile?.id,
    }
    if (editingId) {
      const { error } = await supabase.from('boq_records').update(payload).eq('id', editingId)
      if (error) { toast(error.message, 'error'); return }
      toast('Record updated')
    } else {
      const { error } = await supabase.from('boq_records').insert(payload)
      if (error) { toast(error.message, 'error'); return }
      toast('Record added')
    }
    setShowModal(false)
    setEditingId(null)
    setForm(emptyForm)
    load()
  }

  const handleEdit = (r: BoqRecord) => {
    setEditingId(r.id)
    setForm({
      sl_no: r.sl_no?.toString() || '', category: r.category || '', description: r.description,
      unit: r.unit || '', quantity: r.quantity?.toString() || '', unit_price: r.unit_price?.toString() || '',
      brand: r.brand || '', origin: r.origin || '', remarks: r.remarks || '',
    })
    setShowModal(true)
  }

  const handleDelete = async (recordId: string) => {
    if (!confirm('Delete this BOQ line item?')) return
    const { error } = await supabase.from('boq_records').delete().eq('id', recordId)
    if (error) { toast(error.message, 'error'); return }
    toast('Record deleted')
    load()
  }

  const exportCsv = () => {
    const headers = ['SL', 'Category', 'Description', 'Unit', 'Qty', 'Unit Price', 'Total', 'Brand', 'Origin', 'Remarks']
    const rows = records.map(r => [r.sl_no, r.category, r.description, r.unit, r.quantity, r.unit_price, r.total_price, r.brand, r.origin, r.remarks])
    const csv = [headers, ...rows].map(r => r.map(c => `"${(c ?? '').toString().replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = `${project?.name || 'boq'}_export.csv`; a.click()
    URL.revokeObjectURL(url)
  }

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><Spinner size={32} /></div>
  if (!project) return <EmptyState title="Project not found" message="This project may have been deleted." action={<Link to="/projects"><Button variant="outline">Back to Projects</Button></Link>} />

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, animation: 'fadeIn 0.3s ease-out' }}>
      <Link to="/projects" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 14, color: 'var(--primary-600)', fontWeight: 600, width: 'fit-content' }}>
        <ArrowLeft size={16} /> Back to Projects
      </Link>

      <Card style={{ padding: 24 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h2 style={{ fontSize: 22, fontWeight: 700, color: 'var(--neutral-900)' }}>{project.name}</h2>
            <div style={{ display: 'flex', gap: 16, marginTop: 8, fontSize: 14, color: 'var(--neutral-500)', flexWrap: 'wrap' }}>
              {project.client_name && <span>Client: <strong style={{ color: 'var(--neutral-700)' }}>{project.client_name}</strong></span>}
              {project.location && <span>Location: <strong style={{ color: 'var(--neutral-700)' }}>{project.location}</strong></span>}
              {project.capacity_kwp && <span>Capacity: <strong style={{ color: 'var(--neutral-700)' }}>{project.capacity_kwp} kWp</strong></span>}
            </div>
          </div>
          <Badge color={project.status === 'active' ? 'green' : project.status === 'completed' ? 'blue' : project.status === 'on_hold' ? 'amber' : 'red'}>
            {project.status.replace('_', ' ')}
          </Badge>
        </div>
      </Card>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h3 style={{ fontSize: 17, fontWeight: 600, color: 'var(--neutral-800)' }}>Bill of Quantities</h3>
          <p style={{ fontSize: 13, color: 'var(--neutral-500)', marginTop: 2 }}>
            {records.length} items · Total: <strong style={{ color: 'var(--success-600)' }}>৳{totalValue.toLocaleString('en-BD', { maximumFractionDigits: 2 })}</strong>
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Button variant="outline" onClick={exportCsv} disabled={records.length === 0}><Download size={16} /> Export CSV</Button>
          <Button onClick={() => { setEditingId(null); setForm(emptyForm); setShowModal(true) }}><Plus size={16} /> Add Item</Button>
        </div>
      </div>

      {records.length === 0 ? (
        <Card><EmptyState icon={<Plus size={32} />} title="No BOQ items yet" message="Add line items for this project's bill of quantities." action={<Button onClick={() => setShowModal(true)}><Plus size={16} /> Add Item</Button>} /></Card>
      ) : (
        <Card style={{ overflow: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead>
              <tr style={{ background: 'var(--neutral-50)', borderBottom: '2px solid var(--neutral-200)' }}>
                {['SL', 'Category', 'Description', 'Unit', 'Qty', 'Unit Price', 'Total', 'Brand', 'Origin', ''].map((h, i) => (
                  <th key={i} style={{ padding: '10px 14px', textAlign: i >= 4 && i <= 6 ? 'right' : 'left', fontWeight: 600, color: 'var(--neutral-700)', fontSize: 13, whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {records.map((r, i) => (
                <tr key={r.id} style={{ borderBottom: '1px solid var(--neutral-200)', transition: 'background 0.1s' }} onMouseEnter={e => e.currentTarget.style.background = 'var(--neutral-50)'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                  <td style={{ padding: '10px 14px', color: 'var(--neutral-500)' }}>{r.sl_no || i + 1}</td>
                  <td style={{ padding: '10px 14px', color: 'var(--neutral-600)' }}>{r.category || '—'}</td>
                  <td style={{ padding: '10px 14px', color: 'var(--neutral-800)', fontWeight: 500 }}>{r.description}</td>
                  <td style={{ padding: '10px 14px', color: 'var(--neutral-600)' }}>{r.unit || '—'}</td>
                  <td style={{ padding: '10px 14px', textAlign: 'right', color: 'var(--neutral-700)' }}>{r.quantity}</td>
                  <td style={{ padding: '10px 14px', textAlign: 'right', color: 'var(--neutral-700)' }}>৳{r.unit_price.toLocaleString()}</td>
                  <td style={{ padding: '10px 14px', textAlign: 'right', fontWeight: 600, color: 'var(--success-600)' }}>৳{r.total_price.toLocaleString()}</td>
                  <td style={{ padding: '10px 14px', color: 'var(--neutral-600)' }}>{r.brand || '—'}</td>
                  <td style={{ padding: '10px 14px', color: 'var(--neutral-600)' }}>{r.origin || '—'}</td>
                  <td style={{ padding: '10px 14px' }}>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button onClick={() => handleEdit(r)} style={{ padding: 4, color: 'var(--neutral-400)' }}><Pencil size={15} /></button>
                      <button onClick={() => handleDelete(r.id)} style={{ padding: 4, color: 'var(--error-400)' }}><Trash2 size={15} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr style={{ background: 'var(--neutral-50)', borderTop: '2px solid var(--neutral-200)' }}>
                <td colSpan={6} style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 600, color: 'var(--neutral-700)' }}>Grand Total:</td>
                <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 700, fontSize: 16, color: 'var(--success-600)' }}>৳{totalValue.toLocaleString('en-BD', { maximumFractionDigits: 2 })}</td>
                <td colSpan={3}></td>
              </tr>
            </tfoot>
          </table>
        </Card>
      )}

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editingId ? 'Edit BOQ Item' : 'Add BOQ Item'} width={640}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <Input label="SL No." type="number" value={form.sl_no} onChange={v => setForm({ ...form, sl_no: v })} placeholder="Auto if empty" />
            <Input label="Category" value={form.category} onChange={v => setForm({ ...form, category: v })} placeholder="e.g. Modules" />
          </div>
          <Textarea label="Description" value={form.description} onChange={v => setForm({ ...form, description: v })} placeholder="e.g. 550W Mono PERC Solar Module" rows={2} required />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
            <Input label="Unit" value={form.unit} onChange={v => setForm({ ...form, unit: v })} placeholder="e.g. pcs" />
            <Input label="Quantity" type="number" value={form.quantity} onChange={v => setForm({ ...form, quantity: v })} placeholder="0" />
            <Input label="Unit Price (৳)" type="number" value={form.unit_price} onChange={v => setForm({ ...form, unit_price: v })} placeholder="0" />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <Input label="Brand" value={form.brand} onChange={v => setForm({ ...form, brand: v })} placeholder="e.g. JA Solar" />
            <Input label="Origin" value={form.origin} onChange={v => setForm({ ...form, origin: v })} placeholder="e.g. China" />
          </div>
          <Textarea label="Remarks" value={form.remarks} onChange={v => setForm({ ...form, remarks: v })} placeholder="Additional notes..." rows={2} />
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
            <Button variant="secondary" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button onClick={handleSave}>{editingId ? 'Update' : 'Add'} Item</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
