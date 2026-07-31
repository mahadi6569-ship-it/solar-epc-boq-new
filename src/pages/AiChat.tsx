import { useEffect, useState, useRef, useCallback } from 'react'
import { supabase, type AiChatMessage } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { Spinner } from '../components/ui'
import { Send, Bot, User as UserIcon, Trash2 } from 'lucide-react'

export default function AiChat() {
  const { profile } = useAuth()
  const [messages, setMessages] = useState<AiChatMessage[]>([])
  const [loading, setLoading] = useState(true)
  const [input, setInput] = useState('')
  const [thinking, setThinking] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const loadHistory = useCallback(async () => {
    if (!profile?.id) return
    const { data } = await supabase
      .from('ai_chat_history')
      .select('*')
      .eq('user_id', profile.id)
      .order('created_at', { ascending: true })
    setMessages((data as AiChatMessage[]) || [])
    setLoading(false)
    // cleanup old messages
    supabase.rpc('cleanup_old_chat').then(({ error }) => {
      if (error) console.error('Cleanup error:', error)
    })
  }, [profile?.id])

  useEffect(() => {
    loadHistory()
  }, [loadHistory])

  const scrollToBottom = () => {
    setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 50)
  }

  const generateResponse = (userQuery: string): string => {
    const q = userQuery.toLowerCase()

    if (q.includes('boq') || q.includes('bill of quantity') || q.includes('bill of quantities')) {
      return `Here's how BOQ works in this system:\n\n1. **Create a Project** from the Projects page\n2. **Add BOQ items** — each line has description, unit, quantity, unit price, brand, and origin\n3. **Auto-calculated totals** — total price = quantity × unit price\n4. **Export to CSV** for sharing with clients\n\nThe total project value is the sum of all line items. You can also apply system rules (pricing, tax, discount) to automate calculations.`
    }

    if (q.includes('solar') && (q.includes('module') || q.includes('panel'))) {
      return `Solar modules key specs to consider for BOQ:\n\n• **Power rating**: 400W–600W (mono PERC/half-cut)\n• **Efficiency**: 20%+\n• **Brand**: JA Solar, Trina, LONGi, Canadian Solar\n• **Origin**: China, Vietnam, Thailand\n• **Warranty**: 12-year product, 25-year linear power\n\nTypical pricing: $0.20–0.35 per watt (varies by brand and quantity).`
    }

    if (q.includes('inverter')) {
      return `Solar inverters for EPC projects:\n\n• **String inverters**: Sungrow, Huawei, Growatt, SMA\n• **Power range**: 3kW–250kW\n• **Efficiency**: 98%+\n• **Pricing**: varies by capacity and brand\n\nFor rooftop projects, string inverters are most cost-effective. For larger ground-mount, central inverters may be preferred.`
    }

    if (q.includes('pricing') || q.includes('price') || q.includes('cost') || q.includes('budget')) {
      return `For solar EPC pricing in Bangladesh:\n\n• **Modules**: BDT 28–38 per watt\n• **Inverters**: BDT 8–15 per watt\n• **Mounting structure**: BDT 6–10 per watt\n• **Cables & accessories**: BDT 4–7 per watt\n• **Installation & labor**: BDT 8–12 per watt\n• **Total EPC cost**: approximately BDT 60–80 per watt\n\nThese are rough estimates. Actual costs vary by project size, brand selection, and site conditions.`
    }

    if (q.includes('project') && q.includes('size') || q.includes('capacity') || q.includes('kwp') || q.includes('kw')) {
      return `Sizing a solar project:\n\n• **Rooftop**: Typically 10kWp–500kWp depending on roof area\n• **Rule of thumb**: ~10 m² per kWp for rooftop\n• **Ground mount**: Can scale to several MWp\n\nFor your BOQ, the project capacity (kWp) drives the quantity of modules, inverter sizing, and cable requirements.`
    }

    if (q.includes('team') || q.includes('chat') || q.includes('communicate')) {
      return `The **Chat with Team** feature lets you:\n\n• Message all team members in real-time\n• Use @username to mention specific people\n• Mentioned users get a notification\n• Chat history is kept for 7 days (rolling window)\n\nIt's perfect for quick project discussions and collaboration.`
    }

    if (q.includes('backup') || q.includes('restore')) {
      return `The **Backup & Restore** system:\n\n• Admins can configure a Google Drive folder link\n• Daily automatic backups of all project data\n• Manual backup trigger and test button\n• Restore from any previous backup\n\nOnly Admin and Super Admin roles can access backup settings.`
    }

    if (q.includes('approval') || q.includes('rule') || q.includes('mapping')) {
      return `The **Approval Workflow**:\n\n• Regular users can propose changes to system rules, products, and mappings\n• Changes don't take effect immediately — they go to an approval queue\n• Admins/Super Admins review and approve/reject\n• Only after approval does the change apply to the live system\n\nThis protects your live configuration from accidental or unauthorized changes.`
    }

    if (q.includes('hello') || q.includes('hi') || q.includes('hey') || q.includes('salam') || q.includes('assalam')) {
      return `Hello! I'm your Solar EPC BOQ assistant. I can help with:\n\n• BOQ creation and management\n• Solar component specifications (modules, inverters, etc.)\n• Pricing estimates\n• Project sizing\n• Software features (chat, backup, approvals)\n\nWhat would you like to know?`
    }

    if (q.includes('thank')) {
      return `You're welcome! Feel free to ask if you have any more questions about your solar EPC projects or the software.`
    }

    return `I understand you're asking about "${userQuery}". I can help with:\n\n• Solar EPC BOQ creation and management\n• Component specifications (modules, inverters, mounting, cables)\n• Pricing and cost estimation\n• Project sizing and capacity planning\n• Software features (team chat, AI, backup, approvals, access control)\n\nTry asking something like "How do I create a BOQ?" or "What's the price per watt for solar modules?"`
  }

  const handleSend = async () => {
    if (!input.trim() || !profile?.id) return
    const userMsg = input.trim()
    setInput('')

    // Save user message
    const { data: savedUserMsg } = await supabase
      .from('ai_chat_history')
      .insert({ user_id: profile.id, role: 'user', content: userMsg })
      .select()
      .single()

    if (savedUserMsg) {
      setMessages(prev => [...prev, savedUserMsg as AiChatMessage])
    }
    scrollToBottom()

    // Generate response
    setThinking(true)
    setTimeout(async () => {
      const response = generateResponse(userMsg)
      const { data: savedAiMsg } = await supabase
        .from('ai_chat_history')
        .insert({ user_id: profile.id, role: 'assistant', content: response })
        .select()
        .single()

      if (savedAiMsg) {
        setMessages(prev => [...prev, savedAiMsg as AiChatMessage])
      }
      setThinking(false)
      scrollToBottom()
    }, 600 + Math.random() * 400)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const clearHistory = async () => {
    if (!confirm('Clear your AI chat history?')) return
    if (!profile?.id) return
    await supabase.from('ai_chat_history').delete().eq('user_id', profile.id)
    setMessages([])
  }

  const formatTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><Spinner size={32} /></div>

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 104px)', animation: 'fadeIn 0.3s ease-out' }}>
      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '12px 20px', background: 'var(--neutral-0)', borderBottom: '1px solid var(--neutral-200)',
        borderRadius: 'var(--radius-lg) var(--radius-lg) 0 0', flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: 'linear-gradient(135deg, var(--primary-500), var(--accent-500))',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Bot size={20} color="white" />
          </div>
          <div>
            <h2 style={{ fontSize: 17, fontWeight: 600, color: 'var(--neutral-800)' }}>AI with Me</h2>
            <p style={{ fontSize: 12, color: 'var(--neutral-500)' }}>Solar EPC BOQ assistant · History kept for 2 days</p>
          </div>
        </div>
        {messages.length > 0 && (
          <button onClick={clearHistory} style={{
            padding: '6px 12px', borderRadius: 'var(--radius-sm)', fontSize: 13,
            color: 'var(--neutral-500)', display: 'flex', alignItems: 'center', gap: 6, transition: 'all 0.15s',
          }} onMouseEnter={e => { e.currentTarget.style.background = 'var(--neutral-100)'; e.currentTarget.style.color = 'var(--error-500)' }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--neutral-500)' }}>
            <Trash2 size={14} /> Clear
          </button>
        )}
      </div>

      {/* Messages */}
      <div style={{
        flex: 1, overflowY: 'auto', padding: '20px', background: 'var(--neutral-50)',
        display: 'flex', flexDirection: 'column', gap: 16,
      }}>
        {messages.length === 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, color: 'var(--neutral-400)' }}>
            <Bot size={48} />
            <p style={{ marginTop: 16, fontSize: 16, fontWeight: 500, color: 'var(--neutral-500)' }}>Ask me anything about Solar EPC BOQ</p>
            <p style={{ fontSize: 13, marginTop: 4 }}>Your conversation history is saved for 2 days</p>
          </div>
        ) : (
          messages.map(msg => (
            <div key={msg.id} style={{
              display: 'flex', gap: 12, maxWidth: '80%',
              alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
              flexDirection: msg.role === 'user' ? 'row-reverse' : 'row',
            }}>
              <div style={{
                width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: msg.role === 'user' ? 'var(--primary-600)' : 'linear-gradient(135deg, var(--primary-500), var(--accent-500))',
                color: 'white',
              }}>
                {msg.role === 'user' ? <UserIcon size={18} /> : <Bot size={18} />}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2, alignItems: msg.role === 'user' ? 'flex-end' : 'flex-start' }}>
                <div style={{
                  padding: '12px 16px', borderRadius: 12,
                  background: msg.role === 'user' ? 'var(--primary-600)' : 'var(--neutral-0)',
                  color: msg.role === 'user' ? 'white' : 'var(--neutral-800)',
                  border: msg.role === 'user' ? 'none' : '1px solid var(--neutral-200)',
                  fontSize: 14, lineHeight: 1.6, whiteSpace: 'pre-wrap', wordBreak: 'break-word',
                  boxShadow: 'var(--shadow-sm)',
                }}>
                  {formatAiContent(msg.content)}
                </div>
                <span style={{ fontSize: 11, color: 'var(--neutral-400)' }}>{formatTime(msg.created_at)}</span>
              </div>
            </div>
          ))
        )}
        {thinking && (
          <div style={{ display: 'flex', gap: 12, maxWidth: '80%', alignSelf: 'flex-start' }}>
            <div style={{
              width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: 'linear-gradient(135deg, var(--primary-500), var(--accent-500))', color: 'white',
            }}>
              <Bot size={18} />
            </div>
            <div style={{
              padding: '12px 16px', borderRadius: 12, background: 'var(--neutral-0)',
              border: '1px solid var(--neutral-200)', display: 'flex', gap: 4,
            }}>
              {[0, 1, 2].map(i => (
                <div key={i} style={{
                  width: 8, height: 8, borderRadius: '50%', background: 'var(--neutral-400)',
                  animation: `pulse 1.4s ease-in-out ${i * 0.2}s infinite`,
                }} />
              ))}
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div style={{
        padding: '12px 20px', background: 'var(--neutral-0)', borderTop: '1px solid var(--neutral-200)',
        borderRadius: '0 0 var(--radius-lg) var(--radius-lg)', flexShrink: 0,
        display: 'flex', gap: 10, alignItems: 'flex-end',
      }}>
        <textarea
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask about BOQ, solar components, pricing..."
          rows={1}
          style={{
            flex: 1, padding: '10px 14px', border: '1px solid var(--neutral-300)',
            borderRadius: 'var(--radius)', fontSize: 14, outline: 'none', resize: 'none',
            minHeight: 42, maxHeight: 120, fontFamily: 'inherit', lineHeight: 1.5,
          }}
        />
        <button
          onClick={handleSend}
          disabled={!input.trim() || thinking}
          style={{
            width: 42, height: 42, borderRadius: 'var(--radius)',
            background: input.trim() && !thinking ? 'var(--primary-600)' : 'var(--neutral-200)',
            color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center',
            transition: 'background 0.15s', cursor: input.trim() && !thinking ? 'pointer' : 'not-allowed',
            flexShrink: 0,
          }}
        >
          <Send size={18} />
        </button>
      </div>
    </div>
  )
}

function formatAiContent(content: string) {
  // Simple markdown: bold **text** and bullet points
  const lines = content.split('\n')
  return lines.map((line, i) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g)
    const formatted = parts.map((part, j) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={j}>{part.slice(2, -2)}</strong>
      }
      return <span key={j}>{part}</span>
    })
    return <div key={i}>{formatted}{i < lines.length - 1 && <br />}</div>
  })
}
