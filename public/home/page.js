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
