'use client'

import { useState } from 'react'
import { useFormStatus } from 'react-dom'
import Link from 'next/link'

import {
  markAsRead,
  markAllAsRead
} from '@/app/notifications/actions'

import styles from '@/app/notifications/notifications.module.css'


function formatDate(date) {

  if (!date) return 'Огноо тодорхойгүй'

  return new Date(date).toLocaleString('mn-MN', {
    timeZone: 'Asia/Ulaanbaatar',
    dateStyle: 'medium',
    timeStyle: 'short'
  })
}


function ReadButton({ all = false }) {

  const { pending } = useFormStatus()

  return (
    <button
      type="submit"
      disabled={pending}
      className={styles.readButton}
    >
      {pending
        ? 'Түр хүлээнэ үү...'
        : all
          ? '✓ Бүгдийг уншсан болгох'
          : '✓ Уншсан'}
    </button>
  )
}


export default function NotificationList({
  notifications
}) {

  const [filter, setFilter] = useState('all')


  const unread = notifications.filter(
    item => !item.read_at
  )

  const read = notifications.filter(
    item => Boolean(item.read_at)
  )


  const filteredNotifications = notifications.filter(
    item => {

      if (filter === 'unread') {
        return !item.read_at
      }

      if (filter === 'read') {
        return Boolean(item.read_at)
      }

      return true
    }
  )


  const filters = [
    { label: 'Бүгд', value: 'all' },
    { label: 'Уншаагүй', value: 'unread' },
    { label: 'Уншсан', value: 'read' }
  ]


  return (
    <>

      {/* Statistics */}

      <section className={styles.stats}>

        <article className={styles.stat}>
          <p>Нийт мэдэгдэл</p>
          <h2>{notifications.length}</h2>
        </article>

        <article className={styles.stat}>
          <p>Уншаагүй</p>
          <h2 className={styles.blue}>
            {unread.length}
          </h2>
        </article>

        <article className={styles.stat}>
          <p>Уншсан</p>
          <h2 className={styles.green}>
            {read.length}
          </h2>
        </article>

      </section>


      {/* Toolbar */}

      <section className={styles.toolbar}>

        <div className={styles.tabs}>

          {filters.map(item => (
            <button
              key={item.value}
              type="button"
              aria-pressed={filter === item.value}
              className={
                filter === item.value
                  ? styles.activeTab
                  : styles.tab
              }
              onClick={() => setFilter(item.value)}
            >
              {item.label}

              {item.value === 'unread' &&
                ` (${unread.length})`}
            </button>
          ))}

        </div>

        {unread.length > 0 && (
          <form action={markAllAsRead}>
            <ReadButton all />
          </form>
        )}

      </section>


      {/* Notification list */}

      <section className={styles.list}>

        {filteredNotifications.length === 0 ? (

          <div className={styles.empty}>

            <span>♧</span>

            <h3>Мэдэгдэл байхгүй</h3>

            <p>
              {filter === 'unread'
                ? 'Бүх мэдэгдлээ уншсан байна.'
                : 'Одоогоор харуулах мэдэгдэл алга.'}
            </p>

          </div>

        ) : (

          filteredNotifications.map(item => {

            const isRead = Boolean(item.read_at)

            const courseId = item.task?.course_id

            return (
              <article
                key={item.id}
                className={`${styles.notification} ${
                  !isRead ? styles.unread : ''
                }`}
              >

                <div className={styles.notificationHeader}>

                  <div className={styles.notificationIcon}>
                    ♧
                  </div>

                  <div className={styles.notificationInfo}>

                    <h3>Даалгаврын сануулга</h3>

                    <p>{item.message}</p>

                    <small>
                      {formatDate(item.sent_at)}
                    </small>

                  </div>

                  {!isRead && (
                    <span
                      className={styles.unreadDot}
                      aria-label="Уншаагүй"
                    />
                  )}

                </div>


                <div className={styles.notificationFooter}>

                  {courseId && (
                    <Link
                      href={`/courses/${courseId}`}
                      className={styles.courseLink}
                    >
                      Хичээл рүү очих →
                    </Link>
                  )}

                  {!isRead ? (

                    <form action={markAsRead}>

                      <input
                        type="hidden"
                        name="notification_id"
                        value={item.id}
                      />

                      <ReadButton />

                    </form>

                  ) : (

                    <span className={styles.readLabel}>
                      ✓ Уншсан
                    </span>

                  )}

                </div>

              </article>
            )
          })

        )}

      </section>

    </>
  )
}