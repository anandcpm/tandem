"use client"
import {directory,rename,type Member,readTasks,writeTask,startTasks,importTasks,clearSamples} from './cloud'
import {useState,useEffect,useRef} from 'react'
import {Layers,CalendarDays,CalendarClock,Star,CircleCheck,UserRound,UsersRound,BriefcaseBusiness,Search,Plus,ChevronDown,Menu,X,Check,Trash2,UserPlus,SlidersHorizontal,Calendar,} from 'lucide-react'
import Art from './art'
const spaces=['Personal','Together','Business'],icons=[UserRound,UsersRound,BriefcaseBusiness],views=['All tasks','Today','Upcoming','Important','Completed',...spaces],symbols=[Layers,CalendarDays,CalendarClock,Star,CircleCheck,...icons]
function day(n=0){let d=new Date();d.setDate(d.getDate()+n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function blank(space=0,date=''){return {assignees:[] as string[],id:'',title:'',note:'',space,date,who:space===1?2:0,done:false,star:false}}
type Task=ReturnType<typeof blank> & {revision?:number,sample?:boolean}
export function examples():Task[]{
  const sample=(id:number,title:string,space:number,days:number,who=0,star=false)=>({
    ...blank(space,day(days)),id:'demo'+id,title,who,star
  })
  return [
    sample(0,'Book a dentist appointment',0,0,0,true),
    sample(1,'Pick up groceries',1,0,2),
    sample(2,'Review monthly expenses',2,0,0,true),
    sample(3,'Plan our weekend getaway',1,1,1,true),
    sample(4,'Schedule a car service',0,1),
    sample(5,'Follow up with the accountant',2,1),
    sample(6,'Order supplies',2,3),
    sample(7,'Update the family calendar',1,5,2),
    sample(8,'Take a morning walk',0,2)
  ]
}
const sample=(task:Task)=>!!task.sample
export default function Page({seat,account,email,logout}){
const [list,setRemote]=useState<Task[]>([])
const initialized=useRef(false)
const [legacy,offer]=useState(()=>!!localStorage.getItem('tandem.v1')&&!localStorage.getItem('tandem.imported'))
const [v,view]=useState(0),[q,search]=useState(''),[owner,assign]=useState(''),[menu,toggle]=useState(false),[modal,show]=useState(''),[edit,draft]=useState(blank()),[closed,fold]=useState<string[]>([]),[error,warn]=useState('')
const today=day()
const [people,members]=useState<Member[]>([])
const [name,setName]=useState('')
const me=people.find(p=>p.account===account)
const label=(id:string)=>people.find(p=>p.account===id)?.label||'Former member'
const currentEdit=useRef('')
currentEdit.current=modal==='Edit task'?edit.id:''
function saveName(){
  mutate(async()=>{await rename(account,name);show('')})
}
const [busy,lock]=useState(false),[state,sync]=useState('Connecting…')
const generation=useRef(0)
async function refresh(){
  const n=++generation.current
  try{
    if(!initialized.current){
      await startTasks(account,seat,examples())
      initialized.current=true
    }
    const [tasks,family]=await Promise.all([readTasks(),directory()])
    if(n===generation.current){
      members(family)
      if(currentEdit.current&&!tasks.some(t=>t.id===currentEdit.current)){
        show('');draft(blank());warn('This task was removed or reassigned.')
      }
      setRemote(tasks);sync('Updated '+new Date().toLocaleTimeString())}
  }catch{if(n===generation.current){
    setRemote([]);members([]);if(currentEdit.current){show('');draft(blank())}
    sync('Could not refresh. Check your connection or sign in again.')
  }}
}
useEffect(()=>{
  const poll=()=>{if(!document.hidden)refresh()}
  poll()
  const timer=setInterval(poll,15000)
  document.addEventListener('visibilitychange',poll)
  return ()=>{generation.current++;clearInterval(timer);document.removeEventListener('visibilitychange',poll)}
},[])
async function mutate(action:()=>Promise<void>){
  if(busy)return
  lock(true);warn('')
  try{await action()}
  catch{warn('Save unconfirmed. Check your connection and refresh before retrying.')}
  finally{await refresh();lock(false)}
}
function importOld(){
  if(localStorage.getItem('tandem.imported'))return
  if(!confirm('Upload earlier browser tasks to '+(me?.label||email)+'? Old Together tasks will stay private in Personal until you share them.'))return
  mutate(async()=>{
    await importTasks(JSON.parse(localStorage.getItem('tandem.v1')??'[]'),seat)
    localStorage.setItem('tandem.imported','yes')
    offer(false)
  })
}
function clear(){
  if(confirm('Clear your private samples and all Together samples visible to you for everyone assigned?'))mutate(clearSamples)
}
function persist(t:Task,remove=false){
  const handoff=!remove&&t.space===1&&!t.assignees.includes(account)
  if(handoff&&!confirm('You are not assigned. After saving, you will lose access to this task. Continue?'))return
  const original=list.find(u=>u.id===t.id)
  return mutate(async()=>{
    if(!await writeTask(t,seat,remove)){
      warn('This task changed on another device. Reopen it to see the latest version.')
      return
    }
    show('')
    if(handoff){setRemote(rows=>rows.filter(row=>row.id!==t.id));draft(blank())}
    if(!remove&&original&&original.space!==t.space)go(t.done?4:t.space+5)
  })
}
function create(t:Task){return persist({...t,id:crypto.randomUUID()})}
function match(t:Task,i:number){return i===4?t.done:!t.done&&(i===0||i===1&&t.date===today||i===2&&t.date>today||i===3&&t.star||t.space===i-5)}
const filtered=list.filter(t=>match(t,v)&&(!owner||t.assignees.includes(owner))&&(t.title+' '+t.note).toLowerCase().includes(q.trim().toLowerCase())).sort((a,b)=>(a.date||'z').localeCompare(b.date||'z'))
function group(t:Task){return t.done?'Completed':!t.date?'No date':t.date<today?'Overdue':t.date===today?'Today':t.date===day(1)?'Tomorrow':'Upcoming'}
function go(i:number){view(i);search('');assign('');toggle(false);fold([])}
function open(t:Task){if(busy)return;warn('');draft(t);show(t.id?'Edit task':'New task')}
function add(date=v===1?today:v===2?day(1):''){
  const space=v>=5?v-5:owner&&owner!==account?1:0
  open({...blank(space,date),star:v===3,assignees:space===1&&owner&&owner!==account?[account,owner]:[account]})
}
function change(t:Task){return persist(modal==='Edit task'?{...t,sample:false}:t)}
const wasShared=list.some(t=>t.id===edit.id&&t.space===1)
const moving=edit.id&&!wasShared&&edit.space===1
const dateLabel=(s:string)=>new Date(s+'T12:00').toLocaleDateString('en-US',{month:'short',day:'numeric'})
return <>
{menu&&<button className="shade" aria-label="Close navigation" onClick={()=>toggle(false)}/>}
<aside className={menu?'shown':''}>
<div className="brand"><img width="34" alt="" src="./favicon.svg"/>Tandem</div>
{views.map((name,i)=>{const Icon=symbols[i];return <div key={name}>{(i===0||i===5)&&<small>{i?'Spaces':'Overview'}</small>}<button className={'nav '+(v===i?'active':'')} onClick={()=>go(i)}><Icon className={i>=5?'c'+(i-5):''}/>{name}<span>{list.filter(t=>match(t,i)).length}</span></button></div>})}
<div className="bottom"><div className="profile">{me?.label||email}<button disabled={!me||busy} onClick={()=>{toggle(false);setName(me?.display_name||'');warn('');show('Edit profile')}}>Edit profile</button><p>{state}</p>{legacy&&<button onClick={importOld}>Import earlier tasks</button>}<button disabled={busy} onClick={logout}>Sign out</button></div></div></aside><main><div className="top"><button className="mobile" aria-label="Navigation" onClick={()=>toggle(true)}><Menu/></button><h1>{views[v]}</h1><button className="primary"  onClick={()=>add()}><Plus/>Add task</button></div>
{v===0&&<section>{spaces.map((name,i)=>{let Icon=icons[i],n=list.filter(t=>match(t,i+5)).length;return <button className={'card bg'+i} key={name} onClick={()=>go(i+5)}><Art i={i}/><Icon className={'c'+i}/><strong>{name}</strong><span>{n} open task{n===1?'':'s'}</span></button>})}</section>}
{state.startsWith('Could')&&<p role="alert">Could not sync all tasks. Check your connection. <button onClick={refresh}>Retry</button></p>}{list.some(sample)&&<footer>Together samples are shared.<button disabled={busy} onClick={clear}>Clear samples</button></footer>}
<div className="tools"><label><Search/><input type="search" value={q} placeholder="Search tasks" onChange={e=>search(e.target.value)}/></label><label><SlidersHorizontal/><select aria-label="Filter by assignee" value={owner} onChange={e=>assign(e.target.value)}><option value="">Everyone</option>{people.map(p=><option value={p.account} key={p.account}>{p.label}</option>)}</select><ChevronDown/></label></div>
{!modal&&error&&<p role="alert">{error}</p>}
{!filtered.length&&<center>{q||owner?'No matching tasks':v===4?'Completed tasks will appear here.':'No open tasks here.'}</center>}
{Array.from(new Set(filtered.map(group))).map(g=>{const rows=filtered.filter(t=>group(t)===g);return <article key={g}>
<header><button onClick={()=>fold(closed.includes(g)?closed.filter(x=>x!==g):[...closed,g])}><ChevronDown style={{transform:closed.includes(g)?'rotate(-90deg)':''}}/>{g}<em>{rows.length}</em></button>{v!==4&&<button aria-label={'Add task in '+g} onClick={()=>add(g==='Today'?today:g==='Tomorrow'?day(1):g==='Upcoming'?day(2):g==='Overdue'?day(-1):'')}><Plus/></button>}</header>
{!closed.includes(g)&&rows.map(t=><div className="row" key={t.id}><button disabled={busy} aria-label={(t.done?'Reopen ':'Complete ')+t.title} className={'circle '+(t.done?'done':'')} onClick={()=>change({...t,done:!t.done})}>{t.done&&<Check/>}</button><button className="details" onClick={()=>open(t)}><span className={t.done?'strike':''}>{t.title}{sample(t)&&<small className="example">Sample</small>}</span><span className={'tag bg'+t.space+' c'+t.space}>{spaces[t.space]}</span><span className="who">{t.assignees.map(label).join(', ')}</span><span className={g==='Overdue'?'late':''}>{t.date&&<><Calendar/>{dateLabel(t.date)}</>}</span></button><button className="star" aria-label={'Important '+t.title} aria-pressed={t.star} disabled={busy} onClick={()=>change({...t,star:!t.star})}><Star/></button></div>)}</article>})}
</main>
{modal&&<div className="overlay" onMouseDown={e=>{if(!busy&&e.target===e.currentTarget)show('')}} onKeyDown={e=>{if(!busy&&e.key==='Escape')show('')}}><div role="dialog" aria-modal="true"><header>{modal}<button disabled={busy} aria-label="Close" onClick={()=>show('')}><X/></button></header>
 {modal==='Edit profile'?<form onSubmit={e=>{e.preventDefault();saveName()}}>
<label>Display name<input autoFocus maxLength={60} placeholder="Your name" value={name} onChange={e=>setName(e.target.value)}/></label>
<p className="privacy">Your family sees this name in Tandem. Leave it blank to show your email address.</p>
<button className="primary" disabled={busy}>Save name</button></form>:
<form onSubmit={e=>{e.preventDefault();if(!edit.title.trim())return;edit.id?change(edit):create(edit)}}>
<input autoFocus required maxLength={200} placeholder="Task name" value={edit.title} onChange={e=>draft({...edit,title:e.target.value})}/>
<textarea placeholder="Notes (optional)" value={edit.note} maxLength={4000} onChange={e=>draft({...edit,note:e.target.value})}/>
<label>Space<select disabled={wasShared} value={edit.space} onChange={e=>draft({...edit,space:+e.target.value,assignees:[account]})}>{spaces.map((p,i)=><option key={p} value={i}>{p}</option>)}</select></label>
{edit.id&&edit.space!==1&&<button type="button" className="share" onClick={()=>draft({...edit,space:1,assignees:[account]})}><UsersRound/>Move to Together</button>}
<p className="privacy">{edit.space===1?'Only selected people can see and edit this task and its notes. Keep yourself selected to retain access.':'Private to you · '+spaces[edit.space]}</p>
{edit.space===1&&<fieldset className="family"><legend>Assigned to</legend>
{people.map(p=><label key={p.account}><input type="checkbox" checked={edit.assignees.includes(p.account)}
onChange={e=>draft({...edit,assignees:e.target.checked?[...edit.assignees,p.account]:edit.assignees.filter(id=>id!==p.account)})}/>
{p.label}{p.account===account?' (you)':''}</label>)}
{!edit.assignees.length&&<p>Select at least one person.</p>}</fieldset>}
<label>Due date<input type="date" value={edit.date} onChange={e=>draft({...edit,date:e.target.value})}/></label>
<label>Important<input type="checkbox" checked={edit.star} onChange={e=>draft({...edit,star:e.target.checked})}/></label>
<div className="actions">{edit.id&&<button disabled={busy} type="button" className="late" onClick={()=>{if(confirm(wasShared?'Delete this task for all assignees?':'Delete this task?'))persist(edit,true)}}><Trash2/>Delete</button>}<button disabled={busy||!edit.title.trim()||(edit.space===1&&!edit.assignees.length)} className="primary">{moving?'Move to Together':edit.id?'Save changes':'Add task'}</button></div></form>}
{error&&<p role="alert">{error}</p>}</div></div>}
</>}
