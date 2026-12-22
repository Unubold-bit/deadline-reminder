'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import styles from './login.module.css'

export default function LoginPage() {
  const router = useRouter()

  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [message, setMessage] = useState('')
  const [isError, setIsError] = useState(false)
  const [loading, setLoading] = useState(false)

  const isLogin = mode === 'login'

  function changeMode(newMode) {
    setMode(newMode)
    setMessage('')
    setIsError(false)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setMessage('')
    setIsError(false)

    try {
      const supabase = createClient()

      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        })

        if (error) throw error

      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { name },
          },
        })

        if (error) throw error

        if (!data.session) {
          setMessage('Имэйлээ шалгаж баталгаажуулна уу.')
          return
        }
      }

      router.push('/')
      router.refresh()

    } catch (error) {
      setIsError(true)
      setMessage(error.message)

    } finally {
      setLoading(false)
    }
  }

  return (
    <main className={styles.container}>

      {/* Left side */}

      <section className={styles.brandPanel}>

        <div className={styles.brand}>
          <div className={styles.logo}>D</div>
          <span>Deadline Reminder</span>
        </div>

        <div className={styles.intro}>
          <h1>Цагаа удирд.<br />Зорилгодоо хүр.</h1>

          <p>
            Хичээл, даалгавар, шалгалтын хугацааг
            нэг дор удирдаарай.
          </p>

          <ul className={styles.features}>
            <li>✓ Хугацаагаа төлөвлөх</li>
            <li>✓ Автомат сануулга авах</li>
            <li>✓ Гүйцэтгэлээ хянах</li>
          </ul>
        </div>

        <footer className={styles.footer}>
          © 2026 Deadline Reminder
        </footer>

      </section>

      {/* Right side */}

      <section className={styles.formPanel}>

        <div className={styles.formWrapper}>

          <h2>
            {isLogin ? 'Тавтай морил!' : 'Бүртгэл үүсгэх'}
          </h2>

          <p className={styles.subtitle}>
            {isLogin
              ? 'Өөрийн бүртгэлээр нэвтэрнэ үү.'
              : 'Мэдээллээ оруулж бүртгүүлнэ үү.'}
          </p>

          <div className={styles.tabs}>

            <button
              type="button"
              disabled={loading}
              className={isLogin ? styles.activeTab : styles.tab}
              onClick={() => changeMode('login')}
            >
              Нэвтрэх
            </button>

            <button
              type="button"
              disabled={loading}
              className={!isLogin ? styles.activeTab : styles.tab}
              onClick={() => changeMode('signup')}
            >
              Бүртгүүлэх
            </button>

          </div>

          <form
            onSubmit={handleSubmit}
            className={styles.form}
          >

            {!isLogin && (
              <div className={styles.field}>
                <label htmlFor="name">Нэр</label>

                <input
                  id="name"
                  type="text"
                  placeholder="Таны нэр"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            )}

            <div className={styles.field}>
              <label htmlFor="email">Имэйл хаяг</label>

              <input
                id="email"
                type="email"
                placeholder="example@gmail.com"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="password">Нууц үг</label>

              <div className={styles.passwordField}>

                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Нууц үгээ оруулна уу"
                  autoComplete={
                    isLogin ? 'current-password' : 'new-password'
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={6}
                  required
                />

                <button
                  type="button"
                  className={styles.showButton}
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? 'Нуух' : 'Харах'}
                </button>

              </div>
            </div>

            {message && (
              <p
                role="status"
                className={isError ? styles.error : styles.success}
              >
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className={styles.submitButton}
            >
              {loading
                ? 'Түр хүлээнэ үү...'
                : isLogin ? 'Нэвтрэх' : 'Бүртгүүлэх'}
            </button>

          </form>

        </div>

      </section>

    </main>
  )
}