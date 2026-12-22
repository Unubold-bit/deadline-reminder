'use client'

import { useState } from 'react'
import { savePushSubscription, sendTestPush } from './push-actions'

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(base64)
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)))
}

export default function PushButton() {
  const [status, setStatus] = useState('')

  async function enable() {
  try {
    if (
      !('serviceWorker' in navigator) ||
      !('PushManager' in window)
    ) {
      setStatus('Энэ хөтөч Web Push дэмжихгүй байна')
      return
    }

    const permission = await Notification.requestPermission()

    if (permission !== 'granted') {
      setStatus('Мэдэгдлийн зөвшөөрөл өгөөгүй байна')
      return
    }

    setStatus('Бүртгэж байна...')

    await navigator.serviceWorker.register('/sw.js')

    const reg = await navigator.serviceWorker.ready

    function subscribe() {
      return reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(
          process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
        ),
      })
    }

    async function save(sub) {
      const json = sub.toJSON()

      return savePushSubscription({
        endpoint: json.endpoint,
        p256dh: json.keys.p256dh,
        auth: json.keys.auth,
      })
    }

    let sub = await reg.pushManager.getSubscription()
    const hadSubscription = Boolean(sub)

    if (!sub) {
      sub = await subscribe()
    }

    let res = await save(sub)

    // Хуучин subscription эрхийн зөрчил үүсгэвэл
    if (
      !res.ok &&
      hadSubscription &&
      res.code === '42501'
    ) {
      await sub.unsubscribe()

      if (await reg.pushManager.getSubscription()) {
        throw new Error('Хуучин бүртгэл цуцлагдсангүй')
      }

      sub = await subscribe()
      res = await save(sub)
    }

    setStatus(
      res.ok
        ? 'Мэдэгдэл аслаа ✅'
        : `Алдаа: ${res.error}`
    )

    } catch (error) {
        setStatus(`Алдаа: ${error.message}`)
    }
  }

  async function test() {
    setStatus('Илгээж байна...')
    const res = await sendTestPush()
    setStatus(res.ok ? `Илгээлээ (${res.sent}) ✅` : `Алдаа: ${res.error}`)
  }

  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
      <button onClick={enable}>🔔 Мэдэгдэл асаах</button>
      <button onClick={test}>🧪 Туршилтын мэдэгдэл</button>
      {status && <span>{status}</span>}
    </div>
  )
}