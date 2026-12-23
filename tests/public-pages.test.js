const test = require('node:test')
const assert = require('node:assert/strict')
const {readFileSync} = require('node:fs')
const {join} = require('node:path')

const origin = 'https://sellpropertynow.vercel.app'
const read = file => readFileSync(join(__dirname, '../public', file), 'utf8')
const homes = {'en-MY': '/', 'ms-MY': '/ms'}
const forms = {'en-MY': '/enquiry', 'ms-MY': '/ms/enquiry'}

// These static pages use quoted attributes. Ignore whitespace and attribute order.
function attributes(tag) {
  return Object.fromEntries(Array.from(tag.matchAll(/([\w-]+)\s*=\s*(["'])(.*?)\2/g),
    ([, key, , value]) => [key, value]))
}

for (const routes of [homes, forms]) {
  for (const [locale, path] of Object.entries(routes)) {
    test(`${path} has reciprocal language links and local navigation`, () => {
      const file = routes === homes ? 'index.html' : 'enquiry.html'
      const html = read(path.startsWith('/ms') ? 'ms/' + file : file)
      assert.equal(attributes(html.match(/<html\b[^>]*>/i)[0]).lang, locale)
      const links = html.match(/<link\b[^>]*>/gi).map(attributes)
      const canonical = links.filter(l => l.rel === 'canonical')
      assert.deepEqual(canonical.map(l => l.href), [origin + path])
      for (const [lang, target] of Object.entries({...routes, 'x-default': routes['en-MY']})) {
        const alternate = links.filter(l => l.rel === 'alternate' && l.hreflang === lang)
        assert.deepEqual(alternate.map(l => l.href), [origin + target], lang)
      }

      const anchors = html.match(/<a\b[^>]*>/gi).map(a => attributes(a).href)
      if (routes === forms) {
        assert.ok(anchors.includes(homes[locale]), 'Missing local home link')
        return
      }
      assert.ok(!anchors.some(href => Object.values(forms).includes(href)), 'Enquiries should stay on the homepage')
      const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(match => match[1])
      assert.equal(ids.length, new Set(ids).size, 'Duplicate ID on homepage')
      for (const href of anchors.filter(href => href.startsWith('#'))) {
        assert.ok(html.includes('id="' + href.slice(1) + '"'), 'Missing destination for ' + href)
      }
      const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
      const schemas = scripts.filter(([, tag]) => attributes(tag).type === 'application/ld+json')
      assert.ok(schemas.length, 'Missing JSON-LD')
      for (const [, , body] of schemas) JSON.parse(body)
    })
  }
}

test('four illustrated sections lead to the same enquiry form as the standalone page', () => {
  for (const prefix of ['', 'ms/']) {
    const html = read(prefix + 'index.html')
    const sections = [...html.matchAll(/<section\b([^>]*)>([\s\S]*?)<\/section>/gi)]
    assert.deepEqual(sections.map(([, tag]) => attributes(tag).id || attributes(tag).class),
      ['hero', 'rental', 'why', 'contact'])
    for (const [i, [, , body]] of sections.entries()) {
      const heading = body.match(/<h[12]\b[^>]*>(.*?)<\/h[12]>/)[1]
      assert.ok(heading.includes('>' + (i + 1) + '</span>'))
      assert.doesNotMatch(heading, /\b(?:attention|interest|desire|action|perhatian|minat|hasrat|tindakan)\b/i)
      const image = attributes(body.match(/<img\b[^>]*>/)[0])
      assert.match(read(image.src), /<svg\b/)
    }
    assert.match(sections[0][2], /href="#contact"/)
    assert.equal(html.match(/<form\b/g).length, 1)
    const form = page => page.match(/<form id="seller"[\s\S]*?<\/form>/)[0].replace(/\s+/g, ' ')
    assert.equal(form(sections[3][2]), form(read(prefix + 'enquiry.html')))
    assert.match(html, /<script [^>]*src="\/seller\.js"/)
  }
})

test('the rent comparison is separate from lead intake in both languages', () => {
  for (const path of Object.values(homes)) {
    const html = read(path === '/' ? 'index.html' : 'ms/index.html')
    const rental = html.match(/<section id="rental"[\s\S]*?<\/section>/)[0]
    assert.doesNotMatch(rental, /<form\b/)
    const inputs = rental.match(/<input\b[^>]*>/g).map(attributes)
    assert.deepEqual(inputs.map(input => input.id), ['monthly-rent', 'monthly-instalment', 'monthly-fees'])
    for (const input of inputs) {
      assert.ok(rental.includes('for="' + input.id + '"'))
      assert.equal(input.inputmode, 'decimal')
      assert.equal(input.autocomplete, 'off')
    }
    assert.ok(rental.includes('href="#contact"'))
    for (const id of ['monthly-result', 'yearly-result', 'rent-needed']) {
      assert.ok(rental.includes('id="' + id + '"'), 'Missing rental result ' + id)
    }
    const [rent, payment, fees] = inputs.map(input => Number(input.value.replaceAll(',', '')))
    const fallback = rental.match(/<noscript>([\s\S]*?)<\/noscript>/)[1]
    assert.ok(fallback.includes('RM ' + (payment + fees - rent).toLocaleString('en-MY')))
  }
})

test('sitemap contains each canonical public URL once', () => {
  const urls = Array.from(read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g), m => m[1].trim())
  for (const path of [...Object.values(homes), ...Object.values(forms)]) {
    assert.equal(urls.filter(url => url === origin + path).length, 1, path)
  }
})

test('Malay translations match the steps, field keys and choice values in the enquiry form', () => {
  const groups = JSON.parse(read('questions.json'))
  const labels = JSON.parse(read('ms/labels.json'))
  const fields = groups.flatMap(([, items]) => items)
  const keys = {
    steps: groups.map(([title]) => title),
    fields: fields.map(([key]) => key),
    choices: fields.flatMap(([, , type]) => Array.isArray(type) ? type : [])
  }
  for (const [section, names] of Object.entries(keys)) {
    assert.deepEqual(new Set(Object.keys(labels[section])), new Set(names), section)
    for (const key of names) assert.match(labels[section][key], /\S/, key)
  }
})
