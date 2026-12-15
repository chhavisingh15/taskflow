import {lazy, Suspense, useState} from 'react'
import {Link,useOutletContext} from 'react-router-dom'
import {Check,Plus,Pencil,Trash2,ArrowUpRight} from 'lucide-react'
import {history,summarize,statuses} from '../utils/tasks'
import OfflineChart from './OfflineChart'

const Chart = lazy(() => import('@chart').catch(() => ({default: OfflineChart})))

export function Reports(){
  const {tasks,today}=useOutletContext()
  const [period,setPeriod]=useState(0)
  const data=history(tasks,today,period)
  const counts=summarize(tasks,today)
  const share=key=>counts.All ? 100*counts[key]/counts.All : 0
  const done=share('Completed')
  const progress=done+share('In Progress')
  const palette=['#7454ed','#4195fc','#ffb747']
  const ring = counts.All ? 'conic-gradient(#7454ed 0 '+done+'%,#4195fc '+done+'% '+progress+'%,#ffb747 '+progress+'% 100%)' : 'var(--border)'
  return <div className="pair">
    <section className="card">
      <div className="flex items-center justify-between gap-1 flex-wrap"><h2>Productivity</h2>
        <select aria-label="Chart period" value={period} onChange={e=>setPeriod(Number(e.target.value))}>
          <option value="0">Last 7 days</option><option value="1">Previous 7 days</option>
        </select>
      </div>
      <div className="legend flex items-center gap-5 my-4">
        <span><i/>Tasks completed</span><span><i/>Prior week</span>
      </div>
      <Suspense fallback={<div className="h-[215px]" role="status">Loading chart…</div>}>
        <Chart data={data}/>
      </Suspense>
    </section>
    <section className="card overview"><h2>Task overview</h2>
      <div className="completion-ring" style={{background:ring}}><div><b>{Math.round(done)}%</b>Completed</div></div>
      <div className="breakdown">{[...statuses].reverse().map((s,i)=>
        <Link key={s} to={'/tasks?filter='+encodeURIComponent(s)}><i style={{background:palette[i]}}/>{s}<strong>{counts[s]}</strong></Link>)}
      </div>
    </section>
  </div>
}

const icons={Created:Plus,Completed:Check,Updated:Pencil,Deleted:Trash2}

export function Activity({compact=false}){
  const {events,now}=useOutletContext()
  return <section className="card activity">
    <div className="flex items-center justify-between"><h2>Recent activity</h2>
      {compact && <Link to="/activity">View all <ArrowUpRight size={15}/></Link>}</div>
    {!events.length && <p>No activity yet.</p>}
    {events.slice(0,compact?5:50).map(({action,title,time},index)=>{
      const Icon=icons[action]
      const mins=Math.max(0,Math.floor((now-time)/60000))
      return <div className="event" key={index}>
        <span className={action}><Icon size={15}/></span>
        <div>{action} <strong>{title}</strong>
          <small>{mins<1?'Just now':mins<60?mins+' min ago':mins<1440?Math.floor(mins/60)+'h ago':new Date(time).toLocaleDateString()}</small>
        </div>
      </div>
    })}
  </section>
}

