const {createClient} = require('@supabase/supabase-js')
const {createHmac} = require('node:crypto')
const {waitUntil} = require('@vercel/functions')
const notifyAdmins = require('../lib/notify-admins')
const questions = require('../public/questions.json').flatMap(group=>group[1])
const extension = new Map([['image/jpeg','jpg'],['image/png','png'],['image/webp','webp'],['application/pdf','pdf']])

function validate(body) {
  if (!body || body.website || body.consent !== true || !Array.isArray(body.files) ||
      body.files.length>10 || !body.files.every(type=>extension.has(type))) return
  const answers = {}
  for(const [key,,type] of questions) {
    if(key==='rent' && body.occupancy!=='Tenanted') continue
    const v = typeof body[key]==='string' && body[key].trim()
    if(!v || v.length>250 || v.includes('\0')) return
    if(Array.isArray(type) && !type.includes(v)) return
    if(type==='number' && !/^\d{1,12}(\.\d{1,2})?$/.test(v)) return
    if(type==='email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) return
    if(type==='tel' && (!/^\+?[\d ()-]+$/.test(v) || !/^\d{7,15}$/.test(v.replace(/\D/g,'')))) return
    answers[key]=v
  }
  return answers
}

module.exports = async (req,res)=>{
  res.setHeader('Cache-Control','no-store')
  if(req.method!=='POST') return res.status(405).end()
  if(!['https://sellpropertynow.vercel.app','https://sellpropertynow.biz'].includes(req.headers.origin)) return res.status(403).end()
  const answers=validate(req.body)
  if(!answers) return res.status(400).end()
  try {
    const key=process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
    const db=createClient('https://oirwzirkaihmrynbpzpf.supabase.co',key,{auth:{persistSession:false}})
    const fingerprint_key=createHmac('sha256',key).update(req.headers['x-vercel-forwarded-for'] || req.headers['x-forwarded-for'] || 'unknown').digest('hex')
    const {data:id,error}=await db.rpc('submit_seller',{data:answers,fingerprint_key})
    if(error) return res.status(503).end()
    if(!id) return res.status(429).end()
    waitUntil(notifyAdmins(db,id))
    const urls=await Promise.all(req.body.files.map(async (type,i)=>{
      try {
        const {data}=await db.storage.from('seller-files').createSignedUploadUrl(id+'/'+(i+1)+'.'+extension.get(type))
        return data?.signedUrl || null
      } catch { return null }
    }))
    return res.status(201).json({urls})
  } catch { return res.status(503).end() }
}
module.exports.validate=validate
