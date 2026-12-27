import { PGlite } from '@electric-sql/pglite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const db = new PGlite()
const [a,b,c,id] = Array.from({length:4},()=>crypto.randomUUID())
await db.exec(`create role authenticated; create role anon; create schema auth;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$;
grant usage on schema auth to authenticated;
insert into auth.users values ('${a}'),('${b}'),('${c}');`)
await db.exec(readFileSync('database/setup.sql','utf8'))
await db.exec(`insert into tandem_members values ('${a}',0),('${b}',1); set role anon;`)
const sql = async s=>(await db.query(s)).rows
await assert.rejects(sql('select * from tandem_tasks'),/permission denied/)
const as = u=>db.exec(`set role authenticated; set test.uid='${u}'`)
const add = `insert into tandem_tasks(id,title,note,who,done,star) values ('${id}','test','',0,false,false) returning *`
await as(a)
assert.equal((await sql(add))[0].revision,1)
await as(b)
assert.deepEqual(await sql('select seat from tandem_members'),[{seat:1}])
assert.equal((await sql('update tandem_tasks set done=true where revision=1 returning *'))[0].revision,2)
await as(a)
assert.equal((await sql('select done from tandem_tasks'))[0].done,true)
assert.deepEqual(await sql('delete from tandem_tasks where revision=1 returning *'),[])
await as(c)
assert.deepEqual(await sql('select * from tandem_tasks'),[])
await assert.rejects(sql(add.replace(id,crypto.randomUUID())),/row-level security/)
assert.deepEqual(await sql('delete from tandem_tasks returning *'),[])
await assert.rejects(sql('update tandem_members set seat=0'),/permission denied/)
await as(b)
assert.equal((await sql('delete from tandem_tasks where revision=2 returning *')).length,1)
console.log('Household CRUD, conflict and access tests passed')
await db.close()
