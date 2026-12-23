import { Suspense } from 'react'
import { connection } from 'next/server'
import { redirect } from 'next/navigation'

import { createClient } from '@/lib/supabase/server'
import SettingsForm from '@/components/SettingsForm'
import ProfileForm from '@/components/ProfileForm'
import PasswordForm from '@/components/PasswordForm'

import styles from './settings.module.css'

const roleNames = {
  student: 'Оюутан',
  teacher: 'Багш',
  leader: 'Ангийн дарга'
}

async function SettingsContent() {

  await connection()

  const supabase = await createClient()

  const {
    data: { user }
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const [profileResult, settingsResult] =
    await Promise.all([

      supabase
        .from('profiles')
        .select('name, role, group_name')
        .eq('id', user.id)
        .single(),

      supabase
        .from('notification_settings')
        .select('days_before, preferred_time')
        .eq('user_id', user.id)
        .maybeSingle()

    ])

  if (profileResult.error || settingsResult.error) {
    return <p>Мэдээлэл уншихад алдаа гарлаа.</p>
  }

  const profile = profileResult.data
  const settings = settingsResult.data

  return (
    <main className={styles.container}>

      <section className={styles.heading}>
        <h1>Тохиргоо</h1>
        <p>Хувийн мэдээлэл болон сануулгын тохиргоо</p>
      </section>

      <section className={styles.panel}>

        <h2>Хувийн мэдээлэл</h2>

        <div className={styles.profileHeader}>

          <div className={styles.avatar}>
            {profile.name?.charAt(0).toUpperCase() || '?'}
          </div>

          <div>
            <h3>{profile.name}</h3>
            <p>{roleNames[profile.role] ?? profile.role}</p>
          </div>

        </div>

        <div className={styles.profileGrid}>

            <div>
                <span>И-мэйл хаяг</span>
                <p>{user.email}</p>
            </div>

            <div>
                <span>Хэрэглэгчийн эрх</span>
                <p>{roleNames[profile.role] ?? profile.role}</p>
            </div>

        </div>

            <ProfileForm profile={profile} />

      </section>

      <SettingsForm settings={settings} />
      <PasswordForm />

    </main>
  )
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<p>Ачаалж байна...</p>}>
      <SettingsContent />
    </Suspense>
  )
}