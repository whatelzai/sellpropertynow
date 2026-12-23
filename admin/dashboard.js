const icons={
  overview:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  leads:'M2 4h20v16H2zM2 9h20M2 14h20M9 9v11',
  settings:'M3 6h5m4 0h9M3 12h11m4 0h3M3 18h3m4 0h11M8 4h4v4H8zM14 10h4v4h-4zM6 16h4v4H6z',
  logout:'M10 3H4v18h6M10 12h11m-5-5 5 5-5 5'
}
const icon=name=>`<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round">${icons[name]}</svg>`

module.exports = email => {
  const account=email.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  return `<aside>
    <strong>SellPropertyNow</strong>
    <nav aria-label="Workspace">
      <a href="#overview">${icon('overview')}Overview</a>
      <a href="#leads">${icon('leads')}Leads</a>
    </nav>
    <footer>
      <small>Signed in as</small><div class="account">${account}</div>
      <form method="post" action="/api/portal">
        <a href="#settings">${icon('settings')}Settings</a>
        <button name="action" value="logout">${icon('logout')}Log out</button>
      </form>
    </footer>
  </aside>
  <article>
    <header><h1 id="title">Overview</h1><a href="https://sellpropertynow.vercel.app/">Public site ↗</a></header>
    <section id="overview">
      <h2>Leads by status</h2><div id="counts" aria-live="polite"></div>
      <div class="heading"><h2>Recent leads</h2><a href="#leads">View all leads →</a></div>
    </section>
    <section id="filters" hidden>
      <label>Person in charge<select id="pic"><option value="">All PICs</option><option>Edmund</option><option>Lisa</option><option>Terrence</option><option>Emily</option></select></label>
      <label>Status<select id="status"><option value="">All statuses</option><option>New</option><option>Contacted</option><option>In discussion</option><option>Closed</option></select></label>
      <button id="refresh">Refresh</button>
    </section>
    <section id="sheet">
      <div class="scroll" tabindex="0" aria-label="Lead spreadsheet">
        <table aria-label="Seller leads"><thead><tr><th>#</th><th>Seller</th><th>PIC</th><th>Status</th><th>Phone</th><th>Property address</th><th>Received (MYT)</th><th>Sell within</th><th>Value (RM)</th><th>Email</th></tr></thead>
        <tbody id="list"></tbody></table>
      </div>
      <p id="total" role="status"></p><div id="pages"></div>
    </section>
    <section id="settings" hidden>
      <h2>Account</h2><p>Signed in with Google as <b>${account}</b></p>
      <h2>Table preferences</h2>
      <label>Row spacing<select id="density"><option value="normal">Comfortable</option><option value="compact">Compact</option></select></label>
      <p>Saved in this browser. Dates use Malaysia time.</p>
    </section>
    <dialog id="detail" aria-labelledby="seller"><div class="heading"><h2 id="seller"></h2><button id="close">Close</button></div><div id="record"></div></dialog>
  </article>
  <script src="/inbox.js" defer></script>`
}
