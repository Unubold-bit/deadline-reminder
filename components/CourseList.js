'use client'

import { useState } from 'react'
import CourseCard from './CourseCard'
import styles from '@/app/courses/courses.module.css'

export default function CourseList({
  courses,
  enrolledIds,
  isStaff
}) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')

  const filteredCourses = courses.filter((course) => {

    const matchesSearch = course.name
      .toLowerCase()
      .includes(search.trim().toLowerCase())

    const matchesFilter =
      filter === 'all' ||
      enrolledIds.includes(course.id)

    return matchesSearch && matchesFilter
  })

  return (
    <>

      <div className={styles.toolbar}>

        <div className={styles.searchBox}>

          <span>⌕</span>

          <input
            type="search"
            aria-label="Хичээл хайх"
            placeholder="Хичээл хайх..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

        </div>

        {!isStaff && (
          <div className={styles.filters}>

            <button
              className={
                filter === 'all'
                  ? styles.activeFilter
                  : styles.filter
              }
              onClick={() => setFilter('all')}
            >
              Бүгд
            </button>

            <button
              className={
                filter === 'enrolled'
                  ? styles.activeFilter
                  : styles.filter
              }
              onClick={() => setFilter('enrolled')}
            >
              Миний хичээл
            </button>

          </div>
        )}

      </div>

      <p className={styles.resultCount}>
        {filteredCourses.length} хичээл
      </p>

      {filteredCourses.length === 0 ? (

        <div className={styles.empty}>
          <span>▤</span>
          <h3>Хичээл олдсонгүй</h3>
          <p>Өөр нэрээр хайж үзнэ үү.</p>
        </div>

      ) : (

        <div className={styles.courseGrid}>

          {filteredCourses.map((course, index) => (
            <CourseCard
              key={course.id}
              course={course}
              index={index}
              isStaff={isStaff}
              isEnrolled={enrolledIds.includes(course.id)}
            />
          ))}

        </div>

      )}

    </>
  )
}