const {login, authorized} = require('../access')
const hosts = new Set(['sellpropertynow-admin.vercel.app','admin.sellpropertynow.biz'])
const cookie = '__Host-spn'

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'private, no-store')
  const {GOOGLE_CLIENT_ID:clientId,SUPABASE_PUBLISHABLE_KEY:key} = process.env
  const config = clientId && key ? {clientId,key} : null
  const {host, origin} = req.headers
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
    `<h1>Admin home</h1><p>You’re signed in. Seller enquiries are currently closed.</p>
    <form method="post" action="/api/portal"><button name="action" value="logout">Sign out</button></form>` :
    `<h1>Admin sign-in</h1><p>Use your approved Google account to continue.</p>${signIn}`
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.end(`<!doctype html><html lang="en"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>SellPropertyNow Admin</title><link rel="stylesheet" href="/style.css">
    <main><strong>SellPropertyNow</strong>${content}
    <p><a href="https://sellpropertynow.vercel.app/">Visit the public site</a></p></main></html>`)
}
