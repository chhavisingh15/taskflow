export const statuses = ['To Do', 'In Progress', 'Completed']
export const priorities = ['High', 'Medium', 'Low']
export const projects = ['Website Redesign', 'Mobile App', 'Personal']
export const colors = ['#7857ee', '#3689f6', '#f6a33c']

// Use local calendar days so deadlines do not shift at UTC midnight.
export function day(offset = 0, base = new Date()) {
  const date = new Date(base)
  date.setDate(date.getDate() + offset)
  return [date.getFullYear(), date.getMonth()+1, date.getDate()]
    .map(n => String(n).padStart(2, '0')).join('-')
}

export function matches(task, filter, today) {
  switch (filter) {
    case 'Pending': return task.status !== 'Completed'
    case 'Overdue': return task.status !== 'Completed' && task.due < today
    case 'Today': return task.due === today
    case 'All': return true
    default: return task.status === filter || task.project === filter
  }
}

export function summarize(tasks, today) {
  const count = filter => tasks.filter(t => matches(t, filter, today)).length
  return Object.fromEntries(['All', 'Completed', 'Pending', 'Overdue', ...statuses.slice(0,2)]
    .map(key => [key, count(key)]))
}

export function history(tasks, today, period) {
  const count = date => tasks.filter(t => t.completed === date).length
  return Array.from({length: 7}, (_, i) => {
    const date = day(i - 6 - period * 7, today + 'T12:00')
    return { date, label: new Date(date+'T12:00').toLocaleDateString('en-US',{weekday:'short'}),
      current: count(date), previous: count(day(-7, date+'T12:00')) }
  })
}
