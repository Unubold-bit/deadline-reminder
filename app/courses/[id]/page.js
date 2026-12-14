import { Suspense } from 'react'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { connection } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { enroll, createTask, cancelTask, toggleDone } from './actions'

function formatDue(iso) {
  return new Date(iso).toLocaleString('en-GB', {
    timeZone: 'Asia/Ulaanbaatar',
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

async function CourseDetail({ params }) {
  await connection()
  const { id } = await params
  const courseId = Number(id)
  if (!courseId) notFound()

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: course } = await supabase
    .from('courses')
    .select('id, name, teacher_id')
    .eq('id', courseId)
    .maybeSingle()
  if (!course) notFound()

  const isOwner = course.teacher_id === user.id

  const { data: enrollment } = await supabase
    .from('enrollments')
    .select('user_id')
    .eq('course_id', courseId)
    .eq('user_id', user.id)
    .maybeSingle()

  const { data: tasks } = await supabase
    .from('tasks')
    .select('id, title, type, description, due_at, cancelled')
    .eq('course_id', courseId)
    .order('due_at')

  const { data: progress } = await supabase
    .from('task_progress')
    .select('task_id, done')
    .eq('user_id', user.id)
  const doneIds = new Set(progress?.filter((p) => p.done).map((p) => p.task_id))

  return (
    <div>
      <h1>{course.name}</h1>

      {!isOwner && !enrollment && (
        <form action={enroll}>
          <input type="hidden" name="course_id" value={course.id} />
          <button type="submit">Хичээлд бүртгүүлэх</button>
        </form>
      )}
      {enrollment && <p>✓ Та энэ хичээлд бүртгүүлсэн</p>}

      {isOwner && (
        <form action={createTask} style={{ display: 'grid', gap: 8, margin: '16px 0' }}>
          <input type="hidden" name="course_id" value={course.id} />
          <input name="title" placeholder="Гарчиг" required />
          <select name="type" defaultValue="assignment">
            <option value="assignment">Даалгавар</option>
            <option value="exam">Шалгалт</option>
          </select>
          <input name="description" placeholder="Тайлбар (заавал биш)" />
          <input type="datetime-local" name="due" required />
          <button type="submit">Нэмэх</button>
        </form>
      )}

      <h2>Даалгавар, шалгалт</h2>
      {tasks?.length === 0 && <p>Одоогоор алга.</p>}
      <ul>
        {tasks?.map((t) => {
          const isDone = doneIds.has(t.id)
          return (
            <li key={t.id} style={{ opacity: t.cancelled ? 0.5 : 1, marginBottom: 12 }}>
              <strong>{t.type === 'exam' ? '📝 Шалгалт' : '📌 Даалгавар'}:</strong>{' '}
              {t.cancelled ? <s>{t.title}</s> : t.title}
              {isDone && ' ✅'}
              <br />
              <small>Хугацаа: {formatDue(t.due_at)}</small>
              {t.description && <div>{t.description}</div>}
              {t.cancelled && <div>(цуцлагдсан)</div>}

              {isOwner && !t.cancelled && (
                <form action={cancelTask}>
                  <input type="hidden" name="task_id" value={t.id} />
                  <input type="hidden" name="course_id" value={course.id} />
                  <button type="submit">Цуцлах</button>
                </form>
              )}

              {!isOwner && enrollment && !t.cancelled && (
                <form action={toggleDone}>
                  <input type="hidden" name="task_id" value={t.id} />
                  <input type="hidden" name="course_id" value={course.id} />
                  <input type="hidden" name="done" value={isDone ? 'false' : 'true'} />
                  <button type="submit">{isDone ? 'Буцаах' : 'Хийсэн'}</button>
                </form>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export default function CoursePage({ params }) {
  return (
    <main style={{ maxWidth: 480, margin: '40px auto', padding: 16 }}>
      <Link href="/courses">← Хичээлүүд</Link>
      <Suspense fallback={<p>Ачаалж байна...</p>}>
        <CourseDetail params={params} />
      </Suspense>
    </main>
  )
}