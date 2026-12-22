import { Suspense } from 'react'
import { connection } from 'next/server'
import { redirect } from 'next/navigation'

import { createClient } from '@/lib/supabase/server'
import Calendar from '@/components/Calendar'

import styles from './calendar.module.css'


async function CalendarContent() {
  await connection()

  const supabase = await createClient()

  const {
    data: { user }
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')


  // Өгөгдөл унших

  const [
    coursesResult,
    tasksResult,
    enrollmentsResult,
    progressResult
  ] = await Promise.all([

    supabase
      .from('courses')
      .select('id, name, teacher_id'),

    supabase
      .from('tasks')
      .select('id, course_id, title, type, due_at')
      .eq('cancelled', false)
      .order('due_at'),

    supabase
      .from('enrollments')
      .select('course_id')
      .eq('user_id', user.id),

    supabase
      .from('task_progress')
      .select('task_id, done')
      .eq('user_id', user.id)

  ])

  if (
    coursesResult.error ||
    tasksResult.error ||
    enrollmentsResult.error ||
    progressResult.error
  ) {
    return <p>Хуанлийн мэдээлэл уншихад алдаа гарлаа.</p>
  }


  // Хэрэглэгчийн хичээлүүд

  const enrolledIds = new Set(
    (enrollmentsResult.data ?? []).map(
      item => item.course_id
    )
  )

  const courses = (coursesResult.data ?? []).filter(
    course =>
      course.teacher_id === user.id ||
      enrolledIds.has(course.id)
  )

  const courseMap = new Map(
    courses.map(course => [course.id, course])
  )

  const doneIds = new Set(
    (progressResult.data ?? [])
      .filter(item => item.done)
      .map(item => item.task_id)
  )


  // Calendar-д дамжуулах өгөгдөл

  const tasks = (tasksResult.data ?? [])
    .filter(task => courseMap.has(task.course_id))
    .map(task => ({
      ...task,
      courseName: courseMap.get(task.course_id).name,
      isDone:
        courseMap.get(task.course_id).teacher_id !== user.id &&
        doneIds.has(task.id)
    }))


  // Монголын өнөөдрийн огноо

  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ulaanbaatar',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date())


  return (
    <main className={styles.container}>

      <section className={styles.heading}>

        <span className={styles.eyebrow}>
          ХУГАЦААНЫ ТӨЛӨВЛӨЛТ
        </span>

        <h1>Хуанли</h1>

        <p>
          Даалгавар, шалгалтын хугацаагаа
          нэг дор төлөвлөөрэй.
        </p>

      </section>

      <Calendar
        tasks={tasks}
        courses={courses}
        today={today}
      />

    </main>
  )
}


export default function CalendarPage() {
  return (
    <Suspense fallback={<p>Ачаалж байна...</p>}>
      <CalendarContent />
    </Suspense>
  )
}