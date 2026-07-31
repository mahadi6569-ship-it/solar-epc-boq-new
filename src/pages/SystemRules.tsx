import { useEffect, useState } from 'react'
import { supabase, type SystemRule } from '../lib/supabase'
import { Card, Button, Input, Textarea, Select, Badge, Spinner, EmptyState, Modal, toast } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { Settings2, Plus, Pencil, Trash2 } from 'lucide-react'

export default function SystemRules() {
  const { profile } = useAuth()
  const [rules, setRules] = useState<SystemRule[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState({ rule_name: '', rule_type: 'pricing', rule_value: '', is_active: true })

  const isAdmin = profile?.role === 'admin' || profile?.role === 'super_admin'

  const load = async () => {
    setLoading(true)
    const { data } = await supabase.from('system_rules').select('*').order('created_at', { ascending: false })
    setRules((data as SystemRule[]) || [])
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const handleSubmit = async () => {
    if (!form.rule_name.trim()) { toast('Rule name is required', 'error'); return }
    let parsedValue: Record<string, unknown> = {}
    try { parsedValue = form.rule_value ? JSON.parse(form.rule_value) : {} }
    catch { toast('Rule value must be valid JSON', 'error'); return }

    const payload = {
      rule_name: form.rule_name,
      rule_type: form.rule_type,
      rule_value: parsedValue,
      is_active: form.is_active,
      created_by: profile?.id,
    }

    if (isAdmin) {
      if (editingId) {
        const { error } = await supabase.from('system_rules').update(payload).eq('id', editingId)
        if (error) { toast(error.message, 'error'); return }
        toast('Rule updated')
      } else {
        const { error } = await supabase.from('system_rules').insert(payload)
        if (error) { toast(error.message, 'error'); return }
        toast('Rule added')
      }
    } else {
      const { error } = await supabase.from('approval_requests').insert({
        requester_id: profile?.id,
        action_type: editingId ? 'update' : 'add',
        target_table: 'system_rules',
        target_id: editingId,
        payload,
      })
      if (error) { toast(error.message, 'error'); return }
      toast(editingId ? 'Update request sent for admin approval' : 'Add request sent for admin approval')
    }
    setShowModal(false)
    setEditingId(null)
    setForm({ rule_name: '', rule_type: 'pricing', rule_value: '', is_active: true })
    load()
  }

  const handleEdit = (r: SystemRule) => {
    setEditingId(r.id)
    setForm({ rule_name: r.rule_name, rule_type: r.rule_type, rule_value: JSON.stringify(r.rule_value, null, 2), is_active: r.is_active })
    setShowModal(true)
  }

  const handleDelete = async (r: SystemRule) => {
    if (!confirm(`Delete rule "${r.rule_name}"?`)) return
    if (isAdmin) {
      const { error } = await supabase.from('system_rules').delete().eq('id', r.id)
      if (error) { toast(error.message, 'error'); return }
      toast('Rule deleted')
    } else {
      const { error } = await supabase.from('approval_requests').insert({
        requester_id: profile?.id,
        action_type: 'delete',
        target_table: 'system_rules',
        target_id: r.id,
        payload: { rule_name: r.rule_name },
      })
      if (error) { toast(error.message, 'error'); return }
      toast('Delete request sent for admin approval')
    }
    load()
  }

  const typeColors: Record<string, 'blue' | 'cyan' | 'amber' | 'green' | 'gray'> = {
    pricing: 'blue', rolling: 'cyan', discount: 'amber', tax: 'green', custom: 'gray',
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, animation: 'fadeIn 0.3s ease-out' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 700, color: 'var(--neutral-900)' }}>System Rules</h2>
          <p style={{ fontSize: 14, color: 'var(--neutral-500)', marginTop: 4 }}>
            {isAdmin ? 'Manage pricing, rolling, discount, and tax rules.' : 'View system rules. Changes require admin approval.'}
          </p>
        </div>
        <Button onClick={() => { setEditingId(null); setForm({ rule_name: '', rule_type: 'pricing', rule_value: '', is_active: true }); setShowModal(true) }}>
          <Plus size={16} /> Add Rule
        </Button>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><Spinner size={32} /></div>
      ) : rules.length === 0 ? (
        <Card><EmptyState icon={<Settings2 size={36} />} title="No rules yet" message="Add pricing, rolling, or tax rules to automate BOQ calculations." /></Card>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}>
          {rules.map(r => (
            <Card key={r.id} style={{ padding: 18 }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Badge color={typeColors[r.rule_type]}>{r.rule_type}</Badge>
                  {r.is_active ? <Badge color="green">active</Badge> : <Badge color="gray">inactive</Badge>}
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button onClick={() => handleEdit(r)} style={{ padding: 4, color: 'var(--neutral-400)' }}><Pencil size={15} /></button>
                  <button onClick={() => handleDelete(r)} style={{ padding: 4, color: 'var(--error-400)' }}><Trash2 size={15} /></button>
                </div>
              </div>
              <h3 style={{ fontSize: 15, fontWeight: 600, color: 'var(--neutral-800)', marginBottom: 8 }}>{r.rule_name}</h3>
              <pre style={{ fontSize: 12, color: 'var(--neutral-600)', background: 'var(--neutral-50)', padding: 10, borderRadius: 'var(--radius-sm)', overflow: 'auto', fontFamily: 'var(--font-mono)', lineHeight: 1.5 }}>
                {JSON.stringify(r.rule_value, null, 2)}
              </pre>
            </Card>
          ))}
        </div>
      )}

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editingId ? 'Edit Rule' : 'Add Rule'} width={560}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Input label="Rule Name" value={form.rule_name} onChange={v => setForm({ ...form, rule_name: v })} placeholder="e.g. Module Price per Watt" required />
          <Select label="Rule Type" value={form.rule_type} onChange={v => setForm({ ...form, rule_type: v })} options={[
            { value: 'pricing', label: 'Pricing' },
            { value: 'rolling', label: 'Rolling' },
            { value: 'discount', label: 'Discount' },
            { value: 'tax', label: 'Tax' },
            { value: 'custom', label: 'Custom' },
          ]} />
          <Textarea label="Rule Value (JSON)" value={form.rule_value} onChange={v => setForm({ ...form, rule_value: v })} placeholder='{"rate_per_watt": 0.35}' rows={4} />
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, color: 'var(--neutral-700)', cursor: 'pointer' }}>
            <input type="checkbox" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} />
            Active
          </label>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8, alignItems: 'center' }}>
            {!isAdmin && <span style={{ fontSize: 13, color: 'var(--warning-600)', marginRight: 'auto' }}>Requires admin approval</span>}
            <Button variant="secondary" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button onClick={handleSubmit}>{editingId ? 'Update' : 'Add'} Rule</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
