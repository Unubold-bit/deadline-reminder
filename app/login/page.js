'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function LoginPage() {
  const router = useRouter()
  const supabase = createClient()

  const [mode, setMode] = useState('login') // 'login' эсвэл 'signup'
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    if (mode === 'signup') {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { name } },
      })
      if (error) {
        setMessage(error.message)
      } else if (!data.session) {
        setMessage('Имэйлээ шалгаж баталгаажуулна уу.')
      } else {
        router.push('/')
        router.refresh()
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) {
        setMessage(error.message)
      } else {
        router.push('/')
        router.refresh()
      }
    }
    setLoading(false)
  }

  return (
    <main style={{ maxWidth: 360, margin: '40px auto', padding: 16 }}>
      <h1>{mode === 'login' ? 'Нэвтрэх' : 'Бүртгүүлэх'}</h1>

      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 12 }}>
        {mode === 'signup' && (
          <input
            placeholder="Нэр"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        )}
        <input
          type="email"
          placeholder="Имэйл"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="Нууц үг (6+ тэмдэгт)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={6}
          required
        />
        <button type="submit" disabled={loading}>
          {loading ? '...' : mode === 'login' ? 'Нэвтрэх' : 'Бүртгүүлэх'}
        </button>
      </form>

      {message && <p style={{ color: 'crimson' }}>{message}</p>}

      <button
        type="button"
        onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setMessage('') }}
        style={{ marginTop: 12 }}
      >
        {mode === 'login' ? 'Бүртгэл байхгүй юу? Бүртгүүлэх' : 'Бүртгэлтэй юу? Нэвтрэх'}
      </button>
    </main>
  )
}