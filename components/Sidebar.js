'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import styles from './AppShell.module.css'

const menu = [
  { name: 'Нүүр хуудас', href: '/', icon: '⌂' },
  { name: 'Хичээлүүд', href: '/courses', icon: '▤' },
  { name: 'Даалгавар', href: '/tasks', icon: '▣' },
  { name: 'Хуанли', href: '/calendar', icon: '▦' },
  { name: 'Мэдэгдэл', href: '/notifications', icon: '♧' },
  { name: 'Тохиргоо', href: '/settings', icon: '⚙' },
] 

export default function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className={styles.sidebar}>

      <div className={styles.logo}>
        <div className={styles.logoIcon}>D</div>

        <div>
          <h2>Deadline</h2>
          <span>Reminder</span>
        </div>
      </div>

      <p className={styles.menuTitle}>
        ҮНДСЭН ЦЭС
      </p>

      <nav className={styles.navigation}>
        {menu.map((item) => {
          const isActive =
            item.href === '/'
              ? pathname === '/'
              : pathname === item.href ||
                pathname.startsWith(item.href + '/')

          return (
            <Link
              key={item.href}
              href={item.href}
              className={
                isActive
                  ? styles.activeLink
                  : styles.navLink
              }
            >
              <span className={styles.icon}>
                {item.icon}
              </span>

              {item.name}
            </Link>
          )
        })}
      </nav>

      <div className={styles.sidebarFooter}>
        Deadline Reminder © 2026
      </div>

    </aside>
  )
}