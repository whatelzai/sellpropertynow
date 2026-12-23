const {login, authorized, client} = require('../access')
const hosts = new Set(['sellpropertynow-admin.vercel.app','admin.sellpropertynow.biz'])
const cookie = '__Host-spn'

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'private, no-store')
  const {GOOGLE_CLIENT_ID:clientId,SUPABASE_PUBLISHABLE_KEY:key} = process.env
  const config = clientId && key ? {clientId,key} : null
  const {host, origin} = req.headers
  if (req.method === 'POST' && req.body?.action === 'manage') {
    if (!hosts.has(host) || origin !== 'https://' + host) return res.status(403).end()
    const token = req.cookies?.[cookie]
    if (!await authorized(token, config)) return res.status(401).end()
    const {id,pic,status}=req.body
    if (!['Edmund','Lisa','Terrence','Emily'].includes(pic) || !['New','Contacted','In discussion','Closed'].includes(status) || typeof id!=='string') return res.status(400).end()
    const {error}=await client(key,token).from('seller_enquiries').update({pic,status}).eq('id',id).select('id').single()
    return res.status(error?409:204).end()
  }
  if (req.method === 'POST') {
    if (!hosts.has(host) || origin !== 'https://' + host) return res.status(403).end()
    const logout = req.body?.action === 'logout'
    const token = logout ? '' : await login(req.body,req.cookies?.['__Host-nonce'],config)
    if (!logout && !await authorized(token, config)) return res.status(403).end()
    res.setHeader('Set-Cookie', ['__Host-nonce=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0',cookie + '=' + token +
      '; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=' + (logout ? 0 : 3600)])
    if (logout) return res.redirect(303, '/')
    return res.status(204).end()
  }
  if (req.method !== 'GET') return res.status(405).end()
  const ready = hosts.has(host) && config
  const authenticated = ready && await authorized(req.cookies?.[cookie], config)
  if(req.query?.view){
    if(!authenticated) return res.status(401).end()
    const db=client(key,req.cookies[cookie])
    if(req.query.view==='files'){
      const id=req.query.id
      if(typeof id!=='string'|| !/^[a-f0-9-]{36}$/.test(id)) return res.status(400).end()
      const bucket=db.storage.from('seller-files')
      const {data,error}=await bucket.list(id)
      if(error) return res.status(503).end()
      if(!data.length) return res.json([])
      const files=await bucket.createSignedUrls(data.map(f=>id+'/'+f.name),300,{download:true})
      if(files.error) return res.status(503).end()
      return res.json(files.data.map(f=>({name:f.path.split('/').pop(),url:f.signedUrl})))
    }
    const offset=Number(req.query.offset||0)
    if(!Number.isSafeInteger(offset)||offset<0) return res.status(400).end()
    let query=db.from('seller_enquiries').select('id,created_at,property_location,contact_details,preferred_timeline,pic,status,answers',{count:'exact'})
    for(const k of ['pic','status']) if(req.query[k]) query=query.eq(k,req.query[k])
    const {data,error,count}=await query.order('created_at',{ascending:false}).order('id',{ascending:false}).range(offset,offset+19)
    if(error) return res.status(503).end()
    return res.json({data,count})
  }
  const {randomBytes,createHash} = require('node:crypto')
  const nonce = randomBytes(32).toString('hex')
  const digest = createHash('sha256').update(nonce).digest('hex')
  if (ready && !authenticated) res.setHeader('Set-Cookie','__Host-nonce='+nonce+'; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=600')
  const signIn = ready ?
    `<script src="/login.js"></script>
    <div id="g_id_onload" data-client_id="${config.clientId}" data-nonce="${digest}" data-callback="signIn" data-auto_prompt="false"></div>
    <div class="g_id_signin" data-size="large"></div>
    <script src="https://accounts.google.com/gsi/client" async></script>
    <p role="status"></p>` :
    '<button disabled>Sign in with Google</button><p>Sign-in is not yet available.</p>'
  const content = authenticated ?
    `<h1>Seller enquiries</h1>
    <div id="filters"><label>Person in charge<select id="pic"><option value="">All PICs</option><option>Edmund</option><option>Lisa</option><option>Terrence</option><option>Emily</option></select></label>
    <label>Status<select id="status"><option value="">All statuses</option><option>New</option><option>Contacted</option><option>In discussion</option><option>Closed</option></select></label>
    <button id="refresh">Refresh</button></div>
    <p id="total" role="status"></p><div id="list"></div><div id="pages"></div>
    <script src="/inbox.js" defer></script>
    <form method="post" action="/api/portal"><button name="action" value="logout">Sign out</button></form>` :
    `<h1>Admin sign-in</h1><p>Use your approved Google account to continue.</p>${signIn}`
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.end(`<!doctype html><html lang="en"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>SellPropertyNow Admin</title><link rel="stylesheet" href="/style.css">
    <main class="${authenticated?'inbox':'login'}"><strong>SellPropertyNow</strong>${content}
    <p><a href="https://sellpropertynow.vercel.app/">Visit the public site</a></p></main></html>`)
}
