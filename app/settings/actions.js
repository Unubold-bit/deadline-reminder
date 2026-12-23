'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function saveSettings(previousState, formData) {

  const supabase = await createClient()

  const {
    data: { user }
  } = await supabase.auth.getUser()

  if (!user) {
    return {
      success: false,
      message: 'Та нэвтэрнэ үү.'
    }
  }

  const daysBefore = Number(formData.get('days_before'))
  const preferredTime = formData.get('preferred_time')

  // Оруулсан утгуудыг шалгах

  if (
    !Number.isInteger(daysBefore) ||
    daysBefore < 1 ||
    daysBefore > 30
  ) {
    return {
      success: false,
      message: '1-30 хоногийн хооронд утга оруулна уу.'
    }
  }

  if (
    typeof preferredTime !== 'string' ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(preferredTime)
  ) {
    return {
      success: false,
      message: 'Цагийн утга буруу байна.'
    }
  }

  const { error } = await supabase
    .from('notification_settings')
    .upsert(
      {
        user_id: user.id,
        days_before: daysBefore,
        preferred_time: preferredTime + ':00'
      },
      {
        onConflict: 'user_id'
      }
    )

  if (error) {
    console.error('Settings error:', error.message)

    return {
      success: false,
      message: 'Тохиргоо хадгалахад алдаа гарлаа.'
    }
  }

  revalidatePath('/settings')

  return {
    success: true,
    message: 'Тохиргоо амжилттай хадгалагдлаа.'
  }
}

export async function updateProfile(previousState, formData) {

  const supabase = await createClient()

  const {
    data: { user }
  } = await supabase.auth.getUser()

  if (!user) {
    return {
      success: false,
      message: 'Та нэвтэрнэ үү.'
    }
  }

  const name = String(formData.get('name') ?? '').trim()
  const groupName = String(formData.get('group_name') ?? '').trim()

  if (!name || name.length > 100 || groupName.length > 50) {
    return {
      success: false,
      message: 'Мэдээллээ зөв оруулна уу.'
    }
  }

  const { data, error } = await supabase
    .from('profiles')
    .update({
      name: name,
      group_name: groupName || null
    })
    .eq('id', user.id)
    .select('id')
    .single()

  if (error || !data) {
    return {
      success: false,
      message: 'Профайл шинэчлэхэд алдаа гарлаа.'
    }
  }

  revalidatePath('/settings')
  revalidatePath('/')

  return {
    success: true,
    message: 'Профайл амжилттай шинэчлэгдлээ.'
  }
}

export async function changePassword(previousState, formData) {

  const supabase = await createClient()

  const {
    data: { user }
  } = await supabase.auth.getUser()

  if (!user) {
    return {
      success: false,
      message: 'Та нэвтэрнэ үү.'
    }
  }

  const currentPassword = formData.get('current_password')
  const newPassword = formData.get('new_password')
  const confirmPassword = formData.get('confirm_password')

  if (
    typeof currentPassword !== 'string' ||
    typeof newPassword !== 'string' ||
    typeof confirmPassword !== 'string' ||
    !currentPassword
  ) {
    return {
      success: false,
      message: 'Бүх талбарыг бөглөнө үү.'
    }
  }

  if (newPassword.length < 12) {
    return {
      success: false,
      message: 'Нууц үг хамгийн багадаа 12 тэмдэгт байна.'
    }
  }

  if (newPassword !== confirmPassword) {
    return {
      success: false,
      message: 'Шинэ нууц үг хоорондоо таарахгүй байна.'
    }
  }

  if (currentPassword === newPassword) {
    return {
      success: false,
      message: 'Шинэ нууц үг өмнөхөөсөө өөр байх ёстой.'
    }
  }
  
  const { error } = await supabase.auth.updateUser({
    current_password: currentPassword,
    password: newPassword
  })

  if (error) {

    if (error.code === 'reauthentication_needed') {
      return {
        success: false,
        message: 'Дахин нэвтэрсний дараа оролдоно уу.'
      }
    }

    return {
      success: false,
      message: 'Нууц үг солих боломжгүй байна. Одоогийн нууц үг болон шинэ нууц үгийн шаардлагыг шалгана уу.'
    }
  }

  return {
    success: true,
    message: 'Нууц үг амжилттай солигдлоо.'
  }
}