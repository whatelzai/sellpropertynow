// All sections remain readable without JavaScript or with reduced motion.
const motion = matchMedia('(prefers-reduced-motion: no-preference)')
if (motion.matches && 'IntersectionObserver' in window) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      reveal.unobserve(entry.target)
      if (motion.matches) entry.target.classList.add('arrive')
    }
  }, {rootMargin: '0px 0px -4% 0px'})
  document.querySelectorAll('main section:not(.hero), footer').forEach(el => reveal.observe(el))
}

// Work in sen so, for example, 0.30 - 0.20 - 0.10 breaks even.
function readSen(value) {
  const match = /^(\d{1,6}|\d{1,3},\d{3})(?:\.(\d{1,2}))?$/.exec(value.trim())
  if (!match) return null
  return Number(match[1].replace(',', '')) * 100 + Number((match[2] || '').padEnd(2, '0'))
}

function rentalComparison() {
  const root = document.getElementById('rental')
  if (!root) return
  const fields = [...root.querySelectorAll('input')]
  const numbers = document.getElementById('rent-numbers')
  const title = document.getElementById('balance-title')
  const malay = document.documentElement.lang.startsWith('ms')
  const shortfall = title.textContent
  const surplus = malay ? 'Baki selepas kos bulanan' : 'Left after these costs each month'
  const even = malay ? 'Sewa sama dengan kos bulanan' : 'Rent covers these costs exactly'
  const format = sen => (sen / 100).toLocaleString('en-MY', {minimumFractionDigits: sen % 100 ? 2 : 0})

  function update() {
    const amounts = fields.map(field => {
      const amount = readSen(field.value)
      field.setAttribute('aria-invalid', String(amount === null))
      return amount
    })
    const invalid = amounts.includes(null)
    document.getElementById('rent-error').hidden = !invalid
    numbers.hidden = invalid
    if (invalid) return

    const [rent, instalment, fees] = amounts
    const costs = instalment + fees
    const gap = Math.abs(rent - costs)
    document.getElementById('rent-needed').textContent = 'RM ' + format(costs)
    title.textContent = rent < costs ? shortfall : rent > costs ? surplus : even
    const monthly = document.getElementById('monthly-result')
    monthly.textContent = 'RM ' + format(gap)
    monthly.toggleAttribute('data-long', monthly.textContent.length > 11)
    document.getElementById('yearly-result').textContent = 'RM ' + format(gap * 12)
    for (const [id, amount] of [['rent-amount', rent], ['cost-amount', costs]]) {
      const item = document.getElementById(id)
      item.textContent = 'RM ' + format(amount)
      item.parentElement.style.setProperty('--amount', amount / Math.max(1, rent, costs))
    }
  }
  for (const field of fields) {
    field.addEventListener('focus', () => field.select())
    field.addEventListener('input', update)
    field.addEventListener('blur', () => {
      const amount = readSen(field.value)
      if (amount !== null) field.value = format(amount)
    })
  }
  document.getElementById('rent-reset').addEventListener('click', () => {
    for (const field of fields) field.value = field.defaultValue
    update()
  })
  document.getElementById('rent-fields').hidden = false
  update()
}
rentalComparison()
