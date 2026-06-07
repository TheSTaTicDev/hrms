import { useEffect, useRef, useState, useCallback } from 'react'
import { HubConnectionBuilder, LogLevel } from '@microsoft/signalr'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import TextFallback from '../components/TextFallback'
import api from '../api/client'

const STATUS = {
  idle: { label: 'Ready to begin', icon: '○', color: 'text-white/30', bg: 'bg-white/5' },
  connecting: { label: 'Connecting...', icon: '⟳', color: 'text-blue-400', bg: 'bg-blue-500/10' },
  listening: { label: 'Listening... (click Done when finished)', icon: '●', color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
  processing: { label: 'AI is thinking...', icon: '◎', color: 'text-amber-400', bg: 'bg-amber-500/10' },
  speaking: { label: 'AI is speaking...', icon: '▶', color: 'text-violet-400', bg: 'bg-violet-500/10' },
  ended: { label: 'Interview complete', icon: '✓', color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
  error: { label: 'Connection error', icon: '!', color: 'text-red-400', bg: 'bg-red-500/10' },
}

export default function ScreeningRoom() {
  const { token, clearAuth } = useAuthStore()
  const nav = useNavigate()

  const connRef = useRef(null)
  const recorderRef = useRef(null)
  const streamRef = useRef(null)
  const audioContextRef = useRef(null)
  const vadFrameRef = useRef(null)
  const silenceStartRef = useRef(0)
  const isSpeakingRef = useRef(false)
  const audioQueueRef = useRef([])
  const playingRef = useRef(false)
  const pendingTranscriptRef = useRef(null)

  const [status, setStatus] = useState('idle')
  const statusRef = useRef('idle')
  useEffect(() => { statusRef.current = status }, [status])

  const [textMode, setTextMode] = useState(false)
  const [chatLog, setChatLog] = useState([])
  const [connected, setConnected] = useState(false)
  const [questionCount, setQuestionCount] = useState(0)
  const [transcript, setTranscript] = useState(null)

  const [profileSaved, setProfileSaved] = useState(false)
  const [profileSaving, setProfileSaving] = useState(false)
  const [profileError, setProfileError] = useState('')
  const [candidateInfo, setCandidateInfo] = useState({
    name: sessionStorage.getItem('candidateName') || '',
    email: sessionStorage.getItem('candidateEmail') || '',
    phone: sessionStorage.getItem('candidatePhone') || '',
  })

  useEffect(() => {
    if (candidateInfo.name && candidateInfo.phone) {
      setProfileSaved(true)
    }
  }, [])

  const playNextRef = useRef(null)
  playNextRef.current = () => {
    if (audioQueueRef.current.length === 0) {
      playingRef.current = false
      if (statusRef.current === 'ended' && pendingTranscriptRef.current) {
        try { setTranscript(JSON.parse(pendingTranscriptRef.current)) } catch { }
      } else if (statusRef.current !== 'ended') {
        setStatus('idle')
        setTimeout(() => {
          if (statusRef.current !== 'ended' && !textModeRef.current) {
            startInterviewRef.current?.()
          }
        }, 500)
      }
      return
    }
    playingRef.current = true
    const url = audioQueueRef.current.shift()
    const audio = new Audio(url)
    audio.onended = () => { URL.revokeObjectURL(url); playNextRef.current() }
    audio.onerror = () => { URL.revokeObjectURL(url); playNextRef.current() }
    audio.play().catch(() => playNextRef.current())
  }
  
  const textModeRef = useRef(textMode)
  useEffect(() => { textModeRef.current = textMode }, [textMode])

  useEffect(() => {
    if (!token) { nav('/login'); return }

    const candidateName = sessionStorage.getItem('candidateName') || ''
    const candidatePhone = sessionStorage.getItem('candidatePhone') || ''
    const candidateEmail = sessionStorage.getItem('candidateEmail') || ''

    const conn = new HubConnectionBuilder()
      .withUrl(
        `http://localhost:5000/hubs/interview?candidateName=${encodeURIComponent(candidateName)}&candidatePhone=${encodeURIComponent(candidatePhone)}&candidateEmail=${encodeURIComponent(candidateEmail)}`,
        { accessTokenFactory: () => sessionStorage.getItem("token") }
      )
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Warning)
      .build()

    function base64ToUint8Array(base64) {
      const binary = atob(base64)
      const bytes = new Uint8Array(binary.length)
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i)
      }
      return bytes
    }

    conn.on('ReceiveAudioChunk', (base64Audio) => {
      console.log("Received base64 audio:", base64Audio.length)
      const audioBytes = base64ToUint8Array(base64Audio)
      const blob = new Blob([audioBytes], { type: 'audio/wav' })
      const url = URL.createObjectURL(blob)
      audioQueueRef.current.push(url)
      if (!playingRef.current) { playNextRef.current() }
      setQuestionCount(c => c + 1)
      setStatus('speaking')
    })

    conn.on('InterviewEnded', (transcriptJson) => {
      setStatus('ended')
      pendingTranscriptRef.current = transcriptJson
      if (audioQueueRef.current.length === 0 && !playingRef.current) {
        try { setTranscript(JSON.parse(transcriptJson)) } catch { }
      }
    })

    conn.start()
      .then(() => { setConnected(true); setStatus('idle'); console.log('SignalR connected') })
      .catch(err => { console.error('SignalR error:', err); setStatus('error') })

    connRef.current = conn

    return () => {
      conn.stop()
      if (recorderRef.current?.state === 'recording') {
        recorderRef.current.stop()
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop())
      }
      if (vadFrameRef.current) cancelAnimationFrame(vadFrameRef.current)
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close().catch(() => {})
      }
    }
  }, [token, nav, profileSaved])
  const handleSaveProfile = async (e) => {
    e.preventDefault()
    if (!candidateInfo.name.trim()) {
      setProfileError('Full name is required.')
      return
    }
    setProfileSaving(true)
    setProfileError('')
    try {
      await api.put('/candidate/profile', {
        name: candidateInfo.name.trim(),
        phone: candidateInfo.phone.trim(),
        email: candidateInfo.email.trim(),
      })
      sessionStorage.setItem('candidateName', candidateInfo.name.trim())
      sessionStorage.setItem('candidatePhone', candidateInfo.phone.trim())
      sessionStorage.setItem('candidateEmail', candidateInfo.email.trim())
      setProfileSaved(true)
    } catch (err) {
      setProfileError('Failed to save profile: ' + (err.response?.data?.message || err.message))
    } finally {
      setProfileSaving(false)
    }
  }

  const stopVAD = () => {
  }

  const startInterview = async () => {
    if (!connected) { alert('Not connected to server yet. Please wait.'); return }
    try {
      if (!streamRef.current) {
        streamRef.current = await navigator.mediaDevices.getUserMedia({
          audio: { sampleRate: 16000, channelCount: 1, echoCancellation: true, noiseSuppression: true }
        })
      }
      const stream = streamRef.current

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : 'audio/webm'

      const recorder = new MediaRecorder(stream, { mimeType })
      const chunks = []

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) { chunks.push(e.data) }
      }

      recorder.onstart = () => { console.log("Recorder started") }

      recorder.onstop = async () => {
        stopVAD()
        setStatus('processing')
        const blob = new Blob(chunks, { type: recorder.mimeType })
        const buf = await blob.arrayBuffer()
        const bytes = Array.from(new Uint8Array(buf))
        await connRef.current.invoke("SendAudioChunk", bytes)
        await connRef.current.invoke("SendAudioChunk", [])
        chunks.length = 0
      }

      recorder.start()
      recorderRef.current = recorder
      setStatus('listening')

    } catch (err) {
      if (err.name === 'NotAllowedError') {
        alert('Microphone access denied. Please allow microphone access and try again.')
      } else {
        alert('Could not access microphone: ' + err.message)
      }
    }
  }

  const startInterviewRef = useRef(startInterview)
  useEffect(() => { startInterviewRef.current = startInterview }, [startInterview])

  const handleLogout = () => { clearAuth(); nav('/login') }

  const st = STATUS[status] || STATUS.idle

  return (
    <div className="min-h-screen">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-violet-600/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl" />
      </div>

      <nav className="relative z-10 border-b border-white/8 glass">
        <div className="max-w-3xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl gradient-bg flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
              </svg>
            </div>
            <div>
              <h1 className="text-white font-semibold leading-tight">AI Interview Room</h1>
              <p className="text-white/40 text-xs">Candidate Screening</p>
            </div>
          </div>
          <button onClick={handleLogout} className="text-white/40 hover:text-white/80 text-sm transition-colors">
            Sign out
          </button>
        </div>
      </nav>

      <div className="relative z-10 max-w-3xl mx-auto px-6 py-8">

        {!profileSaved && (
          <div className="glass rounded-3xl p-8 slide-up mb-6">
            <div className="text-center mb-8">
              <div className="w-16 h-16 rounded-2xl gradient-bg flex items-center justify-center mx-auto mb-4 shadow-lg shadow-violet-500/30">
                <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <h2 className="text-white text-2xl font-bold mb-1">Before We Begin</h2>
              <p className="text-white/40 text-sm">Please fill in your details so we can save your interview results.</p>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label className="block text-white/60 text-xs font-semibold uppercase tracking-wider mb-2">
                  Full Name <span className="text-violet-400">*</span>
                </label>
                <input
                  id="candidate-name"
                  type="text"
                  required
                  value={candidateInfo.name}
                  onChange={e => setCandidateInfo(p => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Aman Jain"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-white/20 focus:outline-none focus:border-violet-500 transition-all"
                />
              </div>

              <div>
                <label className="block text-white/60 text-xs font-semibold uppercase tracking-wider mb-2">
                  Email Address
                </label>
                <input
                  id="candidate-email"
                  type="email"
                  value={candidateInfo.email}
                  onChange={e => setCandidateInfo(p => ({ ...p, email: e.target.value }))}
                  placeholder="e.g. aman@example.com"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-white/20 focus:outline-none focus:border-violet-500 transition-all"
                />
              </div>

              <div>
                <label className="block text-white/60 text-xs font-semibold uppercase tracking-wider mb-2">
                  Contact Number
                </label>
                <input
                  id="candidate-phone"
                  type="tel"
                  value={candidateInfo.phone}
                  onChange={e => setCandidateInfo(p => ({ ...p, phone: e.target.value }))}
                  placeholder="e.g. +91 9876543210"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-white/20 focus:outline-none focus:border-violet-500 transition-all"
                />
              </div>

              {profileError && (
                <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-red-400 text-sm">
                  {profileError}
                </div>
              )}

              <button
                id="save-profile-btn"
                type="submit"
                disabled={profileSaving}
                className="w-full gradient-bg text-white py-3.5 rounded-2xl font-semibold hover:opacity-90 active:scale-95 transition-all shadow-lg shadow-violet-500/20 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {profileSaving ? (
                  <>
                    <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Saving...
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    Continue to Interview
                  </>
                )}
              </button>
            </form>
          </div>
        )}

        {profileSaved && (
          <>
            <div className="glass rounded-2xl px-5 py-3 mb-4 flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg gradient-bg flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                {(candidateInfo.name || '?')[0].toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white text-sm font-semibold truncate">{candidateInfo.name}</p>
                <div className="flex items-center gap-3">
                  {candidateInfo.email && <span className="text-white/40 text-xs truncate">{candidateInfo.email}</span>}
                  {candidateInfo.phone && <span className="text-white/40 text-xs">📞 {candidateInfo.phone}</span>}
                </div>
              </div>
              <button
                onClick={() => setProfileSaved(false)}
                className="text-white/30 hover:text-white/60 text-xs transition-colors flex-shrink-0"
              >
                Edit
              </button>
            </div>

            {!transcript ? (
              <div className="glass rounded-3xl p-8 text-center">
                <div className="relative inline-flex mb-8">
                  <div className={`w-32 h-32 rounded-full gradient-bg flex items-center justify-center shadow-2xl shadow-violet-500/30 relative z-10 ${status === 'listening' ? 'ring-4 ring-emerald-400/50 ring-offset-4 ring-offset-transparent' : ''}`}>
                    {status === 'speaking' ? (
                      <div className="wave-bars flex items-center justify-center">
                        <span /><span /><span /><span /><span />
                      </div>
                    ) : status === 'processing' ? (
                      <svg className="animate-spin w-10 h-10 text-white" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                    ) : (
                      <svg className="w-12 h-12 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17H4a2 2 0 01-2-2V5a2 2 0 012-2h16a2 2 0 012 2v10a2 2 0 01-2 2h-1" />
                      </svg>
                    )}
                  </div>
                  {status === 'listening' && (
                    <div className="absolute inset-0 rounded-full pulse-ring bg-emerald-400/30" />
                  )}
                </div>

                <h2 className="text-white text-2xl font-bold mb-2">AI Technical Interviewer</h2>
                <p className="text-white/40 text-sm mb-6">
                  {questionCount > 0 ? `Question ${questionCount} of 5` : 'Ready to start your AI-powered interview'}
                </p>

                <div className={`inline-flex items-center gap-2 ${st.bg} rounded-full px-5 py-2.5 mb-8`}>
                  <span className={`text-base ${st.color} ${status === 'listening' ? 'animate-pulse' : ''}`}>{st.icon}</span>
                  <span className={`text-sm font-medium ${st.color}`}>{st.label}</span>
                </div>

                {!textMode && status !== 'ended' && (
                  <div className="flex flex-col sm:flex-row gap-3 justify-center mb-6">
                    {status === 'idle' && questionCount === 0 && (
                      <button
                        id="start-interview-btn"
                        onClick={() => {
                          setStatus('processing')
                          connRef.current.invoke('BeginInterview')
                        }}
                        disabled={!connected}
                        className="flex items-center justify-center gap-2 gradient-bg text-white px-8 py-3.5 rounded-2xl font-semibold hover:opacity-90 active:scale-95 transition-all shadow-lg shadow-violet-500/20 disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                        </svg>
                        Start Interview
                      </button>
                    )}
                    {status === 'listening' && (
                      <button
                        id="stop-interview-btn"
                        onClick={() => {
                          if (recorderRef.current?.state === 'recording') {
                            recorderRef.current.stop()
                          }
                        }}
                        className="flex items-center justify-center gap-2 bg-emerald-500/80 hover:bg-emerald-500 text-white px-8 py-3.5 rounded-2xl font-semibold active:scale-95 transition-all shadow-lg shadow-emerald-500/20"
                      >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        Done Speaking
                      </button>
                    )}
                  </div>
                )}

                <button
                  id="toggle-mode-btn"
                  onClick={() => setTextMode(m => !m)}
                  className="text-white/30 hover:text-white/60 text-xs underline transition-colors"
                >
                  Switch to {textMode ? 'voice' : 'text'} mode
                </button>

                {textMode && <TextFallback chatLog={chatLog} setChatLog={setChatLog} />}
              </div>
            ) : (
              <div className="glass rounded-3xl p-8 text-center slide-up">
                <div className="w-20 h-20 rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center mx-auto mb-6">
                  <svg className="w-10 h-10 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <h2 className="text-white text-2xl font-bold mb-2">Interview Complete!</h2>
                <p className="text-white/40 text-sm mb-2">Thank you for completing the AI interview. Your responses have been recorded.</p>
                <p className="text-emerald-400/70 text-xs mb-8">✓ Transcript saved — a recruiter will review it shortly.</p>

                <div className="text-left">
                  <h3 className="text-white/60 text-xs font-semibold uppercase tracking-wider mb-4">Transcript</h3>
                  <div className="space-y-3 max-h-64 overflow-y-auto">
                    {transcript.map((msg, i) => (
                      <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${msg.role === 'user' ? 'gradient-bg text-white' : 'glass text-white/70'}`}>
                          <p className="text-[10px] font-semibold opacity-60 mb-1 uppercase">{msg.role === 'user' ? 'You' : 'AI Interviewer'}</p>
                          {msg.content}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  onClick={() => { setTranscript(null); setStatus('idle'); setQuestionCount(0) }}
                  className="mt-6 gradient-bg text-white px-6 py-3 rounded-xl text-sm font-semibold hover:opacity-90 transition-all"
                >
                  Start New Interview
                </button>
              </div>
            )}

            {!transcript && status === 'idle' && (
              <div className="mt-6 glass rounded-2xl p-6 slide-up">
                <h3 className="text-white/60 text-xs font-semibold uppercase tracking-wider mb-4">How it works</h3>
                <div className="space-y-3">
                  {[
                    { step: '1', text: 'Click "Start Interview" and allow microphone access' },
                    { step: '2', text: 'Speak your answer clearly. Click "Done Speaking" when you are finished.' },
                    { step: '3', text: 'Listen to the AI\'s response. It will immediately listen for your next answer' },
                    { step: '4', text: 'The interview will flow naturally until all 5 questions are complete' },
                  ].map(s => (
                    <div key={s.step} className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full gradient-bg flex items-center justify-center text-white text-xs font-bold flex-shrink-0 mt-0.5">{s.step}</div>
                      <p className="text-white/50 text-sm">{s.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}