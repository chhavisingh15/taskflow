import { day, projects, priorities } from '../utils/tasks.js'

const open = [
  ['Finalize homepage wireframes', 0, 0, 0],
  ['Review mobile onboarding flow', 1, 1, 0],
  ['Prepare weekly progress report', 2, 2, 0],
  ['Update design system tokens', 0, 1, 0],
  ['Plan usability testing session', 1, 0, 0],
  ['Audit navigation labels', 0, 1, -2],
  ['Fix notification preferences', 1, 0, -1],
  ['Renew portfolio domain', 2, 0, -3],
  ['Export launch graphics', 0, 1, 1],
  ['Write release notes', 1, 2, 2],
  ['Organize reading list', 2, 2, 3],
  ['Review accessibility checklist', 0, 0, 1],
  ['Schedule beta interviews', 1, 1, 4],
  ['Refresh portfolio projects', 2, 1, 5],
  ['Check tablet layouts', 0, 2, 6],
  ['Design offline screen', 1, 0, 3],
  ['Outline case study', 2, 2, 7],
  ['Test password reset flow', 1, 1, 2],
  ['Compare hosting plans', 2, 2, 5],
  ['Document component props', 0, 1, 2]
]

export function seed() {
  const tasks = open.map(([title, project, priority, offset], index) => ({
    title, project: projects[project], priority: priorities[priority], due: day(offset),
    status: index % 2 ? 'To Do' : 'In Progress', description: '', id: String(index)
  }))
  const counts = [1,2,0,3,1,2,1, 2,1,3,0,2,1,2, 2,4,2,5,3,7,5]
  const topics = ['login form','pricing page','project brief','user stories','app icons','search filters','dashboard layout']
  counts.forEach((count, i) => {
    for (let j=0; j<count; j++) {
      const stage = ['Draft','Review','Finalize'][Math.floor(i/7)]
      const part = ['specs','copy','assets','tests','notes','examples','documentation'][j]
      const date = day(i-20)
      tasks.push({id: String(tasks.length), title: stage+' '+topics[i%7]+' '+part,
        status:'Completed', completed:date, due:date, description:'',
        project:projects[i%3], priority:priorities[j%3]})
    }
  })
  const events = [['Completed','Review landing page copy'],['Created',open[0][0]],
    ['Updated',open[1][0]],['Completed','Define project milestones'],['Created',open[2][0]]]
  tasks.at(-1).title = events[0][1]
  tasks.at(-2).title = events[3][1]
  return {tasks, events:events.map(([action,title],i)=>({action,title,time:Date.now()-[5,24,60,120,190][i]*60000}))}
}
