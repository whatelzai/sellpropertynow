const { OAuth2Client } = require('google-auth-library')
const google = new OAuth2Client()

function configuration(env) {
  const clientId = env.GOOGLE_CLIENT_ID?.trim()
  const emails = new Set((env.ADMIN_EMAILS || '').toLowerCase().split(',').map(x => x.trim()))
  if (!clientId || !/^[\w-]+\.apps\.googleusercontent\.com$/.test(clientId)) return null
  if (emails.size !== 4 || [...emails].some(x => !/^[^@\s]+@[^@\s]+$/.test(x))) return null
  return {clientId, emails}
}

async function authorized(token, config, verifier = google) {
  if (!config || typeof token !== 'string' || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token) || token.length > 3800) return false
  try {
    const ticket = await verifier.verifyIdToken({idToken: token, audience: config.clientId})
    const claims = ticket.getPayload()
    return claims.email_verified === true && claims.exp > Date.now()/1000 &&
      config.emails.has(claims.email.toLowerCase())
  } catch {
    return false
  }
}
module.exports = {configuration, authorized}
