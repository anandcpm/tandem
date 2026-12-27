import {db} from './cloud'
import {useEffect,useState} from 'react'
import Page from './page'
export default function App(){
  const [user,login]=useState<{seat:number,email:string}|null>(null)
  const [message,status]=useState('')
  const [pending,wait]=useState(false)
  useEffect(()=>{
    if(!db)return
    const {data}=db.auth.onAuthStateChange(event=>{
      if(event==='SIGNED_OUT')login(null)
    })
    return ()=>data.subscription.unsubscribe()
  },[])
  async function connect(event){
    event.preventDefault()
    const form=new FormData(event.currentTarget)
    const email=String(form.get('email')).trim()
    wait(true)
    status('')
    try{
      const {error}=await db!.auth.signInWithPassword({email,password:String(form.get('password'))})
      if(error)throw error
      const {data,error:err}=await db!.from('tandem_members').select('seat').single()
      if(err){await db!.auth.signOut({scope:'local'}); throw err}
      login({email,seat:data.seat})
    }catch{status('Could not connect. Check your connection, login and household membership.')}
    finally{wait(false)}
  }
  const panel=user ? <div className="sync">Together · {user.email}
    <button onClick={()=>{login(null);db!.auth.signOut({scope:'local'})}}>Sign out</button></div> :
    db && <details className="sync"><summary>Sign in to shared Together tasks</summary>
      <p>Both partners can edit all shared tasks. Local tasks stay on this device. Sign in again after reloading.</p>
      <form onSubmit={connect}><input aria-label="Email" name="email" type="email" placeholder="Email" autoComplete="username" required/>
      <input aria-label="Password" name="password" type="password" placeholder="Password" autoComplete="current-password" required/>
      <button disabled={pending} className="primary">{pending?'Connecting…':'Sign in'}</button></form>
      {message&&<p role="alert">{message}</p>}</details>
  return <Page key={user?.email||'local'} seat={user?.seat} panel={panel}/>
}
