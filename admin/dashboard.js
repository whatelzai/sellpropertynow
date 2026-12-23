const icons={
  home:'M2 11 12 2l10 9v11h-7v-8H9v8H2z',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM15 15l6 6',
  copy:'M9 9h12v12H9zM15 6V3H3v12h3',
  refresh:'M20 10a8 8 0 1 0-1 7M20 4v6h-6',
  external:'M13 4h7v7M20 4 10 14M10 5H4v15h15v-6',
  overview:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  sidebar:'M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM9 3v18m8-12-3 3 3 3',
  leads:'M2 4h20v16H2zM2 9h20M2 14h20M9 9v11',
  bell:'M18 8a6 6 0 0 0-12 0c0 5-2 7-3 9h18c-1-2-3-4-3-9ZM10 20a2 2 0 0 0 4 0',
  close:'M6 6l12 12M18 6 6 18',
  settings:'M10 2h4l.6 2.7 2 .9 2.4-1.4 2.8 2.8-1.4 2.4.9 2 2.7.6v4l-2.7.6-.9 2 1.4 2.4-2.8 2.8-2.4-1.4-2 .9L14 26h-4l-.6-2.7-2-.9L5 23.8 2.2 21l1.4-2.4-.9-2L0 16v-4l2.7-.6.9-2L2.2 7 5 4.2l2.4 1.4 2-.9zM16 14a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  logout:'M10 3H4v18h6M10 12h11m-5-5 5 5-5 5'
}
const icon=name=>`<svg aria-hidden="true" width="18" height="18" viewBox="${name==='settings'?'-1 1 26 26':'0 0 24 24'}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="${icons[name]}"/></svg>`

module.exports = email => {
  const account=email.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
  const initial=Array.from(email)[0].toUpperCase().replaceAll('&','&amp;').replaceAll('<','&lt;')
  return `<aside id="sidebar">
    <div class="sidebar-heading">
      <strong>${icon("home")}SellPropertyNow</strong>
      <button type="button" id="sidebar-toggle" aria-controls="sidebar" aria-expanded="true" title="Collapse sidebar" aria-label="Collapse sidebar">${icon('sidebar')}</button>
    </div>
    <nav aria-label="Workspace">
      <a href="#overview" aria-label="Overview" title="Overview">${icon('overview')}<span>Overview</span></a>
      <a href="#leads" aria-label="Leads" title="Leads">${icon('leads')}<span>Leads</span></a>
    </nav>
    <footer>
      <span class="avatar" role="img" aria-label="Signed in as ${account}" title="${account}">${initial}</span>
      <span class="account" title="${account}" aria-hidden="true">${account}</span>
      <form method="post" action="/api/portal">
        <button id="notifications" type="button" title="Notifications" aria-label="Notifications" popovertarget="notification-panel">
          ${icon('bell')}<span id="notification-count" aria-hidden="true" hidden></span>
        </button>
        <a href="#settings" title="Settings" aria-label="Settings">${icon('settings')}</a>
        <button name="action" value="logout" title="Log out" aria-label="Log out">${icon('logout')}</button>
      </form>
    </footer>
  </aside>
  <section popover id="notification-panel" aria-labelledby="notification-title">
    <div class="heading"><h2 id="notification-title">New leads</h2>
      <button type="button" popovertarget="notification-panel" popovertargetaction="hide" aria-label="Close notifications">${icon('close')}</button>
    </div>
    <div id="notification-list" aria-live="polite"></div>
    <button type="button" id="view-new">View all new leads →</button>
  </section>
  <div class="workspace">
    <header><span>Workspace</span><span aria-hidden="true">/</span><b id="crumb">Overview</b>
    <a href="https://sellpropertynow.vercel.app/" target="_blank" rel="noopener">Public site ${icon("external")}</a></header>
    <article>
    <div class="heading top"><h1 id="title">Overview</h1><button id="share">${icon('copy')}<span>Copy form link</span></button></div>
    <section id="overview">
      <div id="counts" aria-live="polite"></div>
      <div class="heading"><h2>Recent leads</h2><a href="#leads">View all leads →</a></div>
    </section>
    <section id="filters" hidden>
      <label class="search">${icon("search")}<input type="search" id="search" aria-label="Search sellers and addresses" placeholder="Search seller or address" maxlength="80"></label>
      <label>Person in charge<select id="pic"><option value="">All PICs</option><option>Edmund</option><option>Lisa</option><option>Terrence</option><option>Emily</option></select></label>
      <label>Status<select id="status"><option value="">All statuses</option><option>New</option><option>Contacted</option><option>In discussion</option><option>Closed</option></select></label>
      <button id="refresh" title="Refresh leads" aria-label="Refresh leads">${icon("refresh")}</button>
    </section>
    <section id="sheet">
      <div class="scroll" tabindex="0" aria-label="Lead spreadsheet">
        <table aria-label="Seller leads"><thead><tr><th>#</th><th>Seller</th><th>PIC</th><th>Status</th><th>Phone</th><th>Property address</th><th>Received (MYT)</th><th>Sell within</th><th>Value (RM)</th><th>Email</th></tr></thead>
        <tbody id="list"></tbody></table>
      </div>
      <div id="empty" hidden>
        <svg width="128" height="84" viewBox="0 0 128 84" fill="none" stroke="#526880" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true">
          <path fill="#e8eff9" d="M8 39 29 21l21 18v30H8zM75 36l19-15 24 19v29H75z"/>
          <path fill="white" d="M35 30 64 6l29 24v39H35z"/>
          <path stroke="#2158b4" stroke-width="3" d="M28 36 64 5l36 31"/>
          <path d="M16 44h10v12H16zM101 44h9v12h-9zM45 34h12v12H45zM70 34h12v12H70zM2 69h124"/>
          <path fill="#2158b4" stroke="#2158b4" d="M56 53h16v16H56z"/>
          <path stroke="#b7c6d7" d="M22 75h83M47 80h33"/>
        </svg>
        <h2 id="emptyTitle"></h2><p id="hint"></p>
        <button id="clear">Clear filters</button>
        <a id="preview" href="https://sellpropertynow.vercel.app/enquiry" target="_blank" rel="noopener">Open enquiry form ${icon('external')}</a>
      </div>
      <p id="total" role="status"></p><div id="pages"></div>
    </section>
    <section id="settings" hidden>
      <h2>Account</h2>
      <div class="identity"><span class="avatar">${initial}</span><div><b>${account}</b><small>Signed in with Google</small></div></div>
      <h2>Table preferences</h2>
      <fieldset><legend>Row spacing</legend>
        <label><input type="radio" name="density" value="normal" checked> Comfortable<i aria-hidden="true">${'<span></span>'.repeat(4)}</i></label>
        <label><input type="radio" name="density" value="compact"> Compact<i aria-hidden="true">${'<span></span>'.repeat(6)}</i></label>
      </fieldset>
      <p>Your choice is saved in this browser.</p>
      <div class="zone">Time zone <b>Malaysia (UTC+8)</b></div>
    </section>
    <dialog id="detail" aria-labelledby="seller"><div class="heading"><h2 id="seller"></h2><button id="close">Close</button></div><div id="record"></div></dialog>
  </article></div>
  <script src="/sidebar.js" defer></script>
  <script src="/inbox.js" defer></script>`
}
