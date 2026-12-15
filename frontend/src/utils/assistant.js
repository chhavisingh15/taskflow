import { day, priorities } from './tasks.js'

const words = text => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []

// Multinomial naive Bayes trained only on this workspace. Ignore unseen terms.
export function predict(tasks, title) {
  const vocabulary = new Set()
  const classes = priorities.map(priority => {
    const rows = tasks.filter(t=>t.priority===priority)
    const counts = new Map()
    let total = 0
    for (const row of rows) {
      for (const token of words(row.title)) {
        vocabulary.add(token)
        counts.set(token,(counts.get(token)||0)+1)
        total++
      }
    }
    return {priority,counts,total,size:rows.length}
  })
  const known = words(title).filter(token=>vocabulary.has(token))
  if (!known.length) return 'Medium'
  for (const c of classes) {
    c.score = Math.log((c.size+1)/(tasks.length+classes.length))
    for (const token of known) {
      c.score += Math.log(((c.counts.get(token)||0)+1)/(c.total+vocabulary.size))
    }
  }
  return classes.sort((a,b)=>b.score-a.score)[0].priority
}

// Estimate lateness from similar completed tasks, with Laplace smoothing.
export function lateRisk(tasks, task) {
  const peers = tasks.filter(t=>t.completed && t.priority===task.priority && t.project===task.project)
  if (peers.length<5) return null
  const late = peers.filter(t=>t.completed>t.due).length
  return {sample:peers.length,percent:Math.round(100*(late+1)/(peers.length+2))}
}

export function parseTask(text,tasks,today) {
  const date = text.match(/\b(today|tomorrow|\d{4}-\d\d-\d\d)\b/i)?.[0]
  const priority = text.match(/\b(high|low|medium)(?: priority)?\b/i)?.[0]
  const title = text.replace(date || '', '').replace(priority || '', '').replace(/\s+/g,' ').trim()
  let due = today
  if (date?.toLowerCase()==='tomorrow') due = day(1,today+'T12:00')
  else if (date && /^\d/.test(date)) due = date
  return {title,due,priority:priority ? priorities.find(p=>priority.toLowerCase().startsWith(p.toLowerCase())) : predict(tasks,title)}
}

// Prefer relevant prior examples, then use a transparent checklist template.
export function steps(title,tasks) {
  const tokens = new Set(words(title).filter(w=>w.length>3))
  const examples = tasks.filter(t=>t.completed && t.title!==title)
    .map(t=>({title:t.title,score:words(t.title).filter(w=>tokens.has(w)).length}))
    .filter(t=>t.score).sort((a,b)=>b.score-a.score)
  const outline = /test|code|fix|build|implement/i.test(title)
    ? ['Define expected behavior','Implement the smallest working change','Test edge cases']
    : ['List requirements','Prepare a first draft','Review and finalize']
  if (examples.length) outline.splice(1,0,'Check earlier work on “'+examples[0].title+'”')
  return outline.map(step=>'☐ '+step).join('\n')
}

