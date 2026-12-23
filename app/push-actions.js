'use server'

import { setVapidDetails, sendNotification } from 'web-push'
import { createClient } from '@/lib/supabase/server'

export async function savePushSubscription({ endpoint, p256dh, auth }) {
  if (!endpoint || !p256dh || !auth) {
    return { ok: false, error: 'Мэдээлэл дутуу' }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Нэвтрээгүй' }

  const { error } = await supabase
    .from('push_subscriptions')
    .upsert({ user_id: user.id, endpoint, p256dh, auth }, { onConflict: 'endpoint' })

  if (error) return { ok: false, error: error.message }
  return { ok: true }
}

export async function sendTestPush() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Нэвтрээгүй' }

  const { data: subs, error } = await supabase
    .from('push_subscriptions')
    .select('id, endpoint, p256dh, auth')
    .eq('user_id', user.id)

  if (error) {
    return {
      ok: false,
      error: error.message,
      code: error.code,
    }
  }
  if (!subs?.length) return { ok: false, error: 'Бүртгэл алга. Эхлээд мэдэгдэл асаа' }

  setVapidDetails(
    process.env.VAPID_SUBJECT,
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  )

  const payload = JSON.stringify({
    title: 'Туршилт',
    body: 'Мэдэгдэл ажиллаж байна 🎉',
    url: '/',
  })

  let sent = 0
  for (const s of subs) {
    try {
      await sendNotification(
        { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        payload
      )
      sent++
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) {
        // хөтөч бүртгэлээ цуцалсан: хаягийг устгана
        await supabase.from('push_subscriptions').delete().eq('id', s.id)
      } else {
        return { ok: false, error: `${e.statusCode ?? ''} ${e.message}` }
      }
    }
  }
  return { ok: sent > 0, sent }
}

export async function removePushSubscription(endpoint) {
  if (typeof endpoint !== 'string' || !endpoint) {
    return { ok: false, error: 'Endpoint байхгүй' }
  }

  const supabase = await createClient()

  const {
    data: { user }
  } = await supabase.auth.getUser()

  if (!user) {
    return { ok: false, error: 'Нэвтрээгүй' }
  }

  const { error } = await supabase
    .from('push_subscriptions')
    .delete()
    .eq('user_id', user.id)
    .eq('endpoint', endpoint)

  if (error) {
    return {
      ok: false,
      error: error.message,
      code: error.code
    }
  }

  return { ok: true }
}