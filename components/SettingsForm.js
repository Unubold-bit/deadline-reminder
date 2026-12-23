'use client'

import { useActionState, useState } from 'react'
import { saveSettings } from '@/app/settings/actions'

import styles from '@/app/settings/settings.module.css'

export default function SettingsForm({ settings }) {

  const [days, setDays] = useState(
    settings?.days_before ?? 1
  )

  const [time, setTime] = useState(
    settings?.preferred_time?.slice(0, 5) ?? '09:00'
  )

  const [state, formAction, isPending] = useActionState(
    saveSettings,
    {
      success: false,
      message: ''
    }
  )

  return (
    <section className={styles.panel}>

      <h2>Сануулгын тохиргоо</h2>

      <p className={styles.description}>
        Даалгавар, шалгалтаа хэдийд сануулахыг тохируулна.
      </p>

      <form action={formAction} className={styles.form}>

        <label htmlFor="days">
          Хэд хоногийн өмнө сануулах вэ?
        </label>

        <input
          id="days"
          name="days_before"
          type="number"
          min="1"
          max="30"
          value={days}
          onChange={(e) => setDays(e.target.value)}
          required
        />

        <label htmlFor="time">
          Сануулах цаг
        </label>

        <input
          id="time"
          name="preferred_time"
          type="time"
          value={time}
          onChange={(e) => setTime(e.target.value)}
          required
        />

        <small>Улаанбаатарын цагаар (UTC+8)</small>

        <div className={styles.preview}>
          Даалгаврын хугацаанаас {days} хоногийн өмнө
          {' '}{time} цагт сануулна.
        </div>

        <button type="submit" disabled={isPending}>
          {isPending ? 'Хадгалж байна...' : 'Хадгалах'}
        </button>

        {state.message && (
          <p
            role="status"
            className={
              state.success
                ? styles.success
                : styles.error
            }
          >
            {state.message}
          </p>
        )}

      </form>

    </section>
  )
}