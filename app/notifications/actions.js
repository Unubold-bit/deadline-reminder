'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'


export async function markAsRead(formData) {

  const id = Number(formData.get('notification_id'))

  if (!Number.isSafeInteger(id) || id <= 0) {
    return
  }

  const supabase = await createClient()

  const {
    data: { user }
  } = await supabase.auth.getUser()

  if (!user) return

  const { error } = await supabase
    .from('notifications')
    .update({
      read_at: new Date().toISOString()
    })
    .eq('id', id)
    .eq('user_id', user.id)
    .eq('status', 'sent')
    .is('read_at', null)

  if (error) {
    throw new Error('Мэдэгдэл шинэчлэхэд алдаа гарлаа.')
  }

  revalidatePath('/notifications')
  revalidatePath('/')
}


export async function markAllAsRead() {

  const supabase = await createClient()

  const {
    data: { user }
  } = await supabase.auth.getUser()

  if (!user) return

  const { error } = await supabase
    .from('notifications')
    .update({
      read_at: new Date().toISOString()
    })
    .eq('user_id', user.id)
    .eq('status', 'sent')
    .is('read_at', null)

  if (error) {
    throw new Error('Мэдэгдлүүд шинэчлэхэд алдаа гарлаа.')
  }

  revalidatePath('/notifications')
  revalidatePath('/')
}