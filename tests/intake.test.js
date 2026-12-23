const test=require('node:test')
const assert=require('node:assert/strict')
const intake=require('../api/enquiry')
delete process.env.RESEND_API_KEY
delete process.env.RESEND_FROM
const data={consent:true,files:['image/jpeg']}
for(const [key,,type] of require('../public/questions.json').flatMap(g=>g[1])) {
  data[key]=Array.isArray(type)?type[0]:type==='number'?'1':'Sample'
}
Object.assign(data,{email:'test@example.invalid',phone:'0120000000',address:'Example address'})
test('conditionals, required answers and upload limits',()=>{
  assert.equal(intake.validate(data).rent,undefined)
  for(const patch of [{email:'bad'},{phone:'1'},{name:''},{consent:false},{files:['text/html']},{files:Array(11).fill('image/png')},{occupancy:'Tenanted',rent:''}]){
    assert.equal(intake.validate({...data,...patch}),undefined)
  }
})
test('server controls routing and upload paths', async t=>{
  process.env.SUPABASE_SECRET_KEY='test-only'
  const id='12345678-0000-0000-0000-000000000000'
  const paths=[]
  t.mock.method(global,'fetch',async (url,opts)=>{
    paths.push(String(url))
    if(String(url).includes('submit_seller')){
      const payload=JSON.parse(opts.body)
      assert.equal(payload.data.pic,undefined)
      assert.equal(payload.data.email,data.email)
      return Response.json(id)
    }
    return Response.json({url:'/object/upload/sign/seller-files/'+id+'/1.jpg?token=test'})
  })
  const result={setHeader(){},status(code){this.code=code;return this},end(){},json(body){this.body=body}}
  await intake({method:'POST',headers:{origin:'https://sellpropertynow.vercel.app'},body:{...data,pic:'Emily'}},result)
  assert.equal(result.code,201)
  assert.equal(paths.length,2)
  assert.match(result.body.urls[0],new RegExp(id+'/1.jpg'))
})

test('only saved enquiries trigger separate private alerts to active admins',async t=>{
  process.env.SUPABASE_SECRET_KEY='test-only'
  process.env.RESEND_API_KEY='mock-key'
  process.env.RESEND_FROM='leads@example.invalid'
  const id='12345678-0000-0000-0000-000000000000'
  const recipients=[1,2,3,4].map(n=>'admin'+n+'@example.invalid')
  const pending=[], requests=[], deliveries=[]
  const context=Symbol.for('@vercel/request-context')
  globalThis[context]={get:()=>({waitUntil:job=>pending.push(job)})}
  t.after(()=>{
    delete globalThis[context]
    delete process.env.RESEND_API_KEY
    delete process.env.RESEND_FROM
  })
  let saved=false
  t.mock.method(global,'fetch',async (url,opts)=>{
    requests.push(String(url))
    if(String(url).endsWith('/rpc/submit_seller')) return Response.json(saved?id:null)
    if(String(url).endsWith('/rpc/spn_notification_recipients')) return Response.json(recipients)
    deliveries.push(opts)
    return Response.json({data:[]})
  })
  const req={method:'POST',headers:{origin:'https://sellpropertynow.vercel.app'},body:{...data,files:[],to:data.email}}
  const result={setHeader(){},status(code){this.code=code;return this},end(){},json(body){this.body=body}}
  await intake(req,result)
  assert.equal(result.code,429)
  assert.equal(pending.length,0)
  assert.equal(requests.length,1)
  saved=true
  await intake(req,result)
  assert.equal(result.code,201)
  assert.deepEqual(result.body,{urls:[]})
  assert.equal(pending.length,1)
  await pending[0]
  assert.equal(requests.at(-1),'https://api.resend.com/emails/batch')
  assert.equal(deliveries.length,1)
  const [out]=deliveries
  assert.equal(out.headers['Idempotency-Key'],'seller-enquiry/'+id)
  assert.equal(out.headers.Authorization,'Bearer mock-key')
  const messages=JSON.parse(out.body)
  assert.deepEqual(messages.map(m=>m.to),recipients.map(email=>[email]))
  for(const message of messages){
    assert.deepEqual(Object.keys(message).sort(),['from','subject','text','to'])
    assert.equal(message.from,'SellPropertyNow <leads@example.invalid>')
    assert.ok(message.text.includes('https://sellpropertynow-admin.vercel.app/#leads'))
    for(const field of [data.name,data.address,data.email,data.phone,...recipients]){
      assert.ok(!(message.subject+message.text).includes(field))
    }
  }
})
