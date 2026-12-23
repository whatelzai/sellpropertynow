(() => {
  const toggle = document.getElementById('sidebar-toggle')
  const inbox = toggle.closest('.inbox')
  const mobile = window.matchMedia('(max-width: 900px)')
  const key = 'sidebar-collapsed'
  let desktopCollapsed = false
  let mobileCollapsed = false
  try { desktopCollapsed = localStorage.getItem(key) === 'true' } catch {}

  function render() {
    const collapsed = mobile.matches ? mobileCollapsed : desktopCollapsed
    const label = (collapsed ? 'Expand ' : 'Collapse ') + (mobile.matches ? 'navigation' : 'sidebar')
    inbox.classList.toggle('sidebar-collapsed', collapsed)
    toggle.setAttribute('aria-expanded', String(!collapsed))
    toggle.setAttribute('aria-label', label)
    toggle.title = label
  }

  toggle.addEventListener('click', () => {
    if (mobile.matches) {
      mobileCollapsed = !mobileCollapsed
    } else {
      desktopCollapsed = !desktopCollapsed
      try { localStorage.setItem(key, String(desktopCollapsed)) } catch {}
    }
    render()
  })
  mobile.addEventListener('change', render)
  render()
})()
