'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export async function createCourse(formData) {
  const name = String(formData.get('name') || '').trim()
  if (!name) return

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return

  const { error } = await supabase
    .from('courses')
    .insert({ name, teacher_id: user.id })

  if (error) console.error('createCourse:', error.message)
  revalidatePath('/courses')
}