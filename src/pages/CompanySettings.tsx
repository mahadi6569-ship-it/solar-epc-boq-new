import { useEffect, useState } from 'react'
import { supabase, type CompanySettings } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { Card, Button, Input, Select, Badge, Spinner, toast } from '../components/ui'
import { Building2, Mail, CheckCircle2, AlertCircle, Send } from 'lucide-react'

export default function CompanySettings() {
  const { profile } = useAuth()
  const [settings, setSettings] = useState<CompanySettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [otpSent, setOtpSent] = useState(false)
  const [otp, setOtp] = useState('')
  const [otpError, setOtpError] = useState('')

  const load = async () => {
    setLoading(true)
    const { data } = await supabase.from('company_settings').select('*').maybeSingle()
    setSettings(data as CompanySettings | null)
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const handleSave = async () => {
    if (!settings) return
    setSaving(true)
    const { error } = await supabase.from('company_settings').update({
      company_name: settings.company_name,
      currency: settings.currency,
      currency_symbol: settings.currency_symbol,
      updated_at: new Date().toISOString(),
    }).eq('id', settings.id)
    setSaving(false)
    if (error) { toast(error.message, 'error'); return }
    toast('Company settings saved')
  }

  const handleSendOtp = async () => {
    if (!settings?.company_email) { toast('Enter an email first', 'error'); return }
    const code = Math.floor(100000 + Math.random() * 900000).toString()
    const { error: insertErr } = await supabase.from('email_verifications').insert({
      email: settings.company_email,
      otp_code: code,
    })
    if (insertErr) { toast(insertErr.message, 'error'); return }

    // In a real system, this would send an email. Here we show it in a toast for demo.
    toast(`OTP sent to ${settings.company_email}. (Demo code: ${code})`, 'info')
    setOtpSent(true)
    setOtpError('')
  }

  const handleVerifyOtp = async () => {
    if (!settings?.company_email) return
    const { data, error } = await supabase
      .from('email_verifications')
      .select('*')
      .eq('email', settings.company_email)
      .eq('otp_code', otp)
      .eq('used', false)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (error || !data) { setOtpError('Invalid or expired OTP'); return }
    if (new Date(data.expires_at) < new Date()) { setOtpError('OTP has expired. Request a new one.'); return }

    await supabase.from('email_verifications').update({ used: true }).eq('id', data.id)
    const { error: updErr } = await supabase.from('company_settings').update({
      email_verified: true,
      updated_at: new Date().toISOString(),
    }).eq('id', settings.id)

    if (updErr) { toast(updErr.message, 'error'); return }
    toast('Email verified successfully!')
    setOtpSent(false)
    setOtp('')
    load()
  }

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><Spinner size={32} /></div>

  const currencies = [
    { value: 'BDT', label: 'BDT - Bangladeshi Taka (৳)' },
    { value: 'USD', label: 'USD - US Dollar ($)' },
    { value: 'EUR', label: 'EUR - Euro (€)' },
    { value: 'INR', label: 'INR - Indian Rupee (₹)' },
    { value: 'GBP', label: 'GBP - British Pound (£)' },
  ]

  const symbols: Record<string, string> = { BDT: '৳', USD: '$', EUR: '€', INR: '₹', GBP: '£' }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, animation: 'fadeIn 0.3s ease-out' }}>
      <div>
        <h2 style={{ fontSize: 22, fontWeight: 700, color: 'var(--neutral-900)' }}>Company & Currency</h2>
        <p style={{ fontSize: 14, color: 'var(--neutral-500)', marginTop: 4 }}>Configure your company name, primary email, and currency settings.</p>
      </div>

      {/* Company info */}
      <Card style={{ padding: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
          <div style={{ width: 40, height: 40, borderRadius: 10, background: 'var(--primary-50)', color: 'var(--primary-600)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Building2 size={20} />
          </div>
          <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--neutral-800)' }}>Company Information</h3>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Input
            label="Company Name"
            value={settings?.company_name || ''}
            onChange={v => setSettings(settings ? { ...settings, company_name: v } : null)}
            placeholder="Your company name"
          />
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16 }}>
            <Select
              label="Currency"
              value={settings?.currency || 'BDT'}
              onChange={v => setSettings(settings ? { ...settings, currency: v, currency_symbol: symbols[v] || '৳' } : null)}
              options={currencies}
            />
            <Input label="Symbol" value={settings?.currency_symbol || '৳'} onChange={v => setSettings(settings ? { ...settings, currency_symbol: v } : null)} />
          </div>
          <Button onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</Button>
        </div>
      </Card>

      {/* Central email verification */}
      <Card style={{ padding: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
          <div style={{ width: 40, height: 40, borderRadius: 10, background: 'var(--accent-50)', color: 'var(--accent-600)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Mail size={20} />
          </div>
          <div>
            <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--neutral-800)' }}>Central Verification Email</h3>
            <p style={{ fontSize: 13, color: 'var(--neutral-500)' }}>This single verified email handles all system recovery, verification codes, and critical admin confirmations.</p>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
            <div style={{ flex: 1 }}>
              <Input
                label="Company / Admin Email"
                type="email"
                value={settings?.company_email || ''}
                onChange={v => setSettings(settings ? { ...settings, company_email: v, email_verified: false } : null)}
                placeholder="admin@company.com"
              />
            </div>
            {settings?.email_verified ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 16px', borderRadius: 'var(--radius-sm)', background: 'var(--success-100)', color: 'var(--success-700)', fontWeight: 600, fontSize: 14 }}>
                <CheckCircle2 size={18} /> Verified
              </div>
            ) : (
              <Button variant="outline" onClick={handleSendOtp} disabled={!settings?.company_email}>
                <Send size={14} /> Send OTP
              </Button>
            )}
          </div>

          {!settings?.email_verified && settings?.company_email && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', borderRadius: 'var(--radius-sm)', background: 'var(--warning-50)', border: '1px solid var(--warning-100)' }}>
              <AlertCircle size={16} color="var(--warning-600)" />
              <span style={{ fontSize: 13, color: 'var(--warning-700)' }}>Email is not verified yet. Please verify to enable system recovery features.</span>
            </div>
          )}

          {otpSent && !settings?.email_verified && (
            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', padding: 16, background: 'var(--neutral-50)', borderRadius: 'var(--radius)' }}>
              <div style={{ flex: 1 }}>
                <Input
                  label="Enter OTP Code"
                  value={otp}
                  onChange={v => { setOtp(v); setOtpError('') }}
                  placeholder="6-digit code"
                />
              </div>
              <Button onClick={handleVerifyOtp}>Verify</Button>
            </div>
          )}
          {otpError && <div style={{ fontSize: 13, color: 'var(--error-600)' }}>{otpError}</div>}
        </div>
      </Card>
    </div>
  )
}
