import test from 'node:test'
import assert from 'node:assert/strict'
import { predict, parseTask, steps, lateRisk } from './assistant.js'

test('late estimates need enough comparable completed tasks',()=>{
  const task = {project:'Personal',priority:'High',due:'2026-12-12'}
  assert.equal(lateRisk([],task),null)
  const history = Array(6).fill({...task,completed:'2026-12-13'})
  assert.deepEqual(lateRisk(history,task),{sample:6,percent:88})
  assert.equal(lateRisk(history,{...task,priority:'Low'}),null)
})

test('quick add extracts relative deadlines and priority',()=>{
  assert.deepEqual(parseTask('Prepare slides tomorrow low priority',[],'2026-12-31'),
    {title:'Prepare slides',priority:'Low',due:'2027-01-01'})
})

test('classifier learns from task titles and uses a neutral fallback',()=>{
  const tasks = [{title:'Fix login',priority:'High',completed:'2026-01-01'},{title:'Read book',priority:'Low'}]
  assert.equal(predict(tasks,'Fix error'),'High')
  assert.equal(predict(tasks,'Read later'),'Low')
  assert.equal(predict(tasks,'Plan'),'Medium')
  assert.match(steps('Build login',tasks),/Fix login/)
})

