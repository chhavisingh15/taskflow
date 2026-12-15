import {Link,useOutletContext,useSearchParams} from 'react-router-dom'
import {Plus,Check,ArrowUpRight} from 'lucide-react'
import {projects,colors,statuses,matches,priorities} from '../utils/tasks'

export function TaskList({compact=false}) {
  const {tasks,today,save,edit} = useOutletContext()
  const [params,setParams] = useSearchParams()
  const filter = compact?'Today':params.get('filter')||'All'
  const query = compact?'':params.get('q')||''
  const priority = params.get('priority')
  const visible = tasks.filter(t=>matches(t,filter,today) &&
    (compact || !priority || t.priority===priority) &&
    (t.title+' '+t.description).toLowerCase().includes(query.toLowerCase()))
  function update(key,value){
    value ? params.set(key,value) : params.delete(key)
    setParams(params)
  }
  return <section className="card list">
    {compact ? <div className="flex justify-between items-center"><h2>Due today <span>{visible.length}</span></h2>
      <Link to="/tasks?filter=Today">View all <ArrowUpRight size={15}/></Link></div> :
      <div className="flex gap-2 flex-wrap items-center">
        <select aria-label="Filter tasks" value={filter} onChange={e=>update('filter',e.target.value)}>
          {['All','Today','Pending','Overdue',...statuses,...projects].map(f=><option key={f}>{f}</option>)}
        </select>
        <select aria-label="Priority" value={priority||''} onChange={e=>update('priority',e.target.value)}>
          <option value="">All priorities</option>{priorities.map(p=><option key={p}>{p}</option>)}
        </select>
        {query && <button onClick={()=>update('q','')}>“{query}” ×</button>}
        <small className="ml-auto">{visible.length} {visible.length===1?'task':'tasks'}</small>
      </div>}
    {!visible.length && <p className="py-8">{compact?'No deadlines today.':'No matching tasks. Try another filter or create a task.'}</p>}
    {(compact?visible.slice(0,5):visible).map(t=>{
      const done=t.status==='Completed'
      return <div key={t.id} className="task flex items-center gap-3">
        <button role="checkbox" aria-checked={done} aria-label={'Complete '+t.title} className="check"
          onClick={()=>save({...t,status:done?'To Do':'Completed'})}>{done&&<Check size={14}/>}</button>
        <button className={'text-left flex-1 '+(done?'line-through opacity-60':'')} onClick={()=>edit(t)}>{t.title}
          <small><i style={{background:colors[projects.indexOf(t.project)]}}/>{t.project}{!compact && ' · '+t.status}</small></button>
        {!compact && <small className={matches(t,'Overdue',today)?'danger':''}>{t.due}</small>}
        <span className={'tag '+t.priority}>{t.priority}</span>
      </div>
    })}
  </section>
}

export default function Tasks(){
  const {edit}=useOutletContext()
  const [params]=useSearchParams()
  const project=params.get('filter')
  return <><div className="heading"><h1>My tasks</h1>
    <button className="primary" onClick={()=>edit(projects.includes(project)?{project}:{})}><Plus size={18}/>New task</button></div>
    <TaskList/></>
}
