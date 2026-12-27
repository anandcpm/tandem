import {db} from './cloud'
import {useEffect,useState} from 'react'
import Page,{examples} from './page'
import Art from './art'

export default function App(){
  const [user,login]=useState<{seat:number,email:string,id:string}|null>(null)
  const [message,status]=useState('')
  const [pending,wait]=useState(true)
  useEffect(()=>{
    let active=true
    const {data}=db!.auth.onAuthStateChange(event=>{
      if(event==='SIGNED_OUT'){login(null);wait(false)}
    })
    db!.auth.getSession().then(({data})=>{
      if(!active)return
      if(data.session) membership(data.session.user)
      else wait(false)
    })
    return ()=>{active=false;data.subscription.unsubscribe()}
  },[])
  async function membership(account){
    const {data,error}=await db!.from('tandem_members').select('seat').single()
    if(error){
      status('Could not verify household access. Check your connection and try again.')
      await db!.auth.signOut({scope:'local'})
    }else{
      // Record onboarding once per account. The examples themselves stay on this device.
      if(!account.user_metadata?.tandem_samples_seen){
        const key='tandem.private.'+account.id
        try{
          const {error}=await db!.auth.updateUser({data:{tandem_samples_seen:true}})
          if(!error && localStorage.getItem(key)===null){
            localStorage.setItem(key,JSON.stringify(examples()))
          }
        }catch{ /* Optional onboarding should never prevent sign-in. */ }
      }
      login({email:account.email,id:account.id,seat:data.seat})
    }
    wait(false)
  }
  async function connect(event){
    event.preventDefault()
    const form=new FormData(event.currentTarget)
    wait(true)
    status('')
    try{
      const {data,error}=await db!.auth.signInWithPassword({
        email:String(form.get('email')).trim(),password:String(form.get('password'))
      })
      if(error)throw error
      await membership(data.user)
    }catch{status('Check your email, password and connection, then try again.');wait(false)}
  }
  async function logout(){
    login(null)
    wait(true)
    const {error}=await db!.auth.signOut({scope:'local'})
    if(error){sessionStorage.removeItem('tandem.auth');location.reload()}
    wait(false)
  }
  if(user)return <Page key={user.id} seat={user.seat} account={user.id} email={user.email} logout={logout}/>
  return <div className="entry"><div className="signin">
    <div className="brand"><img width="34" alt="" src="./favicon.svg"/>Tandem</div>
    <div className="card bg1"><Art i={1}/><h1>Welcome back</h1></div>
    <form onSubmit={connect}>
      <label>Email<input name="email" type="email" autoComplete="username" required/></label>
      <label>Password<input name="password" type="password" autoComplete="current-password" required/></label>
      {message&&<p role="alert">{message}</p>}
      <button disabled={pending} className="primary">{pending?'Connecting…':'Sign in'}</button>
    </form>
  </div></div>
}
