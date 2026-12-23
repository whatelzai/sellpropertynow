const test=require('node:test')
const assert=require('node:assert/strict')
const intake=require('../api/enquiry')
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
