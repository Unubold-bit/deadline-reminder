'use client'

import { useState } from 'react'
import Link from 'next/link'
import styles from '@/app/calendar/calendar.module.css'


const weekdays = [
  'Дав', 'Мяг', 'Лха', 'Пүр',
  'Баа', 'Бям', 'Ням'
]


// Огноог YYYY-MM-DD хэлбэрт оруулах

function dateKey(year, month, day) {
  return [
    year,
    String(month + 1).padStart(2, '0'),
    String(day).padStart(2, '0')
  ].join('-')
}


// Supabase-ийн хугацааг Монголын огноонд хөрвүүлэх

function taskDate(iso) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ulaanbaatar',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date(iso))
}


function taskTime(iso) {
  return new Date(iso).toLocaleTimeString('mn-MN', {
    timeZone: 'Asia/Ulaanbaatar',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  })
}


export default function Calendar({
  tasks,
  courses,
  today
}) {

  const [todayYear, todayMonth] =
    today.split('-').map(Number)

  const [year, setYear] = useState(todayYear)

  const [month, setMonth] = useState(todayMonth - 1)

  const [selectedDate, setSelectedDate] = useState(today)

  const [courseFilter, setCourseFilter] = useState('all')


  // Сар солих

  function changeMonth(amount) {
    const next = new Date(year, month + amount, 1)

    setYear(next.getFullYear())
    setMonth(next.getMonth())

    setSelectedDate(
      dateKey(next.getFullYear(), next.getMonth(), 1)
    )
  }


  function goToday() {
    setYear(todayYear)
    setMonth(todayMonth - 1)
    setSelectedDate(today)
  }


  // Тухайн сарын эхний өдөр

  const firstDay =
    new Date(year, month, 1).getDay()

  // Даваа гарагаас эхэлдэг болгох

  const offset = (firstDay + 6) % 7


  // Тухайн сарын нийт хоног

  const daysInMonth =
    new Date(year, month + 1, 0).getDate()


  // Хуанлийн нийт нүд

  const totalCells =
    Math.ceil((offset + daysInMonth) / 7) * 7

  const cells = Array.from(
    { length: totalCells },
    (_, index) => index - offset + 1
  )


  // Хичээлээр шүүх

  const filteredTasks = tasks.filter(task =>
    courseFilter === 'all' ||
    String(task.course_id) === courseFilter
  )


  // Даалгавруудыг огноогоор бүлэглэх

  const tasksByDate = {}

  for (const task of filteredTasks) {

    const key = taskDate(task.due_at)

    if (!tasksByDate[key]) {
      tasksByDate[key] = []
    }

    tasksByDate[key].push(task)
  }


  const selectedTasks =
    tasksByDate[selectedDate] ?? []


  return (
    <>

      <section className={styles.calendarPanel}>

        {/* Calendar toolbar */}

        <div className={styles.toolbar}>

          <h2>
            {year} оны {month + 1} сар
          </h2>

          <div className={styles.controls}>

            <select
              aria-label="Хичээлээр шүүх"
              value={courseFilter}
              onChange={e => setCourseFilter(e.target.value)}
            >
              <option value="all">
                Бүх хичээл
              </option>

              {courses.map(course => (
                <option
                  key={course.id}
                  value={String(course.id)}
                >
                  {course.name}
                </option>
              ))}

            </select>

            <button onClick={goToday}>
              Өнөөдөр
            </button>

            <button
              aria-label="Өмнөх сар"
              onClick={() => changeMonth(-1)}
            >
              ‹
            </button>

            <button
              aria-label="Дараагийн сар"
              onClick={() => changeMonth(1)}
            >
              ›
            </button>

          </div>

        </div>


        {/* Weekdays */}

        <div className={styles.weekdays}>

          {weekdays.map(day => (
            <div key={day}>{day}</div>
          ))}

        </div>


        {/* Calendar grid */}

        <div className={styles.calendarGrid}>

          {cells.map((day, index) => {

            const valid =
              day > 0 && day <= daysInMonth

            if (!valid) {
              return (
                <div
                  key={index}
                  className={styles.emptyCell}
                />
              )
            }

            const key = dateKey(year, month, day)

            const dayTasks = tasksByDate[key] ?? []

            const isToday = key === today

            const isSelected = key === selectedDate

            return (
              <button
                key={index}
                type="button"
                aria-label={`${key}, ${dayTasks.length} даалгавар`}
                aria-pressed={isSelected}
                onClick={() => setSelectedDate(key)}
                className={[
                  styles.dayCell,
                  isToday ? styles.today : '',
                  isSelected ? styles.selected : ''
                ].join(' ')}
              >

                <span className={styles.dayNumber}>
                  {day}
                </span>

                <div className={styles.events}>

                  {dayTasks.slice(0, 2).map(task => (

                    <span
                      key={task.id}
                      title={task.title}
                      className={[
                        styles.event,
                        task.type === 'exam'
                          ? styles.exam
                          : styles.assignment,
                        task.isDone ? styles.done : ''
                      ].join(' ')}
                    >
                      {task.title}
                    </span>

                  ))}

                  {dayTasks.length > 2 && (
                    <span className={styles.more}>
                      +{dayTasks.length - 2} бусад
                    </span>
                  )}

                </div>

              </button>
            )
          })}

        </div>


        {/* Legend */}

        <div className={styles.legend}>

          <span>
            <i className={styles.blueDot} />
            Даалгавар
          </span>

          <span>
            <i className={styles.purpleDot} />
            Шалгалт
          </span>

          <span>
            <i className={styles.greenDot} />
            Дуусгасан
          </span>

        </div>

      </section>


      {/* Selected day's tasks */}

      <section className={styles.schedule}>

        <div className={styles.scheduleHeader}>

          <div>
            <h2>{selectedDate}</h2>
            <p>Тухайн өдрийн хуваарь</p>
          </div>

          <span>
            {selectedTasks.length} даалгавар
          </span>

        </div>

        {selectedTasks.length === 0 ? (

          <div className={styles.emptySchedule}>
            <span>✓</span>
            <p>Энэ өдөр даалгавар, шалгалт байхгүй.</p>
          </div>

        ) : (

          selectedTasks.map(task => (

            <Link
              key={task.id}
              href={`/courses/${task.course_id}`}
              className={styles.scheduleItem}
            >

              <div className={styles.time}>
                {taskTime(task.due_at)}
              </div>

              <div
                className={[
                  styles.indicator,
                  task.isDone
                    ? styles.greenDot
                    : task.type === 'exam'
                      ? styles.purpleDot
                      : styles.blueDot
                ].join(' ')}
              />

              <div className={styles.taskInfo}>

                <small>
                  {task.type === 'exam'
                    ? 'Шалгалт'
                    : 'Даалгавар'}
                </small>

                <h3>{task.title}</h3>

                <p>{task.courseName}</p>

              </div>

              {task.isDone && (
                <span className={styles.doneLabel}>
                  ✓ Дуусгасан
                </span>
              )}

              <span className={styles.arrow}>→</span>

            </Link>

          ))

        )}

      </section>

    </>
  )
}