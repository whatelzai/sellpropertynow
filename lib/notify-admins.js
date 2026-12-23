const {setTimeout: delay} = require('node:timers/promises')

const mailbox = /^[^@\s,;<>]+@[^@\s,;<>]+\.[^@\s,;<>]+$/
const dashboard = 'https://sellpropertynow-admin.vercel.app/#leads'

// This runs after the lead has been saved. Never send form fields or put them in logs.
module.exports = async function notifyAdmins(db, id) {
  const key = process.env.RESEND_API_KEY?.trim()
  const from = process.env.RESEND_FROM?.trim()
  if (!key && !from) return
  if (!key || !from || !mailbox.test(from)) {
    console.error('Lead alerts require RESEND_API_KEY and a sender address in RESEND_FROM')
    return
  }
  try {
    const {data, error} = await db.rpc('spn_notification_recipients').abortSignal(AbortSignal.timeout(4000))
    if (error || !Array.isArray(data) || !data.length || data.length > 4 ||
        data.some(address => typeof address !== 'string' || !mailbox.test(address))) {
      console.error('Lead alert recipient lookup failed')
      return
    }
    // Use separate envelopes so no recipient can see the other admins' addresses.
    const body = JSON.stringify(data.map(address => ({
      from: 'SellPropertyNow <' + from + '>',
      to: [address],
      subject: 'New seller enquiry | SellPropertyNow',
      text: 'A seller has submitted a property enquiry. Sign in to review the details and see who is handling it.\n\nOpen Leads\n' + dashboard
    })))
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await fetch('https://api.resend.com/emails/batch', {
          method: 'POST',
          headers: {
            Authorization: 'Bearer ' + key,
            'Content-Type': 'application/json',
            'Idempotency-Key': 'seller-enquiry/' + id
          },
          body,
          signal: AbortSignal.timeout(5000)
        })
        if (response.ok) return
        if (attempt || (response.status !== 429 && response.status < 500)) {
          console.error('Resend declined lead alerts', response.status)
          return
        }
      } catch (error) {
        if (attempt) throw error
      }
      await delay(1000)
    }
  } catch {
    console.error('Lead alerts could not be sent')
  }
}
