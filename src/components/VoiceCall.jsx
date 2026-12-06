import { useEffect, useRef, useState } from 'react'
import { Mic, MicOff, Phone, PhoneOff } from 'lucide-react'
import { Button, Card } from './ui'
import { pollVoiceSignals, sendVoiceSignal } from '../lib/backend'

const rtcConfig = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] }

export default function VoiceCall({ roomId, role, patientName }) {
  const audioRef = useRef(null)
  const peerRef = useRef(null)
  const streamRef = useRef(null)
  const cursorRef = useRef(0)
  const pendingCandidatesRef = useRef([])
  const incomingOfferRef = useRef(null)
  const [status, setStatus] = useState('idle')
  const [incoming, setIncoming] = useState(false)
  const [muted, setMuted] = useState(false)
  const [error, setError] = useState('')

  const closePeer = () => {
    peerRef.current?.close()
    peerRef.current = null
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    pendingCandidatesRef.current = []
    incomingOfferRef.current = null
    setIncoming(false)
    setMuted(false)
    if (audioRef.current) audioRef.current.srcObject = null
    setStatus('idle')
  }

  const makePeer = async () => {
    const peer = new RTCPeerConnection(rtcConfig)
    peerRef.current = peer
    peer.onicecandidate = (event) => {
      if (event.candidate) sendVoiceSignal(roomId, role, { type: 'candidate', candidate: event.candidate }).catch(() => {})
    }
    peer.ontrack = (event) => {
      if (audioRef.current) {
        audioRef.current.srcObject = event.streams[0]
        audioRef.current.play().catch(() => {})
      }
    }
    peer.onconnectionstatechange = () => {
      if (peer.connectionState === 'connected') setStatus('connected')
      if (peer.connectionState === 'failed') setError('The call could not connect. Check your network and try again.')
      if (peer.connectionState === 'disconnected') setStatus('connecting')
    }
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    streamRef.current = stream
    stream.getTracks().forEach((track) => peer.addTrack(track, stream))
    return peer
  }

  const addPendingCandidates = async (peer) => {
    const candidates = pendingCandidatesRef.current.splice(0)
    for (const candidate of candidates) await peer.addIceCandidate(candidate).catch(() => {})
  }

  const startCall = async () => {
    setError('')
    setStatus('connecting')
    try {
      const peer = await makePeer()
      const offer = await peer.createOffer()
      await peer.setLocalDescription(offer)
      await sendVoiceSignal(roomId, role, { type: 'offer', description: offer })
    } catch (reason) {
      closePeer()
      setError(reason?.name === 'NotAllowedError' ? 'Allow microphone access to start the voice call.' : 'Could not start the voice call. Check microphone access and try again.')
    }
  }

  const acceptCall = async () => {
    const description = incomingOfferRef.current
    if (!description) return
    setError('')
    setStatus('connecting')
    try {
      const peer = await makePeer()
      await peer.setRemoteDescription(description)
      await addPendingCandidates(peer)
      const answer = await peer.createAnswer()
      await peer.setLocalDescription(answer)
      await sendVoiceSignal(roomId, role, { type: 'answer', description: answer })
      incomingOfferRef.current = null
      setIncoming(false)
    } catch (reason) {
      closePeer()
      setError(reason?.name === 'NotAllowedError' ? 'Allow microphone access to answer the voice call.' : 'Could not answer the voice call. Check microphone access and try again.')
    }
  }

  useEffect(() => {
    let active = true
    let timer
    const poll = async () => {
      try {
        const { messages = [] } = await pollVoiceSignals(roomId, role, cursorRef.current)
        for (const item of messages) {
          cursorRef.current = Math.max(cursorRef.current, item.id)
          const { type } = item.signal
          if (type === 'offer' && role === 'therapist' && !peerRef.current) {
            incomingOfferRef.current = item.signal.description
            setIncoming(true)
          } else if (type === 'answer' && role === 'patient' && peerRef.current) {
            await peerRef.current.setRemoteDescription(item.signal.description)
            await addPendingCandidates(peerRef.current)
          } else if (type === 'candidate') {
            const candidate = new RTCIceCandidate(item.signal.candidate)
            if (peerRef.current?.remoteDescription) await peerRef.current.addIceCandidate(candidate).catch(() => {})
            else pendingCandidatesRef.current.push(candidate)
          } else if (type === 'hangup') {
            closePeer()
          }
        }
      } catch {
        if (active) setError('Voice calling is unavailable because the clinic server could not be reached.')
      }
      if (active) timer = window.setTimeout(poll, 1000)
    }
    poll()
    return () => {
      active = false
      window.clearTimeout(timer)
      if (peerRef.current) sendVoiceSignal(roomId, role, { type: 'hangup' }).catch(() => {})
      peerRef.current?.close()
      streamRef.current?.getTracks().forEach((track) => track.stop())
    }
  }, [roomId, role])

  const hangUp = async () => {
    await sendVoiceSignal(roomId, role, { type: 'hangup' }).catch(() => {})
    closePeer()
  }

  const toggleMute = () => {
    const next = !muted
    streamRef.current?.getAudioTracks().forEach((track) => { track.enabled = !next })
    setMuted(next)
  }

  return (
    <Card className="p-4" aria-label="Therapist and patient voice call">
      <audio ref={audioRef} autoPlay playsInline />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="font-display font-bold">Voice call · {patientName}</div>
          <div className="text-xs text-mute">{status === 'connected' ? 'Connected' : incoming ? 'Patient is calling' : status === 'connecting' ? 'Connecting…' : role === 'patient' ? 'Call your therapist during this session' : 'Waiting for the patient to call'}</div>
        </div>
        <div className="flex gap-2">
          {status === 'idle' && role === 'patient' && <Button size="sm" variant="lime" icon={Phone} onClick={startCall}>Call therapist</Button>}
          {status === 'idle' && role === 'therapist' && incoming && <Button size="sm" variant="lime" icon={Phone} onClick={acceptCall}>Answer call</Button>}
          {status !== 'idle' && <>
            <Button size="sm" variant="ghost" icon={muted ? MicOff : Mic} onClick={toggleMute}>{muted ? 'Unmute' : 'Mute'}</Button>
            <Button size="sm" variant="danger" icon={PhoneOff} onClick={hangUp}>End call</Button>
          </>}
        </div>
      </div>
      {error && <p role="alert" className="mt-3 text-xs font-medium text-alert">{error}</p>}
    </Card>
  )
}
