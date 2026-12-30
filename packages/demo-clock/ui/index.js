const messages = {
  en: ['Runtime clock', 'Refresh', 'Reading time…', 'Could not read the clock. Try again.'],
  'zh-CN': ['运行时时钟', '刷新', '正在读取时间…', '无法读取时间，请重试。'],
}

export function mount(element, context) {
  const [title, refresh, pending, error] = messages[context.locale] ?? messages.en
  const panel = document.createElement('section')
  const heading = document.createElement('h2')
  const clock = document.createElement('time')
  const button = document.createElement('button')
  const status = document.createElement('p')
  heading.textContent = title
  clock.style.cssText = 'display:block;font:500 2rem monospace;margin-block:1rem'
  button.type = 'button'
  button.textContent = refresh
  status.setAttribute('role', 'status')
  panel.append(heading, clock, button, status)
  element.append(panel)

  let disposed = false
  let timer
  async function readTime() {
    button.disabled = true
    status.textContent = pending
    try {
      const { now } = await context.client.request('GET', '/status')
      if (disposed || context.signal.aborted) return
      if (!Number.isSafeInteger(now)) throw new Error('Invalid time')
      const start = performance.now()
      function tick() {
        const instant = new Date(now + performance.now() - start).toISOString()
        clock.dateTime = instant
        clock.textContent = instant.slice(11, 19) + ' UTC'
      }
      clearInterval(timer)
      tick()
      timer = setInterval(tick, 1000)
      status.textContent = ''
    } catch {
      if (!disposed && !context.signal.aborted) status.textContent = error
    } finally {
      button.disabled = false
    }
  }
  function unmount() {
    disposed = true
    clearInterval(timer)
    context.signal.removeEventListener('abort', unmount)
    panel.remove()
  }
  context.signal.addEventListener('abort', unmount, { once: true })
  button.onclick = readTime
  void readTime()
  return { unmount }
}
