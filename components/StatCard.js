export default function StatCard({
  title,
  value,
  icon,
  color
}) {
  return (
    <article className="stat-card">

      <div
        className="stat-icon"
        style={{
          color: color,
          backgroundColor: `${color}15`
        }}
      >
        {icon}
      </div>

      <p>{title}</p>

      <h2>{value}</h2>

    </article>
  )
}