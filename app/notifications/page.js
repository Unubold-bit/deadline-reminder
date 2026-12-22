import { Suspense } from 'react'
import { connection } from 'next/server'
import { redirect } from 'next/navigation'

import { createClient } from '@/lib/supabase/server'
import NotificationList from '@/components/NotificationList'
import PushButton from '../push-button'

import styles from './notifications.module.css'


async function NotificationsContent() {

  await connection()

  const supabase = await createClient()

  const {
    data: { user }
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')


  const { data, error } = await supabase
    .from('notifications')
    .select(`
      id,
      task_id,
      message,
      status,
      sent_at,
      read_at,
      task:tasks(course_id)
    `)
    .eq('user_id', user.id)
    .eq('status', 'sent')
    .order('sent_at', {
      ascending: false,
      nullsFirst: false
    })

  if (error) {
    return <p>Мэдэгдэл уншихад алдаа гарлаа.</p>
  }

  const notifications = (data ?? []).map(item => ({
  ...item,
  formattedDate: item.sent_at
    ? new Date(item.sent_at).toLocaleString('mn-MN', {
        timeZone: 'Asia/Ulaanbaatar',
        dateStyle: 'medium',
        timeStyle: 'short'
      })
    : 'Огноо тодорхойгүй'
  }))


  return (
    <main className={styles.container}>

      <section className={styles.heading}>

        <span className={styles.eyebrow}>
          МЭДЭГДЛИЙН ТӨВ
        </span>

        <h1>Мэдэгдлүүд</h1>

        <p>
          Даалгавар, шалгалтын сануулгуудаа хянаарай.
        </p>

      </section>


      {/* Web Push */}

      <section className={styles.pushPanel}>

        <div className={styles.pushHeader}>

          <div className={styles.pushIcon}>
            ♧
          </div>

          <div>
            <h2>Push мэдэгдэл</h2>

            <p>
              Хөтчөөр дамжуулан автомат сануулга аваарай.
            </p>
          </div>

        </div>

        <div className={styles.pushActions}>
          <PushButton />
        </div>

      </section>


      <NotificationList
        notifications={notifications}
      />

    </main>
  )
}


export default function NotificationsPage() {
  return (
    <Suspense fallback={<p>Ачаалж байна...</p>}>
      <NotificationsContent />
    </Suspense>
  )
}