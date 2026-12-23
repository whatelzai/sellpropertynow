const {createClient} = require('@supabase/supabase-js')
const url = 'https://oirwzirkaihmrynbpzpf.supabase.co'
function client(key, token) {
  return createClient(url, key, {
    auth: {persistSession:false, autoRefreshToken:false, detectSessionInUrl:false},
    global: {headers:token ? {Authorization:'Bearer '+token} : {}}
  })
}
async function authorized(token, config, connect = client) {
  if (!config || typeof token !== 'string' || token.length > 3800 || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token)) return false
  try {
    const db = connect(config.key,token)
    const {data,error} = await db.rpc('is_spn_admin')
    return !error && data === true
  } catch {
    return false
  }
}
async function login(body,nonce,config) {
  if (!config || !nonce || typeof body?.credential !== 'string' || body.credential.length > 8192) return null
  const {data,error} = await client(config.key).auth.signInWithIdToken({
    provider:'google',token:body.credential,nonce
  })
  if (error) return null
  return data.session?.access_token
}
module.exports = {login,authorized,client}
