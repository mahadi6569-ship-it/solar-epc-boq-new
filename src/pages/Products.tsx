import { useEffect, useState } from 'react'
import { supabase, type Product } from '../lib/supabase'
import { Card, Button, Input, Badge, Spinner, EmptyState, Modal, toast } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { Package, Plus, Pencil, Trash2, Search } from 'lucide-react'

export default function Products() {
  const { profile } = useAuth()
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState({ name: '', category: '', unit: '', default_price: '', brand: '', origin: '' })

  const load = async () => {
    setLoading(true)
    const { data } = await supabase.from('products').select('*').order('created_at', { ascending: false })
    setProducts((data as Product[]) || [])
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const filtered = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    (p.category || '').toLowerCase().includes(search.toLowerCase()) ||
    (p.brand || '').toLowerCase().includes(search.toLowerCase())
  )

  const isAdmin = profile?.role === 'admin' || profile?.role === 'super_admin'

  const handleSubmit = async (needsApproval: boolean) => {
    if (!form.name.trim()) { toast('Product name is required', 'error'); return }
    const payload = {
      name: form.name,
      category: form.category || null,
      unit: form.unit || null,
      default_price: parseFloat(form.default_price) || 0,
      brand: form.brand || null,
      origin: form.origin || null,
    }

    if (isAdmin) {
      // Admins can directly modify
      if (editingId) {
        const { error } = await supabase.from('products').update(payload).eq('id', editingId)
        if (error) { toast(error.message, 'error'); return }
        toast('Product updated')
      } else {
        const { error } = await supabase.from('products').insert(payload)
        if (error) { toast(error.message, 'error'); return }
        toast('Product added')
      }
    } else {
      // Regular users must go through approval
      const approvalPayload = {
        requester_id: profile?.id,
        action_type: editingId ? 'update' : 'add',
        target_table: 'products',
        target_id: editingId,
        payload,
      }
      const { error } = await supabase.from('approval_requests').insert(approvalPayload)
      if (error) { toast(error.message, 'error'); return }
      toast(editingId ? 'Update request sent for admin approval' : 'Add request sent for admin approval')
    }
    setShowModal(false)
    setEditingId(null)
    setForm({ name: '', category: '', unit: '', default_price: '', brand: '', origin: '' })
    load()
  }

  const handleEdit = (p: Product) => {
    setEditingId(p.id)
    setForm({ name: p.name, category: p.category || '', unit: p.unit || '', default_price: p.default_price?.toString() || '', brand: p.brand || '', origin: p.origin || '' })
    setShowModal(true)
  }

  const handleDelete = async (p: Product) => {
    if (!confirm(`Delete product "${p.name}"?`)) return
    if (isAdmin) {
      const { error } = await supabase.from('products').delete().eq('id', p.id)
      if (error) { toast(error.message, 'error'); return }
      toast('Product deleted')
    } else {
      const { error } = await supabase.from('approval_requests').insert({
        requester_id: profile?.id,
        action_type: 'delete',
        target_table: 'products',
        target_id: p.id,
        payload: { name: p.name },
      })
      if (error) { toast(error.message, 'error'); return }
      toast('Delete request sent for admin approval')
    }
    load()
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, animation: 'fadeIn 0.3s ease-out' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 700, color: 'var(--neutral-900)' }}>Products</h2>
          <p style={{ fontSize: 14, color: 'var(--neutral-500)', marginTop: 4 }}>
            {isAdmin ? 'Manage your product and material catalog.' : 'Browse products. Changes require admin approval.'}
          </p>
        </div>
        <Button onClick={() => { setEditingId(null); setForm({ name: '', category: '', unit: '', default_price: '', brand: '', origin: '' }); setShowModal(true) }}>
          <Plus size={16} /> Add Product
        </Button>
      </div>

      <div style={{ position: 'relative', maxWidth: 400 }}>
        <Search size={16} style={{ position: 'absolute', left: 12, top: 11, color: 'var(--neutral-400)' }} />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search products..."
          style={{ width: '100%', padding: '10px 12px 10px 36px', border: '1px solid var(--neutral-300)', borderRadius: 'var(--radius-sm)', fontSize: 14, outline: 'none' }}
        />
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><Spinner size={32} /></div>
      ) : filtered.length === 0 ? (
        <Card><EmptyState icon={<Package size={36} />} title="No products found" message={search ? 'Try a different search.' : 'Add your first product to the catalog.'} /></Card>
      ) : (
        <Card style={{ overflow: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead>
              <tr style={{ background: 'var(--neutral-50)', borderBottom: '2px solid var(--neutral-200)' }}>
                {['Name', 'Category', 'Unit', 'Default Price', 'Brand', 'Origin', ''].map((h, i) => (
                  <th key={i} style={{ padding: '10px 14px', textAlign: i === 3 ? 'right' : 'left', fontWeight: 600, color: 'var(--neutral-700)', fontSize: 13 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(p => (
                <tr key={p.id} style={{ borderBottom: '1px solid var(--neutral-200)' }} onMouseEnter={e => e.currentTarget.style.background = 'var(--neutral-50)'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                  <td style={{ padding: '10px 14px', fontWeight: 500, color: 'var(--neutral-800)' }}>{p.name}</td>
                  <td style={{ padding: '10px 14px', color: 'var(--neutral-600)' }}>{p.category || '—'}</td>
                  <td style={{ padding: '10px 14px', color: 'var(--neutral-600)' }}>{p.unit || '—'}</td>
                  <td style={{ padding: '10px 14px', textAlign: 'right', color: 'var(--neutral-700)' }}>৳{p.default_price.toLocaleString()}</td>
                  <td style={{ padding: '10px 14px', color: 'var(--neutral-600)' }}>{p.brand || '—'}</td>
                  <td style={{ padding: '10px 14px', color: 'var(--neutral-600)' }}>{p.origin || '—'}</td>
                  <td style={{ padding: '10px 14px' }}>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button onClick={() => handleEdit(p)} style={{ padding: 4, color: 'var(--neutral-400)' }}><Pencil size={15} /></button>
                      <button onClick={() => handleDelete(p)} style={{ padding: 4, color: 'var(--error-400)' }}><Trash2 size={15} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editingId ? 'Edit Product' : 'Add Product'} width={520}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Input label="Product Name" value={form.name} onChange={v => setForm({ ...form, name: v })} placeholder="e.g. 550W Mono PERC Solar Module" required />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <Input label="Category" value={form.category} onChange={v => setForm({ ...form, category: v })} placeholder="e.g. Modules" />
            <Input label="Unit" value={form.unit} onChange={v => setForm({ ...form, unit: v })} placeholder="e.g. pcs" />
          </div>
          <Input label="Default Price (৳)" type="number" value={form.default_price} onChange={v => setForm({ ...form, default_price: v })} placeholder="0" />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <Input label="Brand" value={form.brand} onChange={v => setForm({ ...form, brand: v })} placeholder="e.g. JA Solar" />
            <Input label="Origin" value={form.origin} onChange={v => setForm({ ...form, origin: v })} placeholder="e.g. China" />
          </div>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8, alignItems: 'center' }}>
            {!isAdmin && <span style={{ fontSize: 13, color: 'var(--warning-600)', marginRight: 'auto' }}>Requires admin approval</span>}
            <Button variant="secondary" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button onClick={() => handleSubmit(false)}>{editingId ? 'Update' : 'Add'} Product</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
