import { Suspense } from 'react'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { connection } from 'next/server'

import { createClient } from '@/lib/supabase/server'
import TaskCard from '@/components/TaskCard'

import {
  enroll,
  createTask,
  cancelTask,
  toggleDone
} from './actions'

import styles from './detail.module.css'


async function CourseDetail({ params }) {

  await connection()

  const { id } = await params
  const courseId = Number(id)

  if (!Number.isSafeInteger(courseId) || courseId <= 0) {
    notFound()
  }

  const supabase = await createClient()

  // Нэвтэрсэн хэрэглэгч

  const {
    data: { user }
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')


  // Хичээлийн мэдээлэл

  const { data: course, error: courseError } = await supabase
    .from('courses')
    .select('id, name, teacher_id')
    .eq('id', courseId)
    .maybeSingle()

  if (courseError) {
    return <p>Хичээл уншихад алдаа гарлаа.</p>
  }

  if (!course) notFound()

  const isOwner = course.teacher_id === user.id


  // Бүртгэл, даалгавар, гүйцэтгэл

  const [enrollmentResult, tasksResult, progressResult] =
    await Promise.all([

      supabase
        .from('enrollments')
        .select('user_id')
        .eq('course_id', courseId)
        .eq('user_id', user.id)
        .maybeSingle(),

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
        .eq('course_id', courseId)
        .order('due_at'),

      supabase
        .from('task_progress')
        .select('task_id, done')
        .eq('user_id', user.id)

    ])

  if (
    enrollmentResult.error ||
    tasksResult.error ||
    progressResult.error
  ) {
    return <p>Даалгаврын мэдээлэл уншихад алдаа гарлаа.</p>
  }

  const isEnrolled = Boolean(enrollmentResult.data)

  const tasks = tasksResult.data ?? []
  const progress = progressResult.data ?? []

  const doneIds = new Set(
    progress
      .filter((item) => item.done)
      .map((item) => item.task_id)
  )


  // Статистик

  const activeTasks = tasks.filter(
    (task) => !task.cancelled
  )

  const cancelledTasks = tasks.filter(
    (task) => task.cancelled
  )

  const assignments = activeTasks.filter(
    (task) => task.type === 'assignment'
  )

  const exams = activeTasks.filter(
    (task) => task.type === 'exam'
  )

  const completedTasks = activeTasks.filter(
    (task) => doneIds.has(task.id)
  )

  const pendingTasks = activeTasks.filter(
    (task) => !doneIds.has(task.id)
  )


  return (
    <main className={styles.container}>

      {/* Буцах холбоос */}

      <Link
        href="/courses"
        className={styles.backLink}
      >
        ← Хичээлүүд
      </Link>


      {/* Хичээлийн үндсэн мэдээлэл */}

      <section className={styles.hero}>

        <span className={styles.eyebrow}>
          ХИЧЭЭЛИЙН ДЭЛГЭРЭНГҮЙ
        </span>

        <h1>{course.name}</h1>

        {(isOwner || isEnrolled) && (
          <p>
            {assignments.length} даалгавар
            {' · '}
            {exams.length} шалгалт
          </p>
        )}

        <p>
          {isOwner
            ? 'Та энэ хичээлийг удирдаж байна.'
            : isEnrolled
              ? '✓ Та энэ хичээлд бүртгэлтэй.'
              : 'Та энэ хичээлд бүртгүүлээгүй байна.'}
        </p>

      </section>


      {/* Хичээлд бүртгүүлэх */}

      {!isOwner && !isEnrolled && (

        <section className={styles.enrollPanel}>

          <h2>Хичээлд бүртгүүлэх</h2>

          <p>
            Энэ хичээлд бүртгүүлснээр даалгавар,
            шалгалтын мэдээллийг харах боломжтой болно.
          </p>

          <form action={enroll}>

            <input
              type="hidden"
              name="course_id"
              value={course.id}
            />

            <button
              type="submit"
              className={styles.primaryButton}
            >
              + Бүртгүүлэх
            </button>

          </form>

        </section>

      )}


      {/* Статистик */}

      {(isOwner || isEnrolled) && (

        <section className={styles.stats}>

          <article className={styles.stat}>
            <h2>{tasks.length}</h2>
            <p>Нийт</p>
          </article>

          <article className={styles.stat}>

            <h2>
              {isOwner
                ? activeTasks.length
                : pendingTasks.length}
            </h2>

            <p>
              {isOwner ? 'Идэвхтэй' : 'Хийгээгүй'}
            </p>

          </article>

          <article className={styles.stat}>

            <h2>
              {isOwner
                ? cancelledTasks.length
                : completedTasks.length}
            </h2>

            <p>
              {isOwner ? 'Цуцлагдсан' : 'Дуусгасан'}
            </p>

          </article>

        </section>

      )}


      {/* Даалгавар нэмэх */}

      {isOwner && (

        <details className={styles.createPanel}>

          <summary className={styles.primaryButton}>
            + Даалгавар нэмэх
          </summary>

          <form
            action={createTask}
            className={styles.createForm}
          >

            <input
              type="hidden"
              name="course_id"
              value={course.id}
            />

            <div className={styles.field}>

              <label htmlFor="title">
                Даалгаврын гарчиг
              </label>

              <input
                id="title"
                name="title"
                placeholder="Жишээ: Бие даалт 1"
                required
              />

            </div>


            <div className={styles.formRow}>

              <div className={styles.field}>

                <label htmlFor="type">
                  Төрөл
                </label>

                <select
                  id="type"
                  name="type"
                  defaultValue="assignment"
                >
                  <option value="assignment">
                    Даалгавар
                  </option>

                  <option value="exam">
                    Шалгалт
                  </option>
                </select>

              </div>


              <div className={styles.field}>

                <label htmlFor="due">
                  Дуусах хугацаа (Монголын цаг)
                </label>

                <input
                  id="due"
                  type="datetime-local"
                  name="due"
                  required
                />

              </div>

            </div>


            <div className={styles.field}>

              <label htmlFor="description">
                Тайлбар
              </label>

              <textarea
                id="description"
                name="description"
                placeholder="Даалгаврын дэлгэрэнгүй мэдээлэл..."
              />

            </div>

            <button
              type="submit"
              className={styles.primaryButton}
            >
              Даалгавар үүсгэх
            </button>

          </form>

        </details>

      )}


      {/* Даалгаврын жагсаалт */}

      {(isOwner || isEnrolled) && (

        <section>

          <div className={styles.sectionHeader}>
            <h2>Даалгавар, шалгалт</h2>
          </div>

          {tasks.length === 0 ? (

            <div className={styles.empty}>

              <h3>Даалгавар алга байна</h3>

              <p>
                {isOwner
                  ? 'Шинэ даалгавар нэмж эхлээрэй.'
                  : 'Одоогоор даалгавар оруулаагүй байна.'}
              </p>

            </div>

          ) : (

            <div className={styles.taskList}>

              {tasks.map((task) => (

                <TaskCard
                  key={task.id}
                  task={task}
                  isOwner={isOwner}
                  isEnrolled={isEnrolled}
                  isDone={
                    !isOwner && doneIds.has(task.id)
                  }
                  cancelTask={cancelTask}
                  toggleDone={toggleDone}
                />

              ))}

            </div>

          )}

        </section>

      )}

    </main>
  )
}


export default function CoursePage({ params }) {
  return (
    <Suspense fallback={<p>Ачаалж байна...</p>}>
      <CourseDetail params={params} />
    </Suspense>
  )
}