const STATUS = [
  ['todo', 'To do'],
  ['in-progress', 'In progress'],
  ['done', 'Done'],
];

export default function StatsPanel({ stats }) {
  if (!stats) return <aside className="stats" aria-busy="true"><div className="skeleton" /></aside>;
  const pct = stats.completionRate;
  return (
    <aside className="stats" aria-label="Task statistics">
      <div className="ring" style={{ '--pct': pct }} role="img" aria-label={`${pct}% of tasks complete`}>
        <strong>{pct}%</strong>
        <span>complete</span>
      </div>
      <dl className="stat-list">
        <div><dt>Total</dt><dd>{stats.total}</dd></div>
        {STATUS.map(([k, label]) => (
          <div key={k}><dt>{label}</dt><dd>{stats.byStatus[k]}</dd></div>
        ))}
        <div className={stats.overdue ? 'is-alert' : ''}><dt>Overdue</dt><dd>{stats.overdue}</dd></div>
      </dl>
      <div>
        <h3>By priority</h3>
        {['high', 'medium', 'low'].map((p) => (
          <div className="bar-row" key={p}>
            <span>{p}</span>
            <div className="bar"><i className={`p-${p}`} style={{ width: `${stats.total ? (stats.byPriority[p] / stats.total) * 100 : 0}%` }} /></div>
            <b>{stats.byPriority[p]}</b>
          </div>
        ))}
      </div>
    </aside>
  );
}
