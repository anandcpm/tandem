"use client"
import {readTasks,writeTask} from './cloud'
import {useState,useEffect,useRef} from 'react'
import {Layers,CalendarDays,CalendarClock,Star,CircleCheck,UserRound,UsersRound,BriefcaseBusiness,Search,Plus,ChevronDown,Menu,X,Check,Trash2,UserPlus,SlidersHorizontal,Calendar,} from 'lucide-react'
import Art from './art'
const spaces=['Personal','Together','Business'],icons=[UserRound,UsersRound,BriefcaseBusiness],views=['All tasks','Today','Upcoming','Important','Completed',...spaces],symbols=[Layers,CalendarDays,CalendarClock,Star,CircleCheck,...icons]
function day(n=0){let d=new Date();d.setDate(d.getDate()+n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function blank(space=0,date=''){return {id:'',title:'',note:'',space,date,who:space===1?2:0,done:false,star:false}}
type Task=ReturnType<typeof blank>
function examples(){return ['Book a dentist appointment','Pick up groceries','Review monthly expenses','Plan our weekend getaway','Schedule a car service','Follow up with the accountant','Order supplies','Update the family calendar','Morning walk','Pay utility bill'].map((title,j)=>({...blank([0,1,2,1,0,2,2,1,0,1][j],day([0,0,0,1,1,1,3,5,0,0][j])),id:'demo'+j,title,star:[0,2,3].includes(j),done:j>=8,who:[0,2,0,1,0,0,0,2,0,2][j]}))}
export default function Page({seat,panel}){
const guest=seat!==undefined
const [list,set]=useState<Task[]>(()=>{if(guest)return [];try{return JSON.parse(localStorage.getItem("tandem.v1")??"null")??examples()}catch{return examples()}}),[v,view]=useState(0),[q,search]=useState(''),[owner,assign]=useState(-1),[menu,toggle]=useState(false),[modal,show]=useState(''),[edit,draft]=useState(blank()),[closed,fold]=useState<string[]>([]),[error,warn]=useState('')
const today=day(),people=['Me','Spouse','Both']
const [busy,lock]=useState(false),[state,sync]=useState('Connecting…')
const generation=useRef(0)
async function refresh(){
  const n=++generation.current
  try{
    const tasks=await readTasks(seat)
    if(n===generation.current){set(tasks);sync('Updated '+new Date().toLocaleTimeString())}
  }catch{if(n===generation.current)sync('Could not refresh. Check your connection or sign in again.')}
}
useEffect(()=>{
  if(!guest)return
  const poll=()=>{if(!document.hidden)refresh()}
  poll()
  const timer=setInterval(poll,15000)
  document.addEventListener('visibilitychange',poll)
  return ()=>{generation.current++;clearInterval(timer);document.removeEventListener('visibilitychange',poll)}
},[])
async function shared(t:Task,remove=false){
  if(busy)return
  lock(true);warn('')
  try{
    if(await writeTask(t,seat,remove))show('')
    else warn('This task changed on another device. Close and reopen it to see the latest version.')
  }catch{warn('Save unconfirmed. Check the list and your connection before retrying.')}
  finally{await refresh();lock(false)}
}
function removeTask(t:Task){
  if(guest)return shared(t,true)
  save(list.filter(u=>u.id!==t.id))
}
function create(t:Task){
  const task={...t,id:crypto.randomUUID()}
  if(guest)return shared(task)
  save([...list,task])
}
function save(tasks:Task[]){
try{localStorage.setItem('tandem.v1',JSON.stringify(tasks)); set(tasks);show('');warn('')}
catch{warn("Could not save. Check browser storage settings.")}
}
function match(t:Task,i:number){return i===4?t.done:!t.done&&(i===0||i===1&&t.date===today||i===2&&t.date>today||i===3&&t.star||t.space===i-5)}
const filtered=list.filter(t=>match(t,v)&&(owner<0||owner===t.who)&&(t.title+' '+t.note).toLowerCase().includes(q.trim().toLowerCase())).sort((a,b)=>(a.date||'z').localeCompare(b.date||'z'))
function group(t:Task){return t.done?'Completed':!t.date?'No date':t.date<today?'Overdue':t.date===today?'Today':t.date===day(1)?'Tomorrow':'Upcoming'}
function go(i:number){view(i);search('');assign(-1);toggle(false);fold([])}
function open(t:Task){if(busy)return;warn('');draft(t);show(t.id?'Edit task':'New task')}
function add(date=v===1?today:v===2?day(1):''){open({...blank(guest?1:v>=5?v-5:owner>0?1:0,date),star:v===3,...(owner>=0&&(guest||v<5||v===6)?{who:owner}:{})})}
function change(t:Task){if(guest)return shared(t);save(list.map(u=>u.id===t.id?(t.id.startsWith("demo")&&modal==="Edit task"?{...t,id:crypto.randomUUID()}:t):u))}
const dateLabel=(s:string)=>new Date(s+'T12:00').toLocaleDateString('en-US',{month:'short',day:'numeric'})
return <>
{menu&&<button className="shade" aria-label="Close navigation" onClick={()=>toggle(false)}/>}
<aside className={menu?'shown':''}>
<div className="brand"><img width="34" alt="" src="./favicon.svg"/>Tandem</div>
{views.map((name,i)=>{const Icon=symbols[i];return guest&&[5,7].includes(i)?null:<div key={name}>{(i===0||i===5)&&<small>{i?'Spaces':'Overview'}</small>}<button className={'nav '+(v===i?'active':'')} onClick={()=>go(i)}><Icon className={i>=5?'c'+(i-5):''}/>{name}<span>{list.filter(t=>match(t,i)).length}</span></button></div>})}
<div className="bottom"><div className="profile">{guest?'Shared Together':'Saved in this browser'}</div></div></aside><main><div className="top"><button className="mobile" aria-label="Navigation" onClick={()=>toggle(true)}><Menu/></button><h1>{views[v]}</h1><button className="primary"  onClick={()=>add()}><Plus/>Add task</button></div>
{v===0&&!guest&&<section>{spaces.map((name,i)=>{let Icon=icons[i],n=list.filter(t=>match(t,i+5)).length;return <button className={'card bg'+i} key={name} onClick={()=>go(i+5)}><Art i={i}/><Icon className={'c'+i}/><strong>{name}</strong><span>{n} open task{n===1?'':'s'}</span></button>})}</section>}
{panel}<p style={{fontSize:14,color:"#52617b"}}>{guest?state+' · Checks every 15 seconds. Both partners can edit.':'Local tasks stay in this browser, including local Together tasks.'}</p><div className="tools"><label><Search/><input type="search" value={q} placeholder="Search tasks" onChange={e=>search(e.target.value)}/></label><label><SlidersHorizontal/><select aria-label="Filter by assignee" value={owner} onChange={e=>assign(+e.target.value)}><option value={-1}>Everyone</option>{people.map((p,i)=><option value={i} key={p}>{p}</option>)}</select><ChevronDown/></label></div>
{!modal&&error&&<p role="alert">{error}</p>}
{!filtered.length&&<center>{q||owner>=0?'No matching tasks':v===4?'Completed tasks will appear here.':'No open tasks here.'}</center>}
{Array.from(new Set(filtered.map(group))).map(g=>{const rows=filtered.filter(t=>group(t)===g);return <article key={g}>
<header><button onClick={()=>fold(closed.includes(g)?closed.filter(x=>x!==g):[...closed,g])}><ChevronDown style={{transform:closed.includes(g)?'rotate(-90deg)':''}}/>{g}<em>{rows.length}</em></button>{v!==4&&<button aria-label={'Add task in '+g} onClick={()=>add(g==='Today'?today:g==='Tomorrow'?day(1):g==='Upcoming'?day(2):g==='Overdue'?day(-1):'')}><Plus/></button>}</header>
{!closed.includes(g)&&rows.map(t=><div className="row" key={t.id}><button disabled={busy} aria-label={(t.done?'Reopen ':'Complete ')+t.title} className={'circle '+(t.done?'done':'')} onClick={()=>change({...t,done:!t.done})}>{t.done&&<Check/>}</button><button className="details" onClick={()=>open(t)}><span className={t.done?'strike':''}>{t.title}</span><span className={'tag bg'+t.space+' c'+t.space}>{spaces[t.space]}</span><span className="who">{people[t.who]}</span><span className={g==='Overdue'?'late':''}>{t.date&&<><Calendar/>{dateLabel(t.date)}</>}</span></button><button className="star" aria-label={'Important '+t.title} aria-pressed={t.star} disabled={busy} onClick={()=>change({...t,star:!t.star})}><Star/></button></div>)}</article>})}
{list.some(t=>t.id.startsWith('demo'))&&<footer>Sample tasks included <button onClick={()=>save(list.filter(t=>!t.id.startsWith('demo')))}>Clear samples</button></footer>}
</main>
{modal&&<div className="overlay" onMouseDown={e=>{if(e.target===e.currentTarget)show('')}} onKeyDown={e=>{if(e.key==='Escape')show('')}}><div role="dialog" aria-modal="true"><header>{modal}<button aria-label="Close" onClick={()=>show('')}><X/></button></header>
<form onSubmit={e=>{e.preventDefault();if(!edit.title.trim())return;edit.id?change(edit):create(edit)}}>
<input autoFocus required maxLength={200} placeholder="Task name" value={edit.title} onChange={e=>draft({...edit,title:e.target.value})}/>
<textarea placeholder="Notes (optional)" value={edit.note} maxLength={4000} onChange={e=>draft({...edit,note:e.target.value})}/>
<label>Space<select disabled={guest} value={edit.space} onChange={e=>draft({...edit,space:+e.target.value,who:+e.target.value===1?2:0})}>{spaces.map((p,i)=><option key={p} value={i}>{p}</option>)}</select></label>
{edit.space===1&&<label>Assigned to<select value={edit.who} onChange={e=>draft({...edit,who:+e.target.value})}>{people.map((p,i)=><option key={p} value={i}>{p}</option>)}</select></label>}
<label>Due date<input type="date" value={edit.date} onChange={e=>draft({...edit,date:e.target.value})}/></label>
<label>Important<input type="checkbox" checked={edit.star} onChange={e=>draft({...edit,star:e.target.checked})}/></label>
<div className="actions">{edit.id&&<button disabled={busy} type="button" className="late" onClick={()=>{if(confirm('Delete this task?'))removeTask(edit)}}><Trash2/>Delete</button>}<button disabled={busy||!edit.title.trim()} className="primary">{edit.id?'Save changes':'Add task'}</button></div></form>
{error&&<p role="alert">{error}</p>}</div></div>}
</>}
