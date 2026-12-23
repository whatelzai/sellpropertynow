async function signIn({credential}) {
  const message = document.querySelector('[role=status]')
  message.textContent = 'Checking access…'
  try {
    const response = await fetch('/api/portal', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({credential})
    })
    if (response.ok) return location.replace('/')
    message.textContent = 'Access denied. Use an approved Google account.'
  } catch {
    message.textContent = 'Could not connect. Please try again.'
  }
}
