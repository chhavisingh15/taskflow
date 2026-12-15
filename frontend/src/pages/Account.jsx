import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useOutletContext } from 'react-router-dom'
import { api, message } from '../services/api'
import Layout from '../layouts/Layout'

const marker = 'taskflow.signedIn'

export function Session() {
  const {pathname} = useLocation()
  const [user,setUser] = useState(null)
  const [checking,setChecking] = useState(true)
  const [error,setError] = useState('')
  const expire = useCallback(() => {
    delete api.defaults.headers.common['X-Account']
    try { localStorage.removeItem(marker) } catch { /* storage blocked */ }
    setUser(null)
    window.location.replace('/login')
  },[])
  useEffect(()=>{
    function sync(event) {
      if (event.key===marker) window.location.reload()
    }
    window.addEventListener('storage',sync)
    return ()=>window.removeEventListener('storage',sync)
  },[])
  useEffect(()=>{
    if (!checking) return
    api.get('/session').then(({data})=>{
      if (data) {
        api.defaults.headers.common['X-Account'] = String(data.id)
        try { localStorage.setItem(marker,String(data.id)) } catch { /* cookie only */ }
        setUser(data)
      } else {
        try { if (localStorage.getItem(marker)) expire() } catch { /* cookie only */ }
      }
    }).catch(err=>{
      try { if (localStorage.getItem(marker)) setError(message(err)) }
      catch { setError(message(err)) }
    }).finally(()=>setChecking(false))
  },[checking])
  if (checking) return <main>Opening workspace…</main>
  if (error) return <main><p role="alert">{error}</p><button onClick={()=>window.location.reload()}>Retry</button></main>
  if (pathname==='/login' || pathname==='/signup') {
    if (user) return <Navigate to="/" replace/>
    return <Auth key={pathname} signup={pathname==='/signup'} onLogin={data=>{
      api.defaults.headers.common['X-Account'] = String(data.id)
      try { localStorage.setItem(marker,String(data.id)) } catch { /* session only */ }
      setUser(data)
    }}/>
  }
  if (!user && pathname==='/profile') return <Navigate to="/login" replace/>
  return <Layout key={user?.id ?? 'demo'} user={user} setUser={setUser} expire={expire}/>
}

function Auth({signup,onLogin}) {
  const [error,setError] = useState('')
  const [busy,setBusy] = useState(false)
  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    try {
      const body = Object.fromEntries(new FormData(event.currentTarget))
      onLogin((await api.post(signup?'/signup':'/login',body)).data)
    } catch(err) { setError(message(err)) }
    finally { setBusy(false) }
  }
  return <main className="auth">
    <form className="card fields" onSubmit={submit}>
      <Link to="/" className="accent">TaskFlow</Link>
      <h1>{signup?'Create account':'Sign in'}</h1>
      <p>Personal tasks stay separate from the browser demo.</p>
      {signup && <label>Name<input name="name" autoComplete="name" required maxLength={60}/></label>}
      <label>Email<input type="email" name="email" autoComplete="email" required/></label>
      <label>Password<input type="password" name="password" required minLength={10} maxLength={128}
        autoComplete={signup?'new-password':'current-password'}/><small>10–128 characters</small></label>
      {error && <p role="alert">{error}</p>}
      <button className="primary" disabled={busy}>{signup?'Create account':'Sign in'}</button>
      <Link className="accent" to={signup?'/login':'/signup'}>{signup?'Already registered? Sign in':'Create account'}</Link>
      <Link to="/">Explore demo</Link>
    </form>
  </main>
}

export function Profile() {
  const {user,setUser,expire} = useOutletContext()
  const [notice,setNotice] = useState('')
  async function update(e) {
    e.preventDefault()
    try {
      const body = Object.fromEntries(new FormData(e.currentTarget))
      setUser((await api.put('/me',body)).data)
      setNotice('Profile saved')
    } catch(err) { if (err.response?.status===401) expire()
      else setNotice(message(err)) }
  }
  async function logout() {
    try { await api.post('/logout'); expire() }
    catch(err) { if (err.response?.status===401) expire()
      else setNotice(message(err)) }
  }
  return <form className="card fields" onSubmit={update}>
    <h1>Profile</h1><p>{user.email}</p>
    <label>Display name<input required maxLength={60} name="name" defaultValue={user.name}/></label>
    <label>Weekly completion goal<input required type="number" name="goal" min="1" max="500" defaultValue={user.goal}/></label>
    <p role="status">{notice}</p>
    <button className="primary">Save profile</button>
    <button type="button" className="danger" onClick={logout}>Sign out on all devices</button>
  </form>
}

