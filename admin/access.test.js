const test = require('node:test')
const assert = require('node:assert/strict')
const {authorized,login} = require('./access')
test('only an affirmative Supabase admin result allows access', async () => {
  for (const result of [{data:true},{data:false},{data:null},{error:true,data:true}]) {
    const connect = () => ({rpc:async name => name === 'is_spn_admin' ? result : null})
    assert.equal(await authorized('a.b.c',{},connect), result.data===true && !result.error)
  }
})
test('missing nonce, malformed sessions and unavailable database fail closed', async () => {
  assert.equal(await login({credential:'test'},null,{}),null)
  assert.equal(await authorized('invalid',{}),false)
  assert.equal(await authorized('a.b.c',{},()=>{throw Error()}),false)
})
