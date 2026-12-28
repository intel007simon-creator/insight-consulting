'use client'
import { useEffect, useState } from 'react'
import { ADMIN_UID } from './adminUid'
import { getAuthClient } from './firebase'

// 로그인한 관리자. 확인 중이면 undefined, 관리자가 아니면 null
export function useAdminUser() {
  const [user, setUser] = useState(undefined)
  useEffect(() => {
    let unsub = () => {}
    let gone = false
    import('firebase/auth').then(({ onAuthStateChanged }) => {
      if (!gone) unsub = onAuthStateChanged(getAuthClient(), (u) => setUser(u?.uid === ADMIN_UID ? u : null))
    })
    return () => { gone = true; unsub() }
  }, [])
  return user
}
