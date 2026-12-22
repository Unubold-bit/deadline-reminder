import { timingSafeEqual } from 'node:crypto'
import { setVapidDetails, sendNotification } from 'web-push'
import { createAdminClient } from '@/lib/supabase/admin'

const TZ_OFFSET_MS = 8 * 60 * 60 * 1000 // Монгол UTC+8

function authorized(request) {
  const header = request.headers.get('authorization') || ''
  const expected = `Bearer ${process.env.CRON_SECRET}`
  const a = Buffer.from(header)
  const b = Buffer.from(expected)
  return process.env.CRON_SECRET && a.length === b.length && timingSafeEqual(a, b)
}

// Сануулах мөчийг (UTC) тооцно: хугацааны өдрөөс days_before хоногийн өмнө, preferred_time цагт
function remindAtUtc(dueAt, daysBefore, preferredTime) {
  const local = new Date(dueAt.getTime() + TZ_OFFSET_MS)
  const [hh, mm] = preferredTime.split(':').map(Number)
  const localMs = Date.UTC(
    local.getUTCFullYear(),
    local.getUTCMonth(),
    local.getUTCDate() - daysBefore,
    hh,
    mm
  )
  return new Date(localMs - TZ_OFFSET_MS)
}

function formatDue(date) {
  return date.toLocaleString('en-GB', {
    timeZone: 'Asia/Ulaanbaatar',
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

async function createReminders(admin, now) {
  const horizon = new Date(now.getTime() + 31 * 24 * 60 * 60 * 1000)

  const { data: tasks, error: tasksError } = await admin
    .from('tasks')
    .select('id, course_id, title, type, due_at')
    .eq('cancelled', false)
    .gt('due_at', now.toISOString())
    .lte('due_at', horizon.toISOString())
  if (tasksError) console.error('tasks query:', tasksError.message)
  if (!tasks?.length) return 0

  const taskIds = tasks.map((t) => t.id)
  const courseIds = [...new Set(tasks.map((t) => t.course_id))]

  const [{ data: enrollments }, { data: settings }, { data: progress }, { data: existing }] =
    await Promise.all([
      admin.from('enrollments').select('user_id, course_id').in('course_id', courseIds),
      admin.from('notification_settings').select('user_id, days_before, preferred_time'),
      admin.from('task_progress').select('user_id, task_id').eq('done', true).in('task_id', taskIds),
      admin.from('notifications').select('task_id, user_id').eq('kind', 'reminder').in('task_id', taskIds),
    ])

  const settingsByUser = new Map((settings ?? []).map((s) => [s.user_id, s]))
  const doneKeys = new Set((progress ?? []).map((p) => `${p.task_id}:${p.user_id}`))
  const sentKeys = new Set((existing ?? []).map((n) => `${n.task_id}:${n.user_id}`))

  const rows = []
  for (const task of tasks) {
    const due = new Date(task.due_at)
    for (const e of (enrollments ?? []).filter((x) => x.course_id === task.course_id)) {
      const key = `${task.id}:${e.user_id}`
      if (doneKeys.has(key) || sentKeys.has(key)) continue

      const s = settingsByUser.get(e.user_id) ?? { days_before: 1, preferred_time: '09:00:00' }
      const at = remindAtUtc(due, s.days_before, s.preferred_time)
      if (now < at) continue

      rows.push({
        task_id: task.id,
        user_id: e.user_id,
        kind: 'reminder',
        message: `${task.type === 'exam' ? 'Шалгалт' : 'Даалгавар'} «${task.title}»: ${formatDue(due)} хүртэл`,
      })
    }
  }

  if (!rows.length) return 0
  const { error } = await admin.from('notifications').insert(rows)
  if (error) {
    console.error('createReminders:', error.message)
    return 0
  }
  return rows.length
}

async function sendPending(admin, now) {

  // 1. Хүлээгдэж буй идэвхтэй сануулгууд

  const { data: pending, error: pendingError } = await admin
    .from('notifications')
    .select(`
      id,
      user_id,
      task_id,
      message,
      task:tasks!inner(course_id, due_at, cancelled)
    `)
    .eq('status', 'pending')
    .eq('kind', 'reminder')
    .eq('task.cancelled', false)
    .gt('task.due_at', now.toISOString())
    .order('id')
    .limit(200)

  if (pendingError) {
    throw new Error(pendingError.message)
  }

  if (!pending?.length) return 0


  // 2. Даалгавраа хийсэн хэрэглэгчдийг шалгах

  const taskIds = [...new Set(
    pending.map(n => n.task_id)
  )]

  const userIds = [...new Set(
    pending.map(n => n.user_id)
  )]

  const { data: progress, error: progressError } = await admin
    .from('task_progress')
    .select('user_id, task_id')
    .eq('done', true)
    .in('task_id', taskIds)
    .in('user_id', userIds)

  if (progressError) {
    throw new Error(progressError.message)
  }

  const doneKeys = new Set(
    (progress ?? []).map(
      p => `${p.task_id}:${p.user_id}`
    )
  )


  // 3. Push бүртгэлүүдийг авах

  const { data: subs, error: subsError } = await admin
    .from('push_subscriptions')
    .select('id, user_id, endpoint, p256dh, auth')
    .in('user_id', userIds)

  if (subsError) {
    throw new Error(subsError.message)
  }

  if (!subs?.length) return 0


  // 4. VAPID тохиргоо

  setVapidDetails(
    process.env.VAPID_SUBJECT,
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  )

  let sent = 0


  // 5. Мэдэгдэл бүрийг илгээх

  for (const n of pending) {

    const key = `${n.task_id}:${n.user_id}`

    // Даалгавраа хийсэн бол сануулахгүй

    if (doneKeys.has(key)) continue

    const userSubs = subs.filter(
      s => s.user_id === n.user_id
    )

    // Push бүртгэлгүй бол pending хэвээр үлдээнэ

    if (!userSubs.length) continue


    const payload = JSON.stringify({
      title: 'Deadline Reminder',
      body: n.message,
      url: `/courses/${n.task.course_id}`,
    })

    let delivered = 0


    for (const s of userSubs) {

      try {
        await sendNotification(
          {
            endpoint: s.endpoint,
            keys: {
              p256dh: s.p256dh,
              auth: s.auth,
            },
          },
          payload
        )

        delivered++

      } catch (error) {

        if (
          error.statusCode === 404 ||
          error.statusCode === 410
        ) {

          // Хүчингүй болсон subscription устгах

          const { error: deleteError } = await admin
            .from('push_subscriptions')
            .delete()
            .eq('id', s.id)

          if (deleteError) {
            console.error(
              'Subscription cleanup failed:',
              deleteError.message
            )
          }

        } else {

          console.error(
            'Push failed:',
            error.statusCode ?? 'unknown'
          )

        }
      }
    }


    // 6. Нэг ч Push амжилттай болоогүй

    if (delivered === 0) continue


    // 7. Амжилттай илгээсэн төлөв хадгалах

    const { error: updateError } = await admin
      .from('notifications')
      .update({
        status: 'sent',
        sent_at: new Date().toISOString(),
      })
      .eq('id', n.id)
      .eq('status', 'pending')

    if (updateError) {
      throw new Error(updateError.message)
    }

    sent++
  }

  return sent
}
export async function GET(request) {
  if (!authorized(request)) {
    return Response.json({ error: 'unauthorized' }, { status: 401 })
  }

  const admin = createAdminClient()
  const now = new Date()

  const created = await createReminders(admin, now)
  const sent = await sendPending(admin, now)

  return Response.json({ created, sent })
}