'use client'

import { useState } from 'react'
import Link from 'next/link'

import TaskCard from './TaskCard'

import {
  cancelTask,
  toggleDone
} from '@/app/courses/[id]/actions'

import styles from '@/app/tasks/tasks.module.css'


export default function TaskList({
  tasks,
  courses,
  isStaff
}) {

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [type, setType] = useState('all')
  const [course, setCourse] = useState('all')
  const [sort, setSort] = useState('nearest')


  // Статистик

  const activeTasks = tasks.filter(
    (task) => !task.cancelled
  )

  const pending = tasks.filter(
    (task) => task.status === 'pending'
  )

  const overdue = tasks.filter(
    (task) => task.status === 'overdue'
  )

  const completed = tasks.filter(
    (task) => task.status === 'done'
  )

  const cancelled = tasks.filter(
    (task) => task.status === 'cancelled'
  )


  // Шүүлтүүрийн сонголтууд

  const filters = [
    { label: 'Бүгд', value: 'all' },
    { label: 'Хүлээгдэж буй', value: 'pending' },
    { label: 'Хэтэрсэн', value: 'overdue' },
    { label: 'Дуусгасан', value: 'done' },
    { label: 'Цуцлагдсан', value: 'cancelled' },
  ]


  // Хайлт, шүүлтүүр

  const filteredTasks = tasks
    .filter((task) => {

      const keyword = search.trim().toLowerCase()

      const matchesSearch =
        task.title.toLowerCase().includes(keyword) ||
        task.courseName.toLowerCase().includes(keyword)

      const matchesStatus =
        status === 'all' || task.status === status

      const matchesType =
        type === 'all' || task.type === type

      const matchesCourse =
        course === 'all' ||
        String(task.course_id) === course

      return (
        matchesSearch &&
        matchesStatus &&
        matchesType &&
        matchesCourse
      )
    })
    .sort((a, b) => {

      if (sort === 'name') {
        return a.title.localeCompare(b.title, 'mn')
      }

      const difference =
        new Date(a.due_at).getTime() -
        new Date(b.due_at).getTime()

      return sort === 'nearest'
        ? difference
        : -difference
    })


  function resetFilters() {
    setSearch('')
    setStatus('all')
    setType('all')
    setCourse('all')
    setSort('nearest')
  }


  return (
    <>

      {/* Statistics */}

      <section className={styles.stats}>

        <article className={styles.stat}>
          <span>Нийт идэвхтэй</span>
          <h2>{activeTasks.length}</h2>
        </article>

        <article className={styles.stat}>
          <span>Хүлээгдэж буй</span>
          <h2 className={styles.orange}>
            {pending.length}
          </h2>
        </article>

        <article className={styles.stat}>
          <span>Хугацаа хэтэрсэн</span>
          <h2 className={styles.red}>
            {overdue.length}
          </h2>
        </article>

        <article className={styles.stat}>
          <span>
            {isStaff ? 'Цуцлагдсан' : 'Дуусгасан'}
          </span>

          <h2 className={styles.green}>
            {isStaff
              ? cancelled.length
              : completed.length}
          </h2>
        </article>

      </section>


      {/* Search and filters */}

      <section className={styles.filterPanel}>

        <div className={styles.toolbar}>

          <input
            type="search"
            aria-label="Даалгавар хайх"
            placeholder="Даалгавар хайх..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            aria-label="Хичээлээр шүүх"
            value={course}
            onChange={(e) => setCourse(e.target.value)}
          >
            <option value="all">
              Бүх хичээл
            </option>

            {courses.map((item) => (
              <option
                key={item.id}
                value={String(item.id)}
              >
                {item.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Төрлөөр шүүх"
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            <option value="all">Бүх төрөл</option>
            <option value="assignment">Даалгавар</option>
            <option value="exam">Шалгалт</option>
          </select>

          <select
            aria-label="Эрэмбэлэх"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="nearest">
              Хугацаа өсөхөөр
            </option>

            <option value="latest">
              Хугацаа буурахаар
            </option>

            <option value="name">
              Нэрээр
            </option>
          </select>

        </div>


        <div className={styles.tabs}>

          {filters.map((filter) => (
            <button
              key={filter.value}
              type="button"
              aria-pressed={status === filter.value}
              className={
                status === filter.value
                  ? styles.activeTab
                  : styles.tab
              }
              onClick={() => setStatus(filter.value)}
            >
              {filter.label}
            </button>
          ))}

        </div>

      </section>


      {/* Results */}

      <div className={styles.resultBar}>

        <span>
          {filteredTasks.length} даалгавар
        </span>

        <button
          type="button"
          onClick={resetFilters}
        >
          Шүүлтүүр цэвэрлэх
        </button>

      </div>


      {/* Task list */}

      {filteredTasks.length === 0 ? (

        <div className={styles.empty}>
          <span>▤</span>
          <h3>Даалгавар олдсонгүй</h3>
          <p>Шүүлтүүрээ өөрчилж үзнэ үү.</p>
        </div>

      ) : (

        <section className={styles.taskList}>

          {filteredTasks.map((task) => (

            <div
              key={task.id}
              className={styles.taskWrapper}
            >

              <div className={styles.courseBar}>

                <Link href={`/courses/${task.course_id}`}>
                  ▤ {task.courseName}
                </Link>

                {task.status === 'overdue' && (
                  <span className={styles.overdue}>
                    Хугацаа хэтэрсэн
                  </span>
                )}

              </div>

              <TaskCard
                task={task}
                isOwner={task.isOwner}
                isEnrolled={task.isEnrolled}
                isDone={task.isDone}
                cancelTask={cancelTask}
                toggleDone={toggleDone}
              />

            </div>

          ))}

        </section>

      )}

    </>
  )
}