'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

async function currentUser(supabase) {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return user
}

export async function enroll(formData) {
  const courseId = Number(formData.get('course_id'))
  if (!courseId) return

  const supabase = await createClient()
  const user = await currentUser(supabase)
  if (!user) return

  const { error } = await supabase
    .from('enrollments')
    .insert({ user_id: user.id, course_id: courseId })

  if (error) console.error('enroll:', error.message)
  revalidatePath(`/courses/${courseId}`)
}

export async function createTask(formData) {
  const courseId = Number(formData.get('course_id'))
  const title = String(formData.get('title') || '').trim()
  const description = String(formData.get('description') || '').trim()
  const type = formData.get('type') === 'exam' ? 'exam' : 'assignment'
  const due = String(formData.get('due') || '')

  // "2026-12-20T14:30" -> Монголын цаг (UTC+8) гэж тайлбарлана
  const dueAt = new Date(`${due}:00+08:00`)
  if (!courseId || !title || isNaN(dueAt)) return

  const supabase = await createClient()
  const user = await currentUser(supabase)
  if (!user) return

  const { error } = await supabase.from('tasks').insert({
    course_id: courseId,
    created_by: user.id,
    title,
    type,
    description: description || null,
    due_at: dueAt.toISOString(),
  })

  if (error) console.error('createTask:', error.message)
  revalidatePath(`/courses/${courseId}`)
}

export async function cancelTask(formData) {
  const taskId = Number(formData.get('task_id'))
  const courseId = Number(formData.get('course_id'))
  if (!taskId) return

  const supabase = await createClient()
  const user = await currentUser(supabase)
  if (!user) return

  const { error } = await supabase
    .from('tasks')
    .update({ cancelled: true })
    .eq('id', taskId)

  if (error) console.error('cancelTask:', error.message)
  revalidatePath(`/courses/${courseId}`)
}

export async function toggleDone(formData) {
  const taskId = Number(formData.get('task_id'))
  const courseId = Number(formData.get('course_id'))
  const done = formData.get('done') === 'true'
  if (!taskId) return

  const supabase = await createClient()
  const user = await currentUser(supabase)
  if (!user) return

  const { error } = await supabase.from('task_progress').upsert(
    {
      user_id: user.id,
      task_id: taskId,
      done,
      marked_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,task_id' }
  )

  if (error) console.error('toggleDone:', error.message)
  revalidatePath(`/courses/${courseId}`)
}