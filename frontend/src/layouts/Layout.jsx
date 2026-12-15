import {useEffect, useState} from 'react'
import {Link, NavLink, Outlet, useLocation, useNavigate} from 'react-router-dom'
import {LayoutDashboard, ListChecks, ChartNoAxesColumn, History, PanelLeft, ChevronRight, Moon, Sun, Search, X, Layers} from 'lucide-react'
import {useWorkspace} from '../hooks/useWorkspace'
import {projects, colors} from '../utils/tasks'
import Editor from '../components/Editor'
import { CalendarDays, Columns3 } from 'lucide-react'

const links = [['/','Dashboard',LayoutDashboard],['/tasks','My tasks',ListChecks],
  ['/board','Board',Columns3],['/calendar','Calendar',CalendarDays],
  ['/analytics','Analytics',ChartNoAxesColumn],['/activity','Activity',History]]

export default function Layout({user,setUser,expire}) {
  const workspace = useWorkspace(user,expire)
  const [editor,edit] = useState(null)
  const [menu,toggle] = useState(false)
  const [dark,theme] = useState(() => {
    try { return localStorage.getItem('theme') === 'dark' } catch { return false }
  })
  const location = useLocation()
  const navigate = useNavigate()
  const filter = new URLSearchParams(location.search).get('filter')
  const title = links.find(([path]) => path === location.pathname)?.[1] || 'Profile'
  useEffect(() => {toggle(false)}, [location])
  useEffect(() => {
    document.documentElement.classList.toggle('dark',dark)
    try { localStorage.setItem('theme', dark ? 'dark' : 'light') } catch { /* session only */ }
  },[dark])
  useEffect(() => {
    function key(event) {
      if (event.key === 'Escape') toggle(false)
      if (!editor && (event.ctrlKey || event.metaKey) && event.key === 'k') {
        event.preventDefault()
        document.querySelector('#search').focus()
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown',key)
  },[editor])
  return <div className={menu ? 'shell switched':'shell'}>
    {menu && <button className="shade" aria-label="Close navigation" onClick={()=>toggle(false)}/>}
    <aside>
      <div className="brand flex items-center gap-3"><span><Layers size={23}/></span>TaskFlow
        <button className="mobile ml-auto" onClick={()=>toggle(false)} aria-label="Close menu"><X/></button>
      </div>
      <nav>
        <h3>Workspace</h3>
        {links.map(([path,name,Icon])=><NavLink key={path} to={path} end
          className={({isActive})=>isActive && !projects.includes(filter)?'selected':''}>
          <Icon size={19}/>{name}</NavLink>)}
        <h3>Projects</h3>
        {projects.map((p,i)=><Link key={p} className={filter===p?'selected':''} to={'/tasks?filter='+encodeURIComponent(p)}>
          <i style={{background:colors[i]}}/>{p}</Link>)}
      </nav>
      <Link to={user?'/profile':'/login'} className="identity flex items-center gap-3">
        <b>{user?user.name.slice(0,2).toUpperCase():'CS'}</b>
        <div>{user?.name || 'Chhavi Singh'}<small>{user?'Profile & settings':'Demo · Sign in'}</small></div>
      </Link>
    </aside>
    <div className="content">
      <header className="flex items-center gap-4">
        <button className="icon" onClick={()=>toggle(!menu)} aria-label="Toggle navigation"><PanelLeft size={19}/></button>
        <span className="crumb">Workspace <ChevronRight size={14}/></span><strong>{title}</strong>
        <form className="search ml-auto flex items-center gap-2" key={location.search} onSubmit={e=>{
          e.preventDefault()
          navigate('/tasks?q='+encodeURIComponent(e.target.elements.q.value.trim()))
        }}>
          <Search size={17}/><input id="search" name="q" aria-label="Search tasks" placeholder="Search tasks…" defaultValue={new URLSearchParams(location.search).get('q') || ''}/><kbd>Ctrl K</kbd>
        </form>
        <button className="icon" aria-label={dark?'Light mode':'Dark mode'} onClick={()=>theme(!dark)}>{dark?<Sun size={20}/>:<Moon size={20}/>}</button>
      </header>
      <main>
        {workspace.error && <p role="alert">{workspace.error}</p>}
        {workspace.loading ? <p>Loading tasks…</p> :
          <Outlet context={{...workspace,edit,user,setUser,expire}}/>}
      </main>
    </div>
    {editor && <Editor tasks={workspace.tasks} task={editor} close={()=>edit(null)} save={workspace.save}/>}
  </div>
}
