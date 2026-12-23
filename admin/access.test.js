const test = require('node:test')
const assert = require('node:assert/strict')
const {configuration,authorized} = require('./access')
const env = {GOOGLE_CLIENT_ID:'test.apps.googleusercontent.com', ADMIN_EMAILS:'a@example.org,b@example.org,c@example.org,d@example.org'}
const config = configuration(env)
test('missing or oversized lists fail closed', () => {
  assert.equal(configuration({}),null)
  assert.equal(configuration({...env, ADMIN_EMAILS:env.ADMIN_EMAILS+',e@example.org'}),null)
  assert.equal(configuration({...env, ADMIN_EMAILS:'a@example.org'}),null)
})
test('only verified, current and approved Google identities pass',async () => {
  const check = claims => authorized('abc.def.ghi',config,{verifyIdToken:async ({audience})=>{
    assert.equal(audience,env.GOOGLE_CLIENT_ID)
    return {getPayload:()=>({email_verified:true,exp:Date.now()/1000+60,email:'A@example.org',...claims})}
  }})
  assert.equal(await check({}),true)
  for (const invalid of [{email_verified:false},{exp:0},{email:'e@example.org'}]) assert.equal(await check(invalid),false)
  assert.equal(await authorized('abc.def.ghi',config,{verifyIdToken:async()=>{throw Error()}}),false)
})
