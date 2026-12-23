import { Suspense } from 'react'
import { connection } from 'next/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'

import { createClient } from '@/lib/supabase/server'
import StatCard from '@/components/StatCard'

import LogoutButton from './logout-button'
import PushButton from './push-button'

import styles from './dashboard.module.css'


function formatDue(date) {
  return new Date(date).toLocaleString('mn-MN', {
    timeZone: 'Asia/Ulaanbaatar',
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}


async function Dashboard() {

  await connection()

  const supabase = await createClient()

  // 1. Нэвтэрсэн хэрэглэгч

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }


  // 2. Хэрэглэгчийн профайл

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('name, role')
    .eq('id', user.id)
    .single()

  if (profileError || !profile) {
    return <p>Профайл уншихад алдаа гарлаа.</p>
  }

  const isStaff =
    profile.role === 'teacher' ||
    profile.role === 'leader'

  const roleNames = {
    student: 'Оюутан',
    teacher: 'Багш',
    leader: 'Ахлагч',
  }


  // 3. Хичээлүүд

  let coursesQuery = supabase
    .from('courses')
    .select('id, name')

  if (isStaff) {

    coursesQuery = coursesQuery.eq('teacher_id', user.id)

  } else {

    const { data: enrollments, error } = await supabase
      .from('enrollments')
      .select('course_id')
      .eq('user_id', user.id)

    if (error) {
      return <p>Бүртгэлтэй хичээл уншихад алдаа гарлаа.</p>
    }

    const enrolledIds = enrollments.map(
      (item) => item.course_id
    )

    coursesQuery = enrolledIds.length
      ? coursesQuery.in('id', enrolledIds)
      : coursesQuery.limit(0)
  }

  const {
    data: courses,
    error: coursesError
  } = await coursesQuery

  if (coursesError) {
    return <p>Хичээл уншихад алдаа гарлаа.</p>
  }

  const courseIds = courses.map((course) => course.id)


  // 4. Даалгавар болон гүйцэтгэл

  let tasksQuery = supabase
    .from('tasks')
    .select('id, title, type, due_at, course_id')
    .eq('cancelled', false)
    .order('due_at')

  tasksQuery = courseIds.length
    ? tasksQuery.in('course_id', courseIds)
    : tasksQuery.limit(0)

  const [tasksResult, progressResult] = await Promise.all([
    tasksQuery,

    supabase
      .from('task_progress')
      .select('task_id, done')
      .eq('user_id', user.id)
      .eq('done', true)
  ])

  if (tasksResult.error || progressResult.error) {
    return <p>Даалгаврын мэдээлэл уншихад алдаа гарлаа.</p>
  }

  const tasks = tasksResult.data ?? []
  const progress = progressResult.data ?? []

  const doneIds = new Set(
    progress.map((item) => item.task_id)
  )


  // 5. Dashboard-ийн тооцоолол

// eslint-disable-next-line react-hooks/purity -- Request-time server timestamp
  const now = Date.now()

  const completed = tasks.filter(
    (task) => doneIds.has(task.id)
  )

  const pending = tasks.filter(
    (task) => !doneIds.has(task.id)
  )

  const overdue = pending.filter(
    (task) => new Date(task.due_at).getTime() < now
  )

  const upcoming = pending.filter(
    (task) => new Date(task.due_at).getTime() >= now
  )

  const percentage = tasks.length
    ? Math.round((completed.length / tasks.length) * 100)
    : 0

  const courseNames = new Map(
    courses.map((course) => [course.id, course.name])
  )


  // 6. Frontend

  return (
    <main className={styles.dashboard}>

      {/* Welcome section */}

      <section className={styles.welcome}>

        <div>
          <span className={styles.eyebrow}>
            ХЯНАЛТЫН САМБАР
          </span>

          <h1>Сайн байна уу, {profile.name}!</h1>

          <p>
            Хичээл, даалгаврын мэдээллээ нэг дор хянаарай.
          </p>
        </div>

        <span className={styles.role}>
          {roleNames[profile.role] ?? profile.role}
        </span>

      </section>


      {/* Statistics */}

      <section className={styles.stats}>

        <StatCard
          title="Миний хичээлүүд"
          value={courses.length}
          icon="▤"
          color="#2563eb"
        />

        <StatCard
          title="Нийт даалгавар"
          value={tasks.length}
          icon="▣"
          color="#7c3aed"
        />

        {isStaff ? (
          <>
            <StatCard
              title="Удахгүй дуусах"
              value={upcoming.length}
              icon="◷"
              color="#d97706"
            />

            <StatCard
              title="Хугацаа өнгөрсөн"
              value={overdue.length}
              icon="!"
              color="#dc2626"
            />
          </>
        ) : (
          <>
            <StatCard
              title="Хүлээгдэж буй"
              value={pending.length}
              icon="◷"
              color="#d97706"
            />

            <StatCard
              title="Дуусгасан"
              value={completed.length}
              icon="✓"
              color="#16a34a"
            />
          </>
        )}

      </section>


      {/* Student progress */}

      {!isStaff && (
        <section className={styles.panel}>

          <div className={styles.panelHeader}>
            <h2>Даалгаврын гүйцэтгэл</h2>

            <strong className={styles.percentage}>
              {percentage}%
            </strong>
          </div>

          <div
            className={styles.progressTrack}
            role="progressbar"
            aria-label="Даалгаврын гүйцэтгэл"
            aria-valuenow={percentage}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className={styles.progressFill}
              style={{ width: `${percentage}%` }}
            />
          </div>

          <p className={styles.muted}>
            {tasks.length} даалгавраас
            {' '}{completed.length}-ыг дуусгасан.
          </p>

        </section>
      )}


      {/* Upcoming tasks */}

      <section className={styles.panel}>

        <div className={styles.panelHeader}>

          <h2>Удахгүй дуусах даалгавар</h2>

          <Link href="/courses" className={styles.link}>
            Хичээлүүд →
          </Link>

        </div>

        {upcoming.length === 0 ? (

          <div className={styles.empty}>
            <span>✓</span>
            <p>Удахгүй дуусах даалгавар алга.</p>
          </div>

        ) : (

          <div className={styles.taskList}>

            {upcoming.slice(0, 5).map((task) => {

              const remaining =
                new Date(task.due_at).getTime() - now

              const hours = Math.ceil(
                remaining / (1000 * 60 * 60)
              )

              const days = Math.ceil(hours / 24)

              const urgent = hours <= 24

              return (
                <Link
                  key={task.id}
                  href={`/courses/${task.course_id}`}
                  className={styles.task}
                >

                  <div
                    className={styles.taskIndicator}
                    style={{
                      backgroundColor: urgent
                        ? '#dc2626'
                        : '#2563eb'
                    }}
                  />

                  <div className={styles.taskInfo}>

                    <span className={styles.taskType}>
                      {task.type === 'exam'
                        ? 'Шалгалт'
                        : 'Даалгавар'}
                    </span>

                    <h3>{task.title}</h3>

                    <p>
                      {courseNames.get(task.course_id)}
                    </p>

                    <small>{formatDue(task.due_at)}</small>

                  </div>

                  <span
                    className={
                      urgent
                        ? styles.urgent
                        : styles.remaining
                    }
                  >
                    {urgent
                      ? `${hours} цаг`
                      : `${days} хоног`}
                  </span>

                </Link>
              )
            })}

          </div>

        )}

      </section>


      {/* Overdue tasks */}

      {overdue.length > 0 && (

        <section className={styles.panel}>

          <h2>Хугацаа хэтэрсэн ({overdue.length})</h2>

          {overdue.map((task) => (
            <Link
              key={task.id}
              href={`/courses/${task.course_id}`}
              className={styles.overdueTask}
            >
              <span>{task.title}</span>
              <small>{formatDue(task.due_at)}</small>
            </Link>
          ))}

        </section>

      )}


      {/* Notifications */}

      <section className={styles.panel}>

        <h2>Мэдэгдэл</h2>

        <p className={styles.muted}>
          Даалгаврын хугацаа ойртоход сануулга аваарай.
        </p>

        <div className={styles.actions}>
          <PushButton />
        </div>

      </section>


      {/* Account */}

      <section className={styles.account}>

        <div>
          <strong>{profile.name}</strong>
          <p>{user.email}</p>
        </div>

        <div className={styles.logout}>
          <LogoutButton />
        </div>

      </section>

    </main>
  )
}


export default function Home() {
  return (
    <Suspense fallback={<p>Ачаалж байна...</p>}>
      <Dashboard />
    </Suspense>
  )
}