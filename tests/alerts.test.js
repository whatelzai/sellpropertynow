const test = require('node:test')
const assert = require('node:assert/strict')
const notify = require('../lib/notify-admins')

const db = {rpc:()=>({abortSignal:async()=>({data:['admin@example.invalid']})})}
test.beforeEach(()=>{
  process.env.RESEND_API_KEY='test-key'
  process.env.RESEND_FROM='leads@example.invalid'
})
test('absent configuration or failed lookup sends nothing and never logs addresses',async t=>{
  const send=t.mock.method(global,'fetch',async()=>Response.json({}))
  const logs=t.mock.method(console,'error',()=>{})
  await notify({rpc(){throw Error('private@example.invalid')}},'test')
  await notify({rpc:()=>({abortSignal:async()=>({data:[],error:true})})},'test')
  delete process.env.RESEND_API_KEY
  await notify(db,'test')
  delete process.env.RESEND_FROM
  await notify(db,'test')
  assert.equal(send.mock.callCount(),0)
  assert.equal(logs.mock.callCount(),3)
  assert.ok(!JSON.stringify(logs.mock.calls).includes('@'))
})
test('retry a temporary failure with the same payload and idempotency key',async t=>{
  const sent=[]
  t.mock.method(global,'fetch',async (_,opts)=>{
    sent.push([opts.headers['Idempotency-Key'],opts.body])
    return new Response(null,{status:sent.length===1?503:200})
  })
  await notify(db,'test')
  assert.equal(sent.length,2)
  assert.deepEqual(sent[0],sent[1])
})
test('a rejected sender does not repeat delivery or throw into the form',async t=>{
  const send=t.mock.method(global,'fetch',async()=>new Response(null,{status:403}))
  const logs=t.mock.method(console,'error',()=>{})
  await notify(db,'test')
  assert.equal(send.mock.callCount(),1)
  assert.deepEqual(logs.mock.calls[0].arguments,['Resend declined lead alerts',403])
})
