import { Suspense } from 'react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { connection } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createCourse } from './actions'

async function Courses() {
  await connection()

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()
  const isStaff = profile?.role === 'teacher' || profile?.role === 'leader'

  const { data: courses, error } = await supabase
    .from('courses')
    .select('id, name')
    .order('id')

  return (
    <div>
      {isStaff && (
        <form action={createCourse} style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          <input name="name" placeholder="Хичээлийн нэр" required />
          <button type="submit">Нэмэх</button>
        </form>
      )}

      {error && <p style={{ color: 'crimson' }}>Алдаа: {error.message}</p>}

      <ul>
        {courses?.map((c) => (
            <li key={c.id}>
            <Link href={`/courses/${c.id}`}>{c.name}</Link>
            </li>
        ))}
     </ul>
      {courses?.length === 0 && <p>Хичээл алга байна.</p>}
    </div>
  )
}

export default function CoursesPage() {
  return (
    <main style={{ maxWidth: 480, margin: '40px auto', padding: 16 }}>
      <Link href="/">← Нүүр</Link>
      <h1>Хичээлүүд</h1>
      <Suspense fallback={<p>Ачаалж байна...</p>}>
        <Courses />
      </Suspense>
    </main>
  )
}