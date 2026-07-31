import { useEffect, useState } from 'react'
import { supabase, type ApprovalRequest, type Profile } from '../lib/supabase'
import { Card, Button, Badge, Spinner, EmptyState, Modal, toast, Avatar } from '../components/ui'
import { CheckSquare, Check, X, Clock } from 'lucide-react'

export default function Approvals() {
  const [approvals, setApprovals] = useState<(ApprovalRequest & { requester?: Profile; reviewer?: Profile })[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending')
  const [rejectModal, setRejectModal] = useState<ApprovalRequest | null>(null)
  const [rejectReason, setRejectReason] = useState('')

  const load = async () => {
    setLoading(true)
    let query = supabase.from('approval_requests')
      .select('*, requester:profiles!requester_id(*), reviewer:profiles!reviewer_id(*)')
      .order('created_at', { ascending: false })

    if (filter !== 'all') query = query.eq('status', filter)
    const { data } = await query
    setApprovals((data as any) || [])
    setLoading(false)
  }

  useEffect(() => { load() }, [filter])

  const handleApprove = async (approval: ApprovalRequest) => {
    const { error: updateErr } = await supabase
      .from('approval_requests')
      .update({ status: 'approved', reviewed_at: new Date().toISOString() })
      .eq('id', approval.id)

    if (updateErr) { toast(updateErr.message, 'error'); return }

    // Apply the change to the target table
    if (approval.action_type === 'delete') {
      if (approval.target_id) {
        await supabase.from(approval.target_table).delete().eq('id', approval.target_id)
      }
    } else if (approval.action_type === 'add') {
      const { id, ...payload } = approval.payload as any
      await supabase.from(approval.target_table).insert(payload)
    } else if (approval.action_type === 'update') {
      const { id, ...payload } = approval.payload as any
      if (approval.target_id) {
        await supabase.from(approval.target_table).update(payload).eq('id', approval.target_id)
      }
    }

    toast('Change approved and applied')
    load()
  }

  const handleReject = async () => {
    if (!rejectModal) return
    const { error } = await supabase
      .from('approval_requests')
      .update({ status: 'rejected', rejection_reason: rejectReason, reviewed_at: new Date().toISOString() })
      .eq('id', rejectModal.id)

    if (error) { toast(error.message, 'error'); return }
    toast('Change rejected')
    setRejectModal(null)
    setRejectReason('')
    load()
  }

  const formatPayload = (payload: Record<string, unknown>, targetTable: string) => {
    const entries = Object.entries(payload).filter(([k]) => k !== 'id')
    return entries.map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : String(v)}`).join(', ')
  }

  const filters = [
    { value: 'pending', label: 'Pending', color: 'amber' as const },
    { value: 'approved', label: 'Approved', color: 'green' as const },
    { value: 'rejected', label: 'Rejected', color: 'red' as const },
    { value: 'all', label: 'All', color: 'gray' as const },
  ]

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><Spinner size={32} /></div>

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, animation: 'fadeIn 0.3s ease-out' }}>
      <div>
        <h2 style={{ fontSize: 22, fontWeight: 700, color: 'var(--neutral-900)' }}>Approval Requests</h2>
        <p style={{ fontSize: 14, color: 'var(--neutral-500)', marginTop: 4 }}>Review and approve/reject changes proposed by team members to system rules, products, and mappings.</p>
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {filters.map(f => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value as any)}
            style={{
              padding: '7px 16px', borderRadius: 999, fontSize: 13, fontWeight: 600,
              background: filter === f.value ? 'var(--primary-600)' : 'var(--neutral-100)',
              color: filter === f.value ? 'white' : 'var(--neutral-600)',
              transition: 'all 0.15s',
            }}
          >
            {f.label}
          </button>
        ))}
      </div>

      {approvals.length === 0 ? (
        <Card><EmptyState icon={<CheckSquare size={36} />} title="No approval requests" message={filter === 'pending' ? 'All caught up! No pending requests.' : `No ${filter} requests.`} /></Card>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {approvals.map(a => (
            <Card key={a.id} style={{ padding: 18 }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: 200 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                    <Badge color={a.action_type === 'add' ? 'blue' : a.action_type === 'update' ? 'amber' : 'red'}>
                      {a.action_type}
                    </Badge>
                    <Badge color="cyan">{a.target_table.replace('_', ' ')}</Badge>
                    {a.status === 'pending' && <Badge color="amber"><Clock size={12} /> Pending</Badge>}
                    {a.status === 'approved' && <Badge color="green"><Check size={12} /> Approved</Badge>}
                    {a.status === 'rejected' && <Badge color="red"><X size={12} /> Rejected</Badge>}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                    {a.requester && <Avatar name={a.requester.full_name} color={a.requester.avatar_color} size={28} />}
                    <span style={{ fontSize: 13, color: 'var(--neutral-600)' }}>
                      Requested by <strong style={{ color: 'var(--neutral-800)' }}>{a.requester?.full_name}</strong> · {new Date(a.created_at).toLocaleString()}
                    </span>
                  </div>

                  <div style={{ fontSize: 13, color: 'var(--neutral-700)', background: 'var(--neutral-50)', padding: 10, borderRadius: 'var(--radius-sm)', fontFamily: 'var(--font-mono)', lineHeight: 1.5 }}>
                    {formatPayload(a.payload, a.target_table)}
                  </div>

                  {a.rejection_reason && (
                    <div style={{ marginTop: 8, fontSize: 13, color: 'var(--error-600)', fontStyle: 'italic' }}>
                      Rejected: {a.rejection_reason}
                    </div>
                  )}
                  {a.reviewed_at && (
                    <div style={{ marginTop: 6, fontSize: 12, color: 'var(--neutral-400)' }}>
                      Reviewed by {a.reviewer?.full_name} on {new Date(a.reviewed_at).toLocaleString()}
                    </div>
                  )}
                </div>

                {a.status === 'pending' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <Button variant="primary" size="sm" onClick={() => handleApprove(a)}><Check size={14} /> Approve</Button>
                    <Button variant="danger" size="sm" onClick={() => { setRejectModal(a); setRejectReason('') }}><X size={14} /> Reject</Button>
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={!!rejectModal} onClose={() => setRejectModal(null)} title="Reject Request" width={420}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <p style={{ fontSize: 14, color: 'var(--neutral-600)' }}>Please provide a reason for rejecting this request:</p>
          <textarea
            value={rejectReason}
            onChange={e => setRejectReason(e.target.value)}
            placeholder="Reason for rejection..."
            rows={3}
            style={{ padding: '10px 12px', border: '1px solid var(--neutral-300)', borderRadius: 'var(--radius-sm)', fontSize: 14, outline: 'none', resize: 'vertical', fontFamily: 'inherit', lineHeight: 1.5 }}
          />
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setRejectModal(null)}>Cancel</Button>
            <Button variant="danger" onClick={handleReject}>Reject Request</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
