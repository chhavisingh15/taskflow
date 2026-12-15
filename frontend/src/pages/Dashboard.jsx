import {Link,useOutletContext} from 'react-router-dom'
import {ListChecks,CircleCheck,Clock3,TriangleAlert,Plus,CalendarDays} from 'lucide-react'
import {summarize} from '../utils/tasks'
import {Reports,Activity} from '../components/Reports'
import {TaskList} from './Tasks'

const cards = [
  ['All','Total tasks',ListChecks,'#7456ed'],
  ['Completed','Completed',CircleCheck,'#0bb282'],
  ['Pending','Pending',Clock3,'#ee981c'],
  ['Overdue','Overdue',TriangleAlert,'#f05a69']
]

export default function Dashboard(){
  const {tasks,now,today,edit,user} = useOutletContext()
  const counts = summarize(tasks,today)
  const greeting = now.getHours()<12?'morning':now.getHours()<18?'afternoon':'evening'
  return <>
    <div className="heading">
      <div><h1>Good {greeting}, {user?.name.split(' ')[0] || 'Chhavi'}!</h1>
        <p className="flex items-center gap-2 mt-2"><CalendarDays size={16}/>
          {now.toLocaleDateString('en-US',{dateStyle:'full'})}</p></div>
      <button className="primary" onClick={()=>edit({})}><Plus size={18}/>New task</button>
    </div>
    <div className="stats grid grid-cols-2 xl:grid-cols-4">
      {cards.map(([key,label,Icon,color])=>
        <Link className="card stat" style={{'--accent':color}} key={key} to={'/tasks?filter='+key}>
          <span><Icon size={22}/></span>
          <div>{label}<b>{counts[key]}</b></div>
        </Link>)}
    </div>
    <Reports/>
    <div className="pair"><TaskList compact/><Activity compact/></div>
  </>
}
