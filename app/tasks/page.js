import { Suspense } from 'react'
import { connection } from 'next/server'
import { redirect } from 'next/navigation'

import { createClient } from '@/lib/supabase/server'
import TaskList from '@/components/TaskList'

import styles from './tasks.module.css'


async function Tasks() {
  await connection()

  const supabase = await createClient()

  const {
    data: { user }
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')


  // Хэрэглэгчийн эрх

  const { data: profile, error: profileError } =
    await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

  if (profileError || !profile) {
    return <p>Профайл уншихад алдаа гарлаа.</p>
  }

  const isStaff =
    profile.role === 'teacher' ||
    profile.role === 'leader'


  // Supabase-аас өгөгдөл унших

  const [
    coursesResult,
    tasksResult,
    progressResult,
    enrollmentsResult
  ] = await Promise.all([

    supabase
      .from('courses')
      .select('id, name, teacher_id')
      .order('name'),

    supabase
      .from('tasks')
      .select(`
        id,
        course_id,
        title,
        type,
        description,
        due_at,
        cancelled
      `)
      .order('due_at'),

    supabase
      .from('task_progress')
      .select('task_id, done')
      .eq('user_id', user.id),

    supabase
      .from('enrollments')
      .select('course_id')
      .eq('user_id', user.id)

  ])

  if (
    coursesResult.error ||
    tasksResult.error ||
    progressResult.error ||
    enrollmentsResult.error
  ) {
    return <p>Даалгаврын мэдээлэл уншихад алдаа гарлаа.</p>
  }


  // Өгөгдлийг боловсруулах

  const enrolledIds = new Set(
    (enrollmentsResult.data ?? []).map(
      (item) => item.course_id
    )
  )

  const doneIds = new Set(
    (progressResult.data ?? [])
      .filter((item) => item.done)
      .map((item) => item.task_id)
  )

  const courses = (coursesResult.data ?? []).filter(
    (course) =>
      course.teacher_id === user.id ||
      enrolledIds.has(course.id)
  )

  const courseMap = new Map(
    courses.map((course) => [course.id, course])
  )

  // eslint-disable-next-line react-hooks/purity -- Request-time server timestamp
  const now = Date.now()

  const tasks = (tasksResult.data ?? [])
    .filter((task) => courseMap.has(task.course_id))
    .map((task) => {

      const course = courseMap.get(task.course_id)

      const isOwner = course.teacher_id === user.id

      const isEnrolled = enrolledIds.has(course.id)

      const isDone = !isOwner && doneIds.has(task.id)

      let status = 'pending'

      if (task.cancelled) {
        status = 'cancelled'
      } else if (isDone) {
        status = 'done'
      } else if (
        new Date(task.due_at).getTime() < now
      ) {
        status = 'overdue'
      }

      return {
        ...task,
        courseName: course.name,
        isOwner,
        isEnrolled,
        isDone,
        status
      }
    })


  return (
    <main className={styles.container}>

      <section className={styles.heading}>

        <span className={styles.eyebrow}>
          ДААЛГАВРЫН УДИРДЛАГА
        </span>

        <h1>
          {isStaff ? 'Даалгаврууд' : 'Миний даалгаврууд'}
        </h1>

        <p>
          Бүх хичээлийн даалгавар,
          шалгалтыг нэг дор хянаарай.
        </p>

      </section>

      <TaskList
        tasks={tasks}
        courses={courses}
        isStaff={isStaff}
      />

    </main>
  )
}


export default function TasksPage() {
  return (
    <Suspense fallback={<p>Ачаалж байна...</p>}>
      <Tasks />
    </Suspense>
  )
}