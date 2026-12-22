'use client'

import { usePathname } from 'next/navigation'
import Sidebar from './Sidebar'
import styles from './AppShell.module.css'

export default function AppShell({ children }) {
  const pathname = usePathname()

  if (pathname === '/login') {
    return children
  }

  return (
    <div className={styles.layout}>

      <Sidebar />

      <div className={styles.mainArea}>

        <header className={styles.header}>
          <span>Deadline Reminder</span>
        </header>

        <div className={styles.content}>
          {children}
        </div>

      </div>

    </div>
  )
}