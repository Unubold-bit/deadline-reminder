import styles from '@/app/courses/[id]/detail.module.css'

export default function TaskCard({
  task,
  isOwner,
  isEnrolled,
  isDone,
  cancelTask,
  toggleDone
}) {
  const isExam = task.type === 'exam'

  const due = new Date(task.due_at).toLocaleString('mn-MN', {
    timeZone: 'Asia/Ulaanbaatar',
    dateStyle: 'medium',
    timeStyle: 'short',
  })

  return (
    <article
      className={`${styles.taskCard} ${
        task.cancelled ? styles.cancelled : ''
      }`}
    >

      <div className={styles.taskHeader}>

        <div
          className={
            isExam ? styles.examIcon : styles.taskIcon
          }
        >
          {isExam ? '▣' : '▤'}
        </div>

        <div className={styles.taskInfo}>

          <span className={styles.taskType}>
            {isExam ? 'ШАЛГАЛТ' : 'ДААЛГАВАР'}
          </span>

          <h3
            className={
              task.cancelled || isDone
                ? styles.crossed
                : ''
            }
          >
            {task.title}
          </h3>

          <p>◷ {due}</p>

        </div>

        <span
          className={
            task.cancelled
              ? styles.cancelledBadge
              : isDone
                ? styles.doneBadge
                : styles.activeBadge
          }
        >
          {task.cancelled
            ? 'Цуцлагдсан'
            : isDone
              ? 'Дуусгасан'
              : 'Идэвхтэй'}
        </span>

      </div>

      {task.description && (
        <p className={styles.description}>
          {task.description}
        </p>
      )}

      {!task.cancelled && (
        <div className={styles.taskFooter}>

          {isOwner && (
            <form action={cancelTask}>

              <input
                type="hidden"
                name="task_id"
                value={task.id}
              />

              <input
                type="hidden"
                name="course_id"
                value={task.course_id}
              />

              <button className={styles.dangerButton}>
                Цуцлах
              </button>

            </form>
          )}

          {!isOwner && isEnrolled && (
            <form action={toggleDone}>

              <input
                type="hidden"
                name="task_id"
                value={task.id}
              />

              <input
                type="hidden"
                name="course_id"
                value={task.course_id}
              />

              <input
                type="hidden"
                name="done"
                value={isDone ? 'false' : 'true'}
              />

              <button
                className={
                  isDone
                    ? styles.secondaryButton
                    : styles.primaryButton
                }
              >
                {isDone ? 'Буцаах' : '✓ Хийсэн'}
              </button>

            </form>
          )}

        </div>
      )}

    </article>
  )
}