import { useEffect, useState, useRef, useCallback } from 'react'
import { supabase, type TeamChatMessage, type Profile, type ChatNotification } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { Avatar, Spinner, toast } from '../components/ui'
import { Send, Reply, AtSign, Bell } from 'lucide-react'

export default function TeamChat() {
  const { profile } = useAuth()
  const [messages, setMessages] = useState<(TeamChatMessage & { sender?: Profile })[]>([])
  const [teamMembers, setTeamMembers] = useState<Profile[]>([])
  const [loading, setLoading] = useState(true)
  const [input, setInput] = useState('')
  const [replyTo, setReplyTo] = useState<TeamChatMessage | null>(null)
  const [unreadNotifs, setUnreadNotifs] = useState<ChatNotification[]>([])
  const [showMentionList, setShowMentionList] = useState(false)
  const [mentionQuery, setMentionQuery] = useState('')
  const [mentionStart, setMentionStart] = useState(0)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  const loadMessages = useCallback(async () => {
    const { data } = await supabase
      .from('team_chat_messages')
      .select('*, sender:profiles!sender_id(*)')
      .order('created_at', { ascending: true })
      .limit(200)
    setMessages((data as any) || [])
    setLoading(false)
    setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100)
  }, [])

  const loadTeamMembers = useCallback(async () => {
    const { data } = await supabase.from('profiles').select('*').eq('is_active', true).order('full_name')
    setTeamMembers((data as Profile[]) || [])
  }, [])

  const loadNotifications = useCallback(async () => {
    if (!profile?.id) return
    const { data } = await supabase
      .from('chat_notifications')
      .select('*, sender:profiles!sender_id(*), message:team_chat_messages(*)')
      .eq('recipient_id', profile.id)
      .eq('is_read', false)
      .order('created_at', { ascending: false })
    setUnreadNotifs((data as any) || [])
  }, [profile?.id])

  useEffect(() => {
    loadMessages()
    loadTeamMembers()
    loadNotifications()

    // Cleanup old messages on load
    supabase.rpc('cleanup_old_chat').then(({ error }) => {
      if (error) console.error('Cleanup failed:', error)
    })

    // Realtime subscription
    const channel = supabase
      .channel('team_chat')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'team_chat_messages' },
        (payload) => {
          const newMsg = payload.new as TeamChatMessage
          // Fetch sender info
          supabase.from('profiles').select('*').eq('id', newMsg.sender_id).maybeSingle().then(({ data }) => {
            setMessages(prev => [...prev, { ...newMsg, sender: data as Profile }])
            setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 50)
          })
        }
      )
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_notifications' },
        (payload) => {
          const notif = payload.new as ChatNotification
          if (notif.recipient_id === profile?.id) {
            loadNotifications()
            // Show toast for mention
            supabase.from('profiles').select('*').eq('id', notif.sender_id).maybeSingle().then(({ data }) => {
              if (data) toast(`${(data as Profile).full_name} mentioned you in team chat`, 'info')
            })
          }
        }
      )
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'team_chat_messages' },
        () => { loadMessages() }
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [loadMessages, loadTeamMembers, loadNotifications, profile?.id])

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value
    setInput(val)

    // Detect @mention
    const cursorPos = e.target.selectionStart
    const textBeforeCursor = val.slice(0, cursorPos)
    const atMatch = textBeforeCursor.match(/@(\w*)$/)
    if (atMatch) {
      setShowMentionList(true)
      setMentionQuery(atMatch[1])
      setMentionStart(cursorPos - atMatch[0].length)
    } else {
      setShowMentionList(false)
    }
  }

  const insertMention = (member: Profile) => {
    const before = input.slice(0, mentionStart)
    const after = input.slice(mentionStart + mentionQuery.length + 1)
    const newInput = `${before}@${member.username} ${after}`
    setInput(newInput)
    setShowMentionList(false)
    inputRef.current?.focus()
    setTimeout(() => {
      if (inputRef.current) {
        const pos = before.length + member.username.length + 2
        inputRef.current.setSelectionRange(pos, pos)
      }
    }, 0)
  }

  const getMentionedUserIds = (text: string): string[] => {
    const mentions = text.match(/@(\w+)/g) || []
    const usernames = mentions.map(m => m.slice(1))
    return teamMembers
      .filter(m => usernames.includes(m.username))
      .map(m => m.id)
  }

  const handleSend = async () => {
    if (!input.trim() || !profile?.id) return
    const mentionedIds = getMentionedUserIds(input)

    const { data: msgData, error } = await supabase
      .from('team_chat_messages')
      .insert({
        sender_id: profile.id,
        content: input.trim(),
        mentioned_users: mentionedIds,
        reply_to_id: replyTo?.id || null,
      })
      .select()
      .single()

    if (error) { toast(error.message, 'error'); return }

    // Create notifications for mentioned users
    if (mentionedIds.length > 0 && msgData) {
      const notifs = mentionedIds.map(uid => ({
        recipient_id: uid,
        sender_id: profile.id,
        message_id: msgData.id,
        type: 'mention' as const,
        is_read: false,
      }))
      await supabase.from('chat_notifications').insert(notifs)
    }

    setInput('')
    setReplyTo(null)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const markAllRead = async () => {
    if (unreadNotifs.length === 0) return
    const ids = unreadNotifs.map(n => n.id)
    await supabase.from('chat_notifications').update({ is_read: true }).in('id', ids)
    setUnreadNotifs([])
  }

  const formatTime = (dateStr: string) => {
    const d = new Date(dateStr)
    const today = new Date()
    if (d.toDateString() === today.toDateString()) {
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  const filteredMembers = teamMembers.filter(m =>
    m.username.toLowerCase().includes(mentionQuery.toLowerCase()) ||
    m.full_name.toLowerCase().includes(mentionQuery.toLowerCase())
  )

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><Spinner size={32} /></div>

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 104px)', animation: 'fadeIn 0.3s ease-out' }}>
      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '12px 20px', background: 'var(--neutral-0)', borderBottom: '1px solid var(--neutral-200)',
        borderRadius: 'var(--radius-lg) var(--radius-lg) 0 0', flexShrink: 0,
      }}>
        <div>
          <h2 style={{ fontSize: 17, fontWeight: 600, color: 'var(--neutral-800)' }}>Chat with Team</h2>
          <p style={{ fontSize: 12, color: 'var(--neutral-500)' }}>
            {teamMembers.length} members · Messages auto-delete after 7 days · Use @username to mention
          </p>
        </div>
        {unreadNotifs.length > 0 && (
          <button onClick={markAllRead} style={{
            display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px',
            borderRadius: 999, background: 'var(--error-100)', color: 'var(--error-600)',
            fontSize: 13, fontWeight: 600,
          }}>
            <Bell size={14} /> {unreadNotifs.length} new mention{unreadNotifs.length > 1 ? 's' : ''}
          </button>
        )}
      </div>

      {/* Messages */}
      <div style={{
        flex: 1, overflowY: 'auto', padding: '16px 20px', background: 'var(--neutral-50)',
        display: 'flex', flexDirection: 'column', gap: 12,
      }}>
        {messages.length === 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, color: 'var(--neutral-400)' }}>
            <AtSign size={36} />
            <p style={{ marginTop: 12, fontSize: 15, fontWeight: 500 }}>No messages yet</p>
            <p style={{ fontSize: 13 }}>Start the conversation with your team!</p>
          </div>
        ) : (
          messages.map(msg => {
            const isOwn = msg.sender_id === profile?.id
            const isMentioned = msg.mentioned_users?.includes(profile?.id || '')
            return (
              <div key={msg.id} style={{
                display: 'flex', gap: 10, maxWidth: '75%', alignSelf: isOwn ? 'flex-end' : 'flex-start',
                flexDirection: isOwn ? 'row-reverse' : 'row',
              }}>
                <Avatar name={msg.sender?.full_name || 'User'} color={msg.sender?.avatar_color} size={32} />
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2, alignItems: isOwn ? 'flex-end' : 'flex-start' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--neutral-500)' }}>
                    <span style={{ fontWeight: 600, color: 'var(--neutral-700)' }}>{isOwn ? 'You' : msg.sender?.full_name}</span>
                    <span>{formatTime(msg.created_at)}</span>
                  </div>
                  {msg.reply_to_id && (
                    <div style={{ fontSize: 12, color: 'var(--neutral-400)', fontStyle: 'italic', padding: '2px 8px', borderLeft: '2px solid var(--neutral-300)' }}>
                      Replying to a message
                    </div>
                  )}
                  <div
                    style={{
                      padding: '10px 14px', borderRadius: 12,
                      background: isMentioned ? 'var(--warning-50)' : isOwn ? 'var(--primary-600)' : 'var(--neutral-0)',
                      color: isMentioned ? 'var(--neutral-800)' : isOwn ? 'white' : 'var(--neutral-800)',
                      border: isMentioned ? '1px solid var(--warning-500)' : isOwn ? 'none' : '1px solid var(--neutral-200)',
                      fontSize: 14, lineHeight: 1.5, wordBreak: 'break-word',
                      boxShadow: 'var(--shadow-sm)',
                    }}
                  >
                    {renderContentWithMentions(msg.content, teamMembers)}
                  </div>
                  <button
                    onClick={() => setReplyTo(msg)}
                    style={{ fontSize: 11, color: 'var(--neutral-400)', padding: '2px 4px', display: 'flex', alignItems: 'center', gap: 3 }}
                  >
                    <Reply size={11} /> Reply
                  </button>
                </div>
              </div>
            )
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Reply preview */}
      {replyTo && (
        <div style={{
          padding: '8px 20px', background: 'var(--neutral-100)', borderBottom: '1px solid var(--neutral-200)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 13,
        }}>
          <span style={{ color: 'var(--neutral-600)' }}>
            Replying to: <strong>{replyTo.content.slice(0, 50)}{replyTo.content.length > 50 ? '...' : ''}</strong>
          </span>
          <button onClick={() => setReplyTo(null)} style={{ color: 'var(--neutral-400)' }}>✕</button>
        </div>
      )}

      {/* Mention suggestions */}
      {showMentionList && filteredMembers.length > 0 && (
        <div style={{
          position: 'absolute', bottom: 80, left: 20, right: 20, maxWidth: 320,
          background: 'var(--neutral-0)', border: '1px solid var(--neutral-200)',
          borderRadius: 'var(--radius)', boxShadow: 'var(--shadow-lg)', zIndex: 10,
          maxHeight: 200, overflowY: 'auto',
        }}>
          {filteredMembers.map(m => (
            <button
              key={m.id}
              onClick={() => insertMention(m)}
              style={{
                width: '100%', display: 'flex', alignItems: 'center', gap: 10,
                padding: '8px 12px', transition: 'background 0.1s', borderBottom: '1px solid var(--neutral-100)',
              }}
              onMouseEnter={e => e.currentTarget.style.background = 'var(--neutral-50)'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
            >
              <Avatar name={m.full_name} color={m.avatar_color} size={28} />
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--neutral-800)' }}>{m.full_name}</div>
                <div style={{ fontSize: 12, color: 'var(--neutral-500)' }}>@{m.username}</div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div style={{
        padding: '12px 20px', background: 'var(--neutral-0)', borderTop: '1px solid var(--neutral-200)',
        borderRadius: '0 0 var(--radius-lg) var(--radius-lg)', flexShrink: 0,
        display: 'flex', gap: 10, alignItems: 'flex-end', position: 'relative',
      }}>
        <textarea
          ref={inputRef}
          value={input}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          placeholder="Type a message... Use @ to mention someone"
          rows={1}
          style={{
            flex: 1, padding: '10px 14px', border: '1px solid var(--neutral-300)',
            borderRadius: 'var(--radius)', fontSize: 14, outline: 'none', resize: 'none',
            minHeight: 42, maxHeight: 120, fontFamily: 'inherit', lineHeight: 1.5,
          }}
        />
        <button
          onClick={handleSend}
          disabled={!input.trim()}
          style={{
            width: 42, height: 42, borderRadius: 'var(--radius)',
            background: input.trim() ? 'var(--primary-600)' : 'var(--neutral-200)',
            color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center',
            transition: 'background 0.15s', cursor: input.trim() ? 'pointer' : 'not-allowed',
            flexShrink: 0,
          }}
        >
          <Send size={18} />
        </button>
      </div>
    </div>
  )
}

function renderContentWithMentions(content: string, members: Profile[]) {
  const parts = content.split(/(@\w+)/g)
  return parts.map((part, i) => {
    if (part.startsWith('@')) {
      const username = part.slice(1)
      const member = members.find(m => m.username === username)
      if (member) {
        return <span key={i} style={{ background: 'rgba(245,158,11,0.2)', color: 'var(--warning-600)', fontWeight: 600, padding: '0 4px', borderRadius: 4 }}>{part}</span>
      }
    }
    return <span key={i}>{part}</span>
  })
}
