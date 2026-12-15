import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Reports } from '../components/Reports'
import { day, priorities, statuses, history } from '../utils/tasks'
import { parseTask, lateRisk } from '../utils/assistant'

export function Board() {
  const {tasks,save,edit,today} = useOutletContext()
  const [draft,setDraft] = useState('')
  const suggestion = parseTask(draft,tasks,today)
  function drop(e,status) {
    e.preventDefault()
    const task = tasks.find(t=>t.id===e.dataTransfer.getData('text/plain'))
    if (task && task.status!==status) save({...task,status})
  }
  return <>
    <div className="heading"><h1>Task board</h1><button className="primary" onClick={()=>edit({})}>New task</button></div>
    <form className="card fields" onSubmit={e=>{e.preventDefault();edit(suggestion)}}>
      <label>Quick add<input placeholder="Prepare report tomorrow high priority" value={draft} maxLength={120} onChange={e=>setDraft(e.target.value)}/></label>
      <div className="flex justify-between items-center gap-2">
        <p>{draft ? suggestion.due+' · '+suggestion.priority : 'Priority suggestions learn from your task titles.'}</p>
        <button disabled={!suggestion.title} className="primary">Review task</button>
      </div>
    </form>
    <div className="board">{statuses.map(status=>{
      const rows = tasks.filter(t=>t.status===status)
      return <section key={status} className="card lane" onDragOver={e=>e.preventDefault()} onDrop={e=>drop(e,status)}>
        <h2>{status} <span>{rows.length}</span></h2>
        {rows.map(t=><article key={t.id} draggable onDragStart={e=>e.dataTransfer.setData('text/plain',t.id)}>
          <button className="text-left" onClick={()=>edit(t)}>{t.title}</button>
          <small>{t.project} · {t.due}</small>
          <div className="flex justify-between items-center gap-1 flex-wrap mt-3">
            <span className={'tag '+t.priority}>{t.priority}</span>
            <select aria-label={'Move '+t.title} value={status} onChange={e=>save({...t,status:e.target.value})}>
              {statuses.map(s=><option key={s}>{s}</option>)}
            </select>
          </div>
        </article>)}
      </section>
    })}</div>
  </>
}

export function Calendar() {
  const {tasks,today,edit} = useOutletContext()
  const [selected,setSelected] = useState(today)
  const start = new Date(selected.slice(0,7)+'-01T12:00')
  const month = start.getMonth()
  const change = n=>setSelected(day(0,new Date(start.getFullYear(),month+n,1)))
  const rows = tasks.filter(t=>t.due===selected)
  const dates = Array.from({length:42},(_,i)=>day(i-start.getDay(),start))
  return <>
    <section className="card">
      <div className="heading">
        <button aria-label="Previous month" onClick={()=>change(-1)}>←</button>
        <h2>{start.toLocaleString('en-US',{month:'long',year:'numeric'})}</h2>
        <button aria-label="Next month" onClick={()=>change(1)}>→</button>
      </div>
      <div className="calendar">
        {['Su','Mo','Tu','We','Th','Fr','Sa'].map(d=><strong key={d}>{d}</strong>)}
        {dates.map(date=>{
          const count = tasks.filter(t=>t.due===date).length
          return <button key={date} aria-label={date} aria-pressed={date===selected}
            className={date.slice(0,7)!==selected.slice(0,7)?'opacity-50':''} onClick={()=>setSelected(date)}>
            {Number(date.slice(-2))}{count>0 && <small>{count}</small>}
          </button>
        })}
      </div>
      <button className="accent mt-3" onClick={()=>setSelected(today)}>Today</button>
    </section>
    <section className="card"><div className="heading"><h2>{selected}</h2>
      <button className="primary" onClick={()=>edit({due:selected})}>New task</button></div>
      {!rows.length && <p>No deadlines.</p>}
      {rows.map(t=><button key={t.id} className="task block text-left" onClick={()=>edit(t)}>{t.title}<small>{t.status} · {t.priority}</small></button>)}
    </section>
  </>
}

export function Analytics() {
  const {tasks,today,user} = useOutletContext()
  const weekly = history(tasks,today,0).reduce((n,d)=>n+d.current,0)
  const months = Array.from({length:6},(_,i)=>{
    const date = new Date(today+'T12:00')
    date.setDate(1)
    date.setMonth(date.getMonth()+i-5)
    const key = day(0,date).slice(0,7)
    return [key,tasks.filter(t=>t.completed?.startsWith(key)).length]
  })
  const pending = tasks.filter(t=>t.status!=='Completed')
  const urgent = pending.filter(t=>t.due<=day(1,today+'T12:00')).sort((a,b)=>a.due.localeCompare(b.due))
  const goal = user?.goal ?? 10
  const next = pending.filter(t=>t.due>=today).sort((a,b)=>a.due.localeCompare(b.due))[0]
  const risk = next && lateRisk(tasks,next)
  return <>
    <Reports/>
    <section className="card"><h2>Weekly goal · {weekly} / {goal}</h2>
      <progress max={goal} value={Math.min(goal,weekly)}/>
      <p>{weekly>=goal?'Goal reached.':(goal-weekly)+' more completions to reach your goal.'}</p>
      <p>{urgent.length ? urgent.length+' unfinished tasks due by tomorrow or overdue. Earliest deadline for “'+urgent[0].title+'” on '+urgent[0].due+'.':'No unfinished deadlines through tomorrow.'}</p>
      {next && <small>Late finish estimate for “{next.title}” · {risk ?
        risk.percent+'% based on '+risk.sample+' completed tasks with the same project and priority.' :
        'Needs five completed tasks with the same project and priority.'}</small>}
    </section>
    <div className="pair">
      <Bars title="Monthly completions" values={months}/>
      <Bars title="Open tasks by priority" values={priorities.map(p=>[p,pending.filter(t=>t.priority===p).length])}/>
    </div>
  </>
}

function Bars({title,values}) {
  const max = Math.max(1,...values.map(([,n])=>n))
  return <section className="card"><h2>{title}</h2>
    {values.map(([key,n])=><div className="flex items-center gap-4 mt-3" key={key}>
      <small className="w-20 shrink-0">{key}</small><progress value={n} max={max}/><strong>{n}</strong>
    </div>)}
  </section>
}

