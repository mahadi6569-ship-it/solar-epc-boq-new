import { useState, useEffect, type ReactNode, type CSSProperties } from 'react'
import { Link, NavLink } from 'react-router-dom'

interface BtnProps {
  children: ReactNode
  onClick?: () => void
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'outline'
  size?: 'sm' | 'md' | 'lg'
  type?: 'button' | 'submit' | 'reset'
  disabled?: boolean
  className?: string
  title?: string
}

export function Button({ children, onClick, variant = 'primary', size = 'md', type = 'button', disabled, className = '', title }: BtnProps) {
  const variants: Record<string, React.CSSProperties> = {
    primary: { background: 'var(--primary-600)', color: 'white' },
    secondary: { background: 'var(--neutral-100)', color: 'var(--neutral-700)', border: '1px solid var(--neutral-200)' },
    danger: { background: 'var(--error-500)', color: 'white' },
    ghost: { background: 'transparent', color: 'var(--neutral-600)' },
    outline: { background: 'transparent', color: 'var(--primary-600)', border: '1px solid var(--primary-300)' },
  }
  const hoverBg: Record<string, string> = {
    primary: 'var(--primary-700)',
    secondary: 'var(--neutral-200)',
    danger: 'var(--error-600)',
    ghost: 'var(--neutral-100)',
    outline: 'var(--primary-50)',
  }
  const sizes: Record<string, React.CSSProperties> = {
    sm: { padding: '6px 12px', fontSize: 13 },
    md: { padding: '9px 16px', fontSize: 14 },
    lg: { padding: '12px 24px', fontSize: 16 },
  }
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      title={title}
      style={{
        borderRadius: 'var(--radius-sm)',
        fontWeight: 500,
        transition: 'all 0.15s',
        opacity: disabled ? 0.6 : 1,
        cursor: disabled ? 'not-allowed' : 'pointer',
        ...variants[variant],
        ...sizes[size],
      }}
      onMouseEnter={e => { if (!disabled) e.currentTarget.style.background = hoverBg[variant] }}
      onMouseLeave={e => { if (!disabled) e.currentTarget.style.background = (variants[variant].background as string) || 'transparent' }}
      className={className}
    >
      {children}
    </button>
  )
}

interface InputProps {
  label?: string
  type?: string
  value: string | number
  onChange: (val: string) => void
  placeholder?: string
  required?: boolean
  disabled?: boolean
  className?: string
  id?: string
}

export function Input({ label, type = 'text', value, onChange, placeholder, required, disabled, className, id }: InputProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {label && (
        <label htmlFor={id} style={{ fontSize: 13, fontWeight: 500, color: 'var(--neutral-700)' }}>
          {label}{required && <span style={{ color: 'var(--error-500)' }}> *</span>}
        </label>
      )}
      <input
        id={id}
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        style={{
          padding: '9px 12px',
          border: '1px solid var(--neutral-300)',
          borderRadius: 'var(--radius-sm)',
          background: 'var(--neutral-0)',
          color: 'var(--neutral-800)',
          fontSize: 14,
          transition: 'border 0.15s, box-shadow 0.15s',
          outline: 'none',
          width: '100%',
        }}
        onFocus={e => { e.currentTarget.style.borderColor = 'var(--primary-400)'; e.currentTarget.style.boxShadow = '0 0 0 3px var(--primary-100)' }}
        onBlur={e => { e.currentTarget.style.borderColor = 'var(--neutral-300)'; e.currentTarget.style.boxShadow = 'none' }}
        className={className}
      />
    </div>
  )
}

interface TextareaProps {
  label?: string
  value: string
  onChange: (val: string) => void
  placeholder?: string
  rows?: number
  required?: boolean
}

export function Textarea({ label, value, onChange, placeholder, rows = 4, required }: TextareaProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {label && (
        <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--neutral-700)' }}>
          {label}{required && <span style={{ color: 'var(--error-500)' }}> *</span>}
        </label>
      )}
      <textarea
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        rows={rows}
        required={required}
        style={{
          padding: '9px 12px',
          border: '1px solid var(--neutral-300)',
          borderRadius: 'var(--radius-sm)',
          background: 'var(--neutral-0)',
          color: 'var(--neutral-800)',
          fontSize: 14,
          transition: 'border 0.15s, box-shadow 0.15s',
          outline: 'none',
          width: '100%',
          resize: 'vertical',
          fontFamily: 'inherit',
          lineHeight: 1.5,
        }}
        onFocus={e => { e.currentTarget.style.borderColor = 'var(--primary-400)'; e.currentTarget.style.boxShadow = '0 0 0 3px var(--primary-100)' }}
        onBlur={e => { e.currentTarget.style.borderColor = 'var(--neutral-300)'; e.currentTarget.style.boxShadow = 'none' }}
      />
    </div>
  )
}

interface SelectProps {
  label?: string
  value: string
  onChange: (val: string) => void
  options: { value: string; label: string }[]
  required?: boolean
}

export function Select({ label, value, onChange, options, required }: SelectProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {label && (
        <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--neutral-700)' }}>
          {label}{required && <span style={{ color: 'var(--error-500)' }}> *</span>}
        </label>
      )}
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        required={required}
        style={{
          padding: '9px 12px',
          border: '1px solid var(--neutral-300)',
          borderRadius: 'var(--radius-sm)',
          background: 'var(--neutral-0)',
          color: 'var(--neutral-800)',
          fontSize: 14,
          outline: 'none',
          width: '100%',
          cursor: 'pointer',
        }}
      >
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  )
}

interface BadgeProps {
  children: ReactNode
  color?: 'blue' | 'green' | 'amber' | 'red' | 'gray' | 'cyan'
}

export function Badge({ children, color = 'gray' }: BadgeProps) {
  const colors: Record<string, { bg: string; text: string }> = {
    blue: { bg: 'var(--primary-100)', text: 'var(--primary-700)' },
    green: { bg: 'var(--success-100)', text: 'var(--success-700)' },
    amber: { bg: 'var(--warning-100)', text: 'var(--warning-600)' },
    red: { bg: 'var(--error-100)', text: 'var(--error-600)' },
    gray: { bg: 'var(--neutral-100)', text: 'var(--neutral-600)' },
    cyan: { bg: 'var(--accent-100)', text: 'var(--accent-600)' },
  }
  const c = colors[color]
  return (
    <span style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 4,
      padding: '3px 10px',
      borderRadius: 999,
      fontSize: 12,
      fontWeight: 600,
      background: c.bg,
      color: c.text,
    }}>
      {children}
    </span>
  )
}

interface CardProps {
  children: ReactNode
  className?: string
  style?: React.CSSProperties
}

export function Card({ children, style }: CardProps) {
  return (
    <div style={{
      background: 'var(--neutral-0)',
      borderRadius: 'var(--radius-lg)',
      border: '1px solid var(--neutral-200)',
      boxShadow: 'var(--shadow-sm)',
      ...style,
    }}>
      {children}
    </div>
  )
}

interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  width?: number
}

export function Modal({ open, onClose, title, children, width = 520 }: ModalProps) {
  if (!open) return null
  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(2px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
        animation: 'fadeIn 0.15s ease-out',
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: 'var(--neutral-0)', borderRadius: 'var(--radius-lg)',
          width: 'min(92vw, ' + width + 'px)', maxHeight: '88vh', overflow: 'auto',
          boxShadow: 'var(--shadow-lg)', animation: 'scaleIn 0.2s ease-out',
        }}
      >
        <div style={{
          padding: '16px 20px', borderBottom: '1px solid var(--neutral-200)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          position: 'sticky', top: 0, background: 'var(--neutral-0)', zIndex: 1,
        }}>
          <h3 style={{ fontSize: 17, fontWeight: 600, color: 'var(--neutral-800)' }}>{title}</h3>
          <button onClick={onClose} style={{
            width: 30, height: 30, borderRadius: 'var(--radius-sm)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: 'var(--neutral-500)', transition: 'background 0.15s',
          }} onMouseEnter={e => e.currentTarget.style.background = 'var(--neutral-100)'}
             onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
            ✕
          </button>
        </div>
        <div style={{ padding: 20 }}>
          {children}
        </div>
      </div>
    </div>
  )
}

interface ToastState {
  message: string
  type: 'success' | 'error' | 'info'
}

let toastListeners: ((t: ToastState) => void)[] = []

export function toast(message: string, type: ToastState['type'] = 'success') {
  toastListeners.forEach(l => l({ message, type }))
}

export function ToastContainer() {
  const [toasts, setToasts] = useState<ToastState[]>([])
  useEffect(() => {
    const listener = (t: ToastState) => {
      setToasts(prev => [...prev, t])
      setTimeout(() => setToasts(prev => prev.filter((_, i) => i !== 0)), 3000)
    }
    toastListeners.push(listener)
    return () => { toastListeners = toastListeners.filter(l => l !== listener) }
  }, [])
  return (
    <div style={{ position: 'fixed', top: 20, right: 20, zIndex: 2000, display: 'flex', flexDirection: 'column', gap: 8 }}>
      {toasts.map((t, i) => (
        <div key={i} style={{
          padding: '12px 18px', borderRadius: 'var(--radius)', color: 'white', fontWeight: 500, fontSize: 14,
          background: t.type === 'success' ? 'var(--success-600)' : t.type === 'error' ? 'var(--error-600)' : 'var(--primary-600)',
          boxShadow: 'var(--shadow-lg)', animation: 'slideInRight 0.25s ease-out',
        }}>
          {t.message}
        </div>
      ))}
    </div>
  )
}


interface SidebarLinkProps {
  to: string
  icon: ReactNode
  label: string
}

export function SidebarLink({ to, icon, label }: SidebarLinkProps) {
  return (
    <NavLink
      to={to}
      style={({ isActive }) => ({
        display: 'flex', alignItems: 'center', gap: 12,
        padding: '10px 14px', borderRadius: 'var(--radius-sm)',
        color: isActive ? 'var(--primary-700)' : 'var(--neutral-600)',
        background: isActive ? 'var(--primary-50)' : 'transparent',
        fontWeight: isActive ? 600 : 500, fontSize: 14,
        transition: 'all 0.15s', textDecoration: 'none',
      })}
      onMouseEnter={e => e.currentTarget.style.background = 'var(--neutral-100)'}
      onMouseLeave={e => { const a = e.currentTarget as HTMLAnchorElement; if (!a.classList.contains('active')) a.style.background = 'transparent' }}
    >
      <span style={{ display: 'flex', alignItems: 'center', width: 20 }}>{icon}</span>
      <span>{label}</span>
    </NavLink>
  )
}

interface AvatarProps {
  name: string
  color?: string
  size?: number
}

export function Avatar({ name, color = '#3B82F6', size = 36 }: AvatarProps) {
  const initials = name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%',
      background: color, color: 'white', display: 'flex',
      alignItems: 'center', justifyContent: 'center',
      fontSize: size * 0.38, fontWeight: 700, flexShrink: 0,
    }}>
      {initials}
    </div>
  )
}

interface SpinnerProps { size?: number }
export function Spinner({ size = 24 }: SpinnerProps) {
  return (
    <div style={{
      width: size, height: size, border: '3px solid var(--neutral-200)',
      borderTopColor: 'var(--primary-600)', borderRadius: '50%',
      animation: 'spin 0.8s linear infinite',
    }} />
  )
}

interface EmptyStateProps {
  icon?: ReactNode
  title: string
  message?: string
  action?: ReactNode
}

export function EmptyState({ icon, title, message, action }: EmptyStateProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '48px 20px', textAlign: 'center' }}>
      {icon && <div style={{ marginBottom: 12, color: 'var(--neutral-400)' }}>{icon}</div>}
      <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--neutral-700)', marginBottom: 4 }}>{title}</h3>
      {message && <p style={{ fontSize: 14, color: 'var(--neutral-500)', maxWidth: 360, lineHeight: 1.5 }}>{message}</p>}
      {action && <div style={{ marginTop: 16 }}>{action}</div>}
    </div>
  )
}

export { Link }
