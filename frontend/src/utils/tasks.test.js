import test from 'node:test'
import assert from 'node:assert/strict'
import {day, matches, summarize, history} from './tasks.js'
import {seed} from '../services/sample.js'

test('local dates roll over leap days and years',()=>{
  assert.equal(day(-1,'2024-03-01T12:00'),'2024-02-29')
  assert.equal(day(1,'2026-12-31T12:00'),'2027-01-01')
})
test('completed tasks and deadlines today are never overdue',()=>{
  const today='2026-12-15'
  const tasks=[{status:'Completed',due:'2026-12-13'},{status:'To Do',due:today},
    {status:'In Progress',due:'2026-12-14'}]
  assert.equal(summarize(tasks,today).Overdue,1)
  assert.equal(summarize(tasks,today).Pending,2)
  assert.ok(matches(tasks[1],'Today',today))
  assert.equal(summarize([],today).All,0)
})
test('weekly series agrees with seeded completion dates',()=>{
  const {tasks}=seed()
  const series=history(tasks,day(),0)
  assert.deepEqual(series.map(d=>d.current),[2,4,2,5,3,7,5])
  assert.deepEqual(series.map(d=>d.previous),history(tasks,day(),1).map(d=>d.current))
})
