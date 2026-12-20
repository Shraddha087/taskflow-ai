import { DEFAULT_FILTERS } from '../hooks/useTasks';

export default function FilterBar({ filters, setFilters, categories, hasFilters }) {
  const set = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value }));
  return (
    <div className="filters" role="search">
      <input type="search" placeholder="Search tasks" aria-label="Search tasks" value={filters.search} onChange={set('search')} />
      <select aria-label="Filter by status" value={filters.status} onChange={set('status')}>
        <option value="">Any status</option>
        <option value="todo">To do</option>
        <option value="in-progress">In progress</option>
        <option value="done">Done</option>
      </select>
      <select aria-label="Filter by priority" value={filters.priority} onChange={set('priority')}>
        <option value="">Any priority</option>
        <option value="high">High</option>
        <option value="medium">Medium</option>
        <option value="low">Low</option>
      </select>
      <select aria-label="Filter by category" value={filters.category} onChange={set('category')}>
        <option value="">Any category</option>
        {categories.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
      </select>
      <select
        aria-label="Sort tasks"
        value={`${filters.sortBy}:${filters.order}`}
        onChange={(e) => { const [sortBy, order] = e.target.value.split(':'); setFilters((f) => ({ ...f, sortBy, order })); }}
      >
        <option value="createdAt:desc">Newest first</option>
        <option value="createdAt:asc">Oldest first</option>
        <option value="deadline:asc">Deadline: soonest</option>
        <option value="deadline:desc">Deadline: latest</option>
        <option value="priority:desc">Priority: high to low</option>
        <option value="priority:asc">Priority: low to high</option>
        <option value="title:asc">Title A–Z</option>
      </select>
      {hasFilters && <button className="btn btn-quiet" onClick={() => setFilters(DEFAULT_FILTERS)}>Clear filters</button>}
    </div>
  );
}
