'use client'

import { useActionState, useState } from 'react'
import { updateProfile } from '@/app/settings/actions'

import styles from '@/app/settings/settings.module.css'

export default function ProfileForm({ profile }) {

  const [name, setName] = useState(profile.name)
  const [group, setGroup] = useState(profile.group_name ?? '')

  const [state, formAction, isPending] = useActionState(
    updateProfile,
    {
      success: false,
      message: ''
    }
  )

  return (
    <form action={formAction} className={styles.form}>

      <label htmlFor="profile-name">
        Нэр
      </label>

      <input
        id="profile-name"
        name="name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={100}
        required
      />

      <label htmlFor="profile-group">
        Анги, бүлэг
      </label>

      <input
        id="profile-group"
        name="group_name"
        value={group}
        onChange={(e) => setGroup(e.target.value)}
        maxLength={50}
        placeholder="Жишээ: 4-4"
      />

      <button type="submit" disabled={isPending}>
        {isPending ? 'Хадгалж байна...' : 'Хадгалах'}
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
  )
}