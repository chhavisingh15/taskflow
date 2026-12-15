import {useEffect,useRef,useState} from 'react'
import {X} from 'lucide-react'
import {day, projects, priorities, statuses} from '../utils/tasks'

import { steps } from '../utils/assistant'

export default function Editor({task, tasks, close, save}) {
  const [description,setDescription] = useState(task.description || '')
  const ref = useRef()
  const [confirm, setConfirm] = useState(false)
  useEffect(()=>{ref.current.showModal()},[])
  const [busy,setBusy] = useState(false)
  const [failed,setFailed] = useState(false)
  async function commit(value, remove=false) {
    if (busy) return
    setBusy(true)
    if (await save(value, remove) === false) {
      setFailed(true)
      setBusy(false)
    } else close()
  }
  function submit(event) {
    event.preventDefault()
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    commit({...task,...fields,title:fields.title.trim()})
  }
  return <dialog aria-labelledby="editor-title" ref={ref} onCancel={close}>
    <div className="flex justify-between"><h2 id="editor-title">{confirm?'Delete task?':task.id?'Edit task':'New task'}</h2>
      <button aria-label="Close" onClick={close}><X size={20}/></button></div>
    {failed && <p role="alert">Could not save. Check your connection and retry.</p>}
    {confirm && <><p className="my-5">{task.title} will be removed from your workspace.</p>
      <div className="flex gap-4"><button onClick={()=>setConfirm(false)}>Cancel</button>
      <button className="danger" disabled={busy} onClick={()=>commit(task,true)}>Confirm deletion</button></div></>}
    <form hidden={confirm} onSubmit={submit} className="grid gap-4 mt-5">
      <label>Title<input name="title" placeholder="What needs to be done?" defaultValue={task.title} required maxLength={120} pattern=".*\S.*" title="Enter a task title"/></label>
      <label>Description<textarea name="description" value={description} onChange={e=>setDescription(e.target.value)} maxLength={2000}/></label>
      <button type="button" className="accent text-left" disabled={description.length>1650}
        onClick={()=>setDescription([description,steps(ref.current.querySelector('[name=title]').value,tasks)].filter(Boolean).join('\n'))}>
        Suggest checklist
      </button>
      <div className="grid grid-cols-2 gap-3">
        {[['Project',projects],['Priority',priorities],['Status',statuses]].map(([name,options])=>
          <label key={name}>{name}<select name={name.toLowerCase()} defaultValue={task[name.toLowerCase()] ?? (name==='Priority'?'Medium':options[0])}>
          {options.map(o=><option key={o}>{o}</option>)}</select></label>)}
        <label>Due date<input type="date" name="due" required min="1900-01-01" max="9999-12-31" defaultValue={task.due ?? day()}/></label>
      </div>
      <div className="flex items-center gap-4 mt-2">
        {task.id && <button type="button" className="danger" onClick={()=>setConfirm(true)}>Delete</button>}
        <button type="button" className="ml-auto" onClick={close}>Cancel</button>
        <button className="primary" disabled={busy}>{task.id?'Save changes':'Create task'}</button>
      </div>
    </form>
  </dialog>
}
