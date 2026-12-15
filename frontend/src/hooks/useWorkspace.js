import { useEffect, useState } from 'react'
import { seed } from '../services/sample'
import { day } from '../utils/tasks'
import { api, message } from '../services/api'

const key = 'taskflow.demo.v1'
function load() {
  try {
    const data = JSON.parse(localStorage.getItem(key))
    if (Array.isArray(data?.tasks) && Array.isArray(data.events)) return data
  } catch { /* Storage may be unavailable in private browsing. */ }
  return seed()
}

export function useWorkspace(user, expire) {
  const [data, setData] = useState(() => user ? {tasks:[],events:[]} : load())
  const [loading, setLoading] = useState(Boolean(user))
  const [error, setError] = useState('')
  const [now, setNow] = useState(new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30000)
    return () => clearInterval(id)
  }, [])
  useEffect(() => {
    if (user) {
      let active = true
      Promise.all([api.get('/tasks'),api.get('/activity')]).then(([tasks,events])=>{
        if (active) setData({tasks:tasks.data,events:events.data})
      }).catch(err=>{
        if (!active) return
        if (err.response?.status===401) expire()
        else setError(message(err))
      }).finally(()=>{if(active) setLoading(false)})
      return ()=>{active=false}
    }
  },[user?.id,expire])
  useEffect(() => {
    if (user) return
    try {
      localStorage.setItem(key, JSON.stringify(data))
      setError('')
    } catch { setError('Browser storage unavailable. Changes will last until you refresh.') }
  }, [data,user])

  async function save(task, remove = false) {
    const old = data.tasks.find(t => t.id === task.id)
    const done = task.status === 'Completed'
    let updated = {...task, id:task.id ?? crypto.randomUUID(),
      completed:done ? old?.completed ?? day() : null}
    if (user) {
      const {title,description,due,priority,project,status} = task
      const body = {title,description,due,priority,project,status}
      try {
        if (remove) await api.delete('/tasks/'+task.id)
        else updated = (await (old ? api.put('/tasks/'+task.id,body) : api.post('/tasks',body))).data
        setError('')
      } catch (err) {
        if (err.response?.status===401) expire()
        setError(message(err))
        return false
      }
    }
    const action = remove ? 'Deleted' : !old ? 'Created' :
      done && !old.completed ? 'Completed' : 'Updated'
    const event = {action,title:task.title,time:Date.now()}
    setData(prev => ({
      tasks: remove ? prev.tasks.filter(t => t.id !== task.id) :
        old ? prev.tasks.map(t => t.id === task.id ? updated : t) : [updated,...prev.tasks],
      events:[event,...prev.events].slice(0,50)
    }))
  }
  return {...data, save, now, today:day(0,now), error, loading}
}
