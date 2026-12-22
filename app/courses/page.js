import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { connection } from 'next/server'

import { createClient } from '@/lib/supabase/server'
import CourseList from '@/components/CourseList'
import { createCourse } from './actions'

import styles from './courses.module.css'


async function Courses() {

  await connection()

  const supabase = await createClient()

  const {
    data: { user },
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


  // Хичээл, даалгавар, бүртгэл

  const [coursesResult, tasksResult, enrollmentsResult] =
    await Promise.all([

      supabase
        .from('courses')
        .select('id, name, teacher_id')
        .order('id'),

      supabase
        .from('tasks')
        .select('course_id, type')
        .eq('cancelled', false),

      supabase
        .from('enrollments')
        .select('course_id')
        .eq('user_id', user.id)

    ])

  if (
    coursesResult.error ||
    tasksResult.error ||
    enrollmentsResult.error
  ) {
    return (
      <p>Хичээлийн мэдээлэл уншихад алдаа гарлаа.</p>
    )
  }

  const courses = coursesResult.data ?? []
  const tasks = tasksResult.data ?? []

  const enrolledIds = (
    enrollmentsResult.data ?? []
  ).map((item) => item.course_id)


  // Хичээл бүрийн даалгаврын тоо

  const courseData = courses.map((course) => {

    const courseTasks = tasks.filter(
      (task) => task.course_id === course.id
    )

    return {
      ...course,

      assignments: courseTasks.filter(
        (task) => task.type === 'assignment'
      ).length,

      exams: courseTasks.filter(
        (task) => task.type === 'exam'
      ).length,
    }
  })


  return (
    <main className={styles.container}>

      <section className={styles.heading}>

        <div>
          <span className={styles.eyebrow}>
            ХИЧЭЭЛИЙН УДИРДЛАГА
          </span>

          <h1>Хичээлүүд</h1>

          <p>
            {isStaff
              ? 'Хичээл болон даалгавруудаа удирдаарай.'
              : 'Хичээлүүдээ хайж, бүртгүүлээрэй.'}
          </p>
        </div>

      </section>


      {/* Багшийн хичээл нэмэх форм */}

      {isStaff && (

        <details className={styles.createPanel}>

          <summary className={styles.createButton}>
            + Хичээл нэмэх
          </summary>

          <form
            action={createCourse}
            className={styles.createForm}
          >

            <label htmlFor="courseName">
              Хичээлийн нэр
            </label>

            <div className={styles.formRow}>

              <input
                id="courseName"
                name="name"
                placeholder="Жишээ: Өгөгдлийн сан"
                required
              />

              <button type="submit">
                Үүсгэх
              </button>

            </div>

          </form>

        </details>

      )}


      <CourseList
        courses={courseData}
        enrolledIds={enrolledIds}
        isStaff={isStaff}
      />

    </main>
  )
}


export default function CoursesPage() {
  return (
    <Suspense fallback={<p>Ачаалж байна...</p>}>
      <Courses />
    </Suspense>
  )
}