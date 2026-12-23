'use client'

import { useActionState, useState } from 'react'
import { changePassword } from '@/app/settings/actions'

import styles from '@/app/settings/settings.module.css'

export default function PasswordForm() {

  const [showPassword, setShowPassword] = useState(false)

  const [state, formAction, isPending] = useActionState(
    changePassword,
    {
      success: false,
      message: ''
    }
  )

  return (
    <section className={styles.panel}>

      <h2>Нууц үг солих</h2>

      <p className={styles.description}>
        Бүртгэлийнхээ аюулгүй байдлыг хамгаалаарай.
      </p>

      <form action={formAction} className={styles.form}>

        <label htmlFor="current-password">
          Одоогийн нууц үг
        </label>

        <input
          id="current-password"
          name="current_password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="current-password"
          required
        />

        <label htmlFor="new-password">
          Шинэ нууц үг
        </label>

        <input
          id="new-password"
          name="new_password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          minLength={12}
          required
        />

        <small>Хамгийн багадаа 12 тэмдэгт байна.</small>

        <label htmlFor="confirm-password">
          Шинэ нууц үг давтах
        </label>

        <input
          id="confirm-password"
          name="confirm_password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          minLength={12}
          required
        />

        <label className={styles.checkbox}>

          <input
            type="checkbox"
            checked={showPassword}
            onChange={(e) => setShowPassword(e.target.checked)}
          />

          Нууц үг харах

        </label>

        <button type="submit" disabled={isPending}>
          {isPending ? 'Сольж байна...' : 'Нууц үг солих'}
        </button>

        {state.message && (
          <p
            role="status"
            className={
              state.success ? styles.success : styles.error
            }
          >
            {state.message}
          </p>
        )}

      </form>

    </section>
  )
}