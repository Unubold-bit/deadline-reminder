import Link from 'next/link'
import styles from '@/app/courses/courses.module.css'

const colors = [
  '#2563eb',
  '#7c3aed',
  '#059669',
  '#d97706',
  '#db2777',
]

export default function CourseCard({
  course,
  index,
  isEnrolled,
  isStaff
}) {
  const color = colors[index % colors.length]

  return (
    <Link
      href={`/courses/${course.id}`}
      className={styles.card}
      style={{ '--accent': color }}
    >

      <div className={styles.cardTop}>

        <div className={styles.courseIcon}>
          {course.name.charAt(0).toUpperCase()}
        </div>

        {!isStaff && (
          <span className={styles.status}>
            {isEnrolled ? 'Бүртгэлтэй' : 'Бүртгүүлэх'}
          </span>
        )}

      </div>

      <h2>{course.name}</h2>

      <div className={styles.cardStats}>
        <span>▤ {course.assignments} даалгавар</span>
        <span>▣ {course.exams} шалгалт</span>
      </div>

      <div className={styles.cardFooter}>
        <span>Дэлгэрэнгүй</span>
        <span>→</span>
      </div>

    </Link>
  )
}