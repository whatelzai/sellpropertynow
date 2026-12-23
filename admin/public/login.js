async function signIn({credential}) {
  const message = document.querySelector('[role=status]')
  message.textContent = 'Checking access…'
  try {
    const response = await fetch('/api/portal', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({credential})
    })
    // Refetch the signed-in page without dropping a link to #leads from an alert.
    if (response.ok) return location.reload()
    message.textContent = 'Access denied. Use an approved Google account.'
  } catch {
    message.textContent = 'Could not connect. Please try again.'
  }
}

const button = document.getElementById('google-button')
const googleId = window.google?.accounts?.id
function showLoadError() {
  button.hidden = true
  document.getElementById('load-error').hidden = false
}

if (!googleId) {
  showLoadError()
} else {
  googleId.initialize({
    client_id: button.dataset.clientId,
    nonce: button.dataset.nonce,
    callback: signIn
  })
  // Google accepts a pixel width. Redraw only when the panel changes width.
  let width = 0
  const resize = new ResizeObserver(() => {
    const next = Math.min(400, button.clientWidth)
    if (!next || next === width) return
    width = next
    button.replaceChildren()
    googleId.renderButton(button, {size: 'large', theme: 'outline', width})
  })
  resize.observe(button)
  setTimeout(() => {
    if (!button.childElementCount) showLoadError()
  }, 10000)
}
