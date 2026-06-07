import { useState, useRef } from 'react'
import api from '../api/client'

export default function TextFallback({ chatLog, setChatLog }) {
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [resumeSummary] = useState(sessionStorage.getItem('resumeSummary') || '')
  const endRef = useRef()

  const sendMessage = async () => {
    const text = input.trim()
    if (!text || loading) return

    const userMsg = { role: 'user', content: text }
    setChatLog(prev => [...prev, userMsg])
    setInput('')
    setLoading(true)

    try {
      const { data } = await api.post('/interviews/text-turn', {
        text,
        resumeSummary,
      })
      const assistantMsg = { role: 'assistant', content: data.response }
      setChatLog(prev => [...prev, assistantMsg])
    } catch (err) {
      setChatLog(prev => [...prev, { role: 'assistant', content: 'Sorry, I encountered an error. Please try again.' }])
    } finally {
      setLoading(false)
      setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), 100)
    }
  }

  return (
    <div className="mt-6 glass rounded-2xl overflow-hidden">
      <div className="border-b border-white/8 px-4 py-3 flex items-center gap-2">
        <div className="w-2 h-2 rounded-full bg-emerald-400" />
        <span className="text-white/60 text-sm font-medium">Text Interview Mode</span>
      </div>

      <div className="h-64 overflow-y-auto p-4 space-y-3">
        {chatLog.length === 0 && (
          <p className="text-white/30 text-sm text-center py-8">
            Type your response below to start the interview
          </p>
        )}
        {chatLog.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm fade-in ${
              msg.role === 'user'
                ? 'gradient-bg text-white rounded-br-sm'
                : 'glass text-white/80 rounded-bl-sm'
            }`}>
              {msg.content}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="glass rounded-2xl rounded-bl-sm px-4 py-3">
              <div className="flex gap-1">
                {[0, 1, 2].map(i => (
                  <div key={i} className="w-1.5 h-1.5 rounded-full bg-white/40" style={{ animation: `wave 1s ease-in-out ${i * 0.15}s infinite` }} />
                ))}
              </div>
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <div className="border-t border-white/8 p-4 flex gap-3">
        <input
          id="text-fallback-input"
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && sendMessage()}
          placeholder="Type your answer..."
          disabled={loading}
          className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/20 focus:outline-none focus:border-violet-500 transition-all"
        />
        <button
          id="text-fallback-send"
          onClick={sendMessage}
          disabled={loading || !input.trim()}
          className="gradient-bg text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:opacity-90 disabled:opacity-40 transition-all flex items-center gap-2"
        >
          Send
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
          </svg>
        </button>
      </div>
    </div>
  )
}