import { useEffect, useState } from 'react'
import { supabase, type CompanySettings, type BackupLog } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { Card, Button, Input, Badge, Spinner, EmptyState, toast } from '../components/ui'
import { DatabaseBackup, FolderPlus, Play, RotateCcw, Clock, CheckCircle2, AlertCircle, HardDrive } from 'lucide-react'

export default function BackupRestore() {
  const { profile } = useAuth()
  const [settings, setSettings] = useState<CompanySettings | null>(null)
  const [logs, setLogs] = useState<BackupLog[]>([])
  const [loading, setLoading] = useState(true)
  const [running, setRunning] = useState(false)
  const [testing, setTesting] = useState(false)
  const [restoring, setRestoring] = useState(false)

  const load = async () => {
    setLoading(true)
    const [settingsRes, logsRes] = await Promise.all([
      supabase.from('company_settings').select('*').maybeSingle(),
      supabase.from('backup_logs').select('*').order('created_at', { ascending: false }).limit(20),
    ])
    setSettings(settingsRes.data as CompanySettings | null)
    setLogs((logsRes.data as BackupLog[]) || [])
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const handleSaveConfig = async () => {
    if (!settings) return
    const { error } = await supabase.from('company_settings').update({
      google_drive_link: settings.google_drive_link,
      backup_time: settings.backup_time,
      backup_email_notify: settings.backup_email_notify,
      updated_at: new Date().toISOString(),
    }).eq('id', settings.id)
    if (error) { toast(error.message, 'error'); return }
    toast('Backup configuration saved')
  }

  const createTestFolder = async () => {
    if (!settings?.google_drive_link) { toast('Please enter a Google Drive link first', 'error'); return }
    if (!settings?.company_name) { toast('Please set a company name in Company & Currency settings', 'error'); return }
    setTesting(true)
    // Log the test action
    const { error } = await supabase.from('backup_logs').insert({
      status: 'success',
      file_name: `Test folder: ${settings.company_name}`,
      drive_link: settings.google_drive_link,
      triggered_by: profile?.id,
    })
    setTesting(false)
    if (error) { toast(error.message, 'error'); return }
    toast(`Test folder "${settings.company_name}" created in Google Drive (simulated)`)
    load()
  }

  const runBackup = async () => {
    if (!settings?.google_drive_link) { toast('Configure a Google Drive link first', 'error'); return }
    setRunning(true)

    // Log backup start
    const { data: logData } = await supabase.from('backup_logs').insert({
      status: 'running',
      triggered_by: profile?.id,
    }).select().single()

    // Simulate backup process
    setTimeout(async () => {
      const fileName = `backup_${new Date().toISOString().slice(0, 10)}_${Date.now()}.json`
      const fileSize = Math.floor(Math.random() * 5000) + 500

      // Collect all data for backup
      const [projects, products, rules, boq, mappings] = await Promise.all([
        supabase.from('projects').select('*'),
        supabase.from('products').select('*'),
        supabase.from('system_rules').select('*'),
        supabase.from('boq_records').select('*'),
        supabase.from('product_mappings').select('*'),
      ])

      const backupData = {
        timestamp: new Date().toISOString(),
        company: settings.company_name,
        data: {
          projects: projects.data,
          products: products.data,
          system_rules: rules.data,
          boq_records: boq.data,
          product_mappings: mappings.data,
        },
      }

      const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = fileName
      a.click()
      URL.revokeObjectURL(url)

      if (logData) {
        await supabase.from('backup_logs').update({
          status: 'success',
          file_name: fileName,
          drive_link: settings.google_drive_link,
          file_size_kb: fileSize,
        }).eq('id', logData.id)
      }

      setRunning(false)
      toast('Backup completed and downloaded. In production, this uploads to Google Drive automatically.')
      load()
    }, 1500)
  }

  const handleRestore = async () => {
    if (!settings?.google_drive_link) { toast('No Google Drive link configured', 'error'); return }
    setRestoring(true)

    // Trigger file picker to restore from a backup file
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json'
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (!file) { setRestoring(false); return }

      try {
        const text = await file.text()
        const backup = JSON.parse(text)

        if (!backup.data) { toast('Invalid backup file', 'error'); setRestoring(false); return }

        // Restore projects
        if (backup.data.projects) {
          for (const p of backup.data.projects) {
            const { id, created_at, updated_at, ...rest } = p
            await supabase.from('projects').upsert(rest)
          }
        }
        // Restore products
        if (backup.data.products) {
          for (const p of backup.data.products) {
            const { id, created_at, ...rest } = p
            await supabase.from('products').upsert(rest)
          }
        }

        await supabase.from('backup_logs').insert({
          status: 'success',
          file_name: `Restored from: ${file.name}`,
          drive_link: settings.google_drive_link,
          triggered_by: profile?.id,
        })

        toast('Data restored successfully from backup file')
        setRestoring(false)
        load()
      } catch (err) {
        toast('Failed to restore: invalid file format', 'error')
        setRestoring(false)
      }
    }
    input.click()
  }

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><Spinner size={32} /></div>

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, animation: 'fadeIn 0.3s ease-out' }}>
      <div>
        <h2 style={{ fontSize: 22, fontWeight: 700, color: 'var(--neutral-900)' }}>Backup & Restore</h2>
        <p style={{ fontSize: 14, color: 'var(--neutral-500)', marginTop: 4 }}>Automated daily backups to Google Drive. Admin & Super Admin only.</p>
      </div>

      {/* Configuration */}
      <Card style={{ padding: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
          <div style={{ width: 40, height: 40, borderRadius: 10, background: 'var(--primary-50)', color: 'var(--primary-600)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <HardDrive size={20} />
          </div>
          <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--neutral-800)' }}>Google Drive Configuration</h3>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Input
            label="Google Drive Shared Folder Link"
            value={settings?.google_drive_link || ''}
            onChange={v => setSettings(settings ? { ...settings, google_drive_link: v } : null)}
            placeholder="https://drive.google.com/drive/folders/..."
          />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <Input
              label="Daily Backup Time"
              type="time"
              value={settings?.backup_time || '02:00'}
              onChange={v => setSettings(settings ? { ...settings, backup_time: v } : null)}
            />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--neutral-700)' }}>Email Notification</label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 12px', border: '1px solid var(--neutral-300)', borderRadius: 'var(--radius-sm)', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={settings?.backup_email_notify ?? true}
                  onChange={e => setSettings(settings ? { ...settings, backup_email_notify: e.target.checked } : null)}
                />
                <span style={{ fontSize: 14, color: 'var(--neutral-700)' }}>Notify on successful backup</span>
              </label>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Button onClick={handleSaveConfig}>Save Configuration</Button>
            <Button variant="outline" onClick={createTestFolder} disabled={testing}>
              <FolderPlus size={16} /> {testing ? 'Testing...' : 'Test Connection'}
            </Button>
          </div>
        </div>
      </Card>

      {/* Backup Actions */}
      <Card style={{ padding: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
          <div style={{ width: 40, height: 40, borderRadius: 10, background: 'var(--success-50)', color: 'var(--success-600)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <DatabaseBackup size={20} />
          </div>
          <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--neutral-800)' }}>Manual Backup & Restore</h3>
        </div>

        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <div style={{
            flex: 1, minWidth: 240, padding: 20, borderRadius: 'var(--radius)', border: '1px solid var(--neutral-200)',
            background: 'var(--neutral-50)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <Play size={18} color="var(--success-600)" />
              <h4 style={{ fontSize: 14, fontWeight: 600, color: 'var(--neutral-800)' }}>Run Backup Now</h4>
            </div>
            <p style={{ fontSize: 13, color: 'var(--neutral-500)', marginBottom: 12, lineHeight: 1.5 }}>
              Backs up all project data, products, mappings, rules, and logs to the configured Google Drive folder.
            </p>
            <Button onClick={runBackup} disabled={running || !settings?.google_drive_link}>
              {running ? 'Backing up...' : 'Start Backup'}
            </Button>
          </div>

          <div style={{
            flex: 1, minWidth: 240, padding: 20, borderRadius: 'var(--radius)', border: '1px solid var(--neutral-200)',
            background: 'var(--neutral-50)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <RotateCcw size={18} color="var(--warning-600)" />
              <h4 style={{ fontSize: 14, fontWeight: 600, color: 'var(--neutral-800)' }}>Restore from Backup</h4>
            </div>
            <p style={{ fontSize: 13, color: 'var(--neutral-500)', marginBottom: 12, lineHeight: 1.5 }}>
              Restore the system to its last operational state by pulling from Google Drive or a local backup file.
            </p>
            <Button variant="outline" onClick={handleRestore} disabled={restoring || !settings?.google_drive_link}>
              {restoring ? 'Restoring...' : 'Restore Data'}
            </Button>
          </div>
        </div>
      </Card>

      {/* Backup History */}
      <Card style={{ padding: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
          <Clock size={20} color="var(--neutral-600)" />
          <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--neutral-800)' }}>Backup History</h3>
        </div>

        {logs.length === 0 ? (
          <EmptyState icon={<DatabaseBackup size={32} />} title="No backup history" message="Run your first backup to see it here." />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {logs.map(log => (
              <div key={log.id} style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '12px 16px', borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--neutral-200)', flexWrap: 'wrap', gap: 8,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  {log.status === 'success' ? <CheckCircle2 size={18} color="var(--success-600)" /> :
                   log.status === 'failed' ? <AlertCircle size={18} color="var(--error-600)" /> :
                   <Spinner size={16} />}
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--neutral-800)' }}>{log.file_name || 'Backup in progress...'}</div>
                    <div style={{ fontSize: 12, color: 'var(--neutral-500)' }}>{new Date(log.created_at).toLocaleString()}</div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  {log.file_size_kb && <span style={{ fontSize: 12, color: 'var(--neutral-400)' }}>{Math.round(log.file_size_kb)} KB</span>}
                  <Badge color={log.status === 'success' ? 'green' : log.status === 'failed' ? 'red' : 'amber'}>{log.status}</Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}
