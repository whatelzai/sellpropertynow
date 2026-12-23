module.exports = (clientId, digest) => {
  const google = clientId ? `
    <div id="google-button" data-client-id="${clientId}" data-nonce="${digest}"></div>
    <p role="status"></p>
    <p id="load-error" role="alert" hidden>Google sign-in couldn’t load. <a href="/">Try again</a></p>
    <noscript>Enable JavaScript to sign in with Google.</noscript>
    <script src="https://accounts.google.com/gsi/client" defer></script>
    <script src="/login.js" defer></script>`
    : '<p role="status">Sign-in is unavailable. Please try again later.</p>'

  return `<img src="/gate.webp" alt="" width="960" height="640">
    <div class="panel">
      <div class="brand">
        <svg width="26" height="26" viewBox="0 0 40 40" aria-hidden="true"><path fill="currentColor" d="M1 18 20 2l19 16v20H24V23h-8v15H1z"/></svg>
        SellPropertyNow
      </div>
      <section aria-labelledby="title">
        <h1 id="title">Admin sign-in</h1>
        <p class="intro">Use your approved Google account to manage seller enquiries.</p>
        ${google}
      </section>
      <a class="public" href="https://sellpropertynow.vercel.app/">
        Visit the public site
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 19 19 5M5 5h14v14"/></svg>
      </a>
    </div>`
}
