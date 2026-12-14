import { Suspense } from 'react'
import Link from 'next/link'
import { connection } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import LogoutButton from './logout-button'
import PushButton from './push-button'
async function Status() {
  await connection()

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return (
      <p>
        Нэвтрээгүй. <Link href="/login">Нэвтрэх / Бүртгүүлэх</Link>
      </p>
    )
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('name, role')
    .eq('id', user.id)
    .single()

  return (
    <div>
      <p>
        Нэвтэрсэн: {profile?.name} ({profile?.role})
      </p>
      <p><Link href="/courses">Хичээлүүд</Link></p>
      <PushButton />
      <LogoutButton />
    </div>
  )
}

export default function Home() {
  return (
    <main>
      <h1>Deadline Reminder</h1>
      <Suspense fallback={<p>Ачаалж байна...</p>}>
        <Status />
      </Suspense>
    </main>
  )
}