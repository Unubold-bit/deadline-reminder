'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { removePushSubscription } from './push-actions'

export default function LogoutButton() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  async function logout() {
    setLoading(true)

    try {
      // 1. Push subscription цэвэрлэх
      try {
        if ('serviceWorker' in navigator) {
          const reg =
            await navigator.serviceWorker.getRegistration()

          const sub =
            await reg?.pushManager?.getSubscription()

          if (sub) {
            const endpoint = sub.endpoint

            await sub.unsubscribe()

            if (await reg.pushManager.getSubscription()) {
              throw new Error('Push бүртгэл цуцлагдсангүй')
            }

            const res =
              await removePushSubscription(endpoint)

            if (!res.ok) {
              throw new Error(res.error)
            }
          }
        }
      } catch (error) {
        const proceed = window.confirm(
          `Push бүртгэл цэвэрлэхэд алдаа гарлаа: ${
            error.message
          }. Мэдэгдэл үргэлжлэн ирж болзошгүй. Гарах уу?`
        )

        if (!proceed) return
      }

      // 2. Supabase бүртгэлээс гарах
      const { error } = await createClient()
        .auth.signOut({ scope: 'local' })

      if (error) throw error

      // 3. Login хуудас руу шилжих
      router.replace('/login')
      router.refresh()

    } catch (error) {
      alert(`Алдаа: ${error.message}`)

    } finally {
      setLoading(false)
    }
  }

  return (
    <button
      onClick={logout}
      disabled={loading}
    >
      {loading ? 'Гарч байна...' : 'Гарах'}
    </button>
  )
}