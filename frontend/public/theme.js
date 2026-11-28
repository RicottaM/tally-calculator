;(function () {
  var theme
  try {
    theme = JSON.parse(localStorage.getItem('tally.theme'))
  } catch {
    theme = null
  }
  if (theme !== 'light' && theme !== 'dark') {
    theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }
  document.documentElement.setAttribute('data-theme', theme)
})()
