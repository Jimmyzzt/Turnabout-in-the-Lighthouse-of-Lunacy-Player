// The engine indexes the viewer's children by page number. Keep the overlay outside it.
const showEvidenceTranslation = (() => {
  const view = document.getElementById('cr-item-check-contents')
  const box = document.createElement('div')
  box.id = 'evidence-translation'
  box.hidden = true
  box.innerHTML = '<div class="translation-grip">⠿　证物译文<button type="button" aria-expanded="true">折叠</button></div><div class="translation-copy"></div>'
  view.after(box)
  const grip = box.firstElementChild, button = grip.firstElementChild, copy = box.lastElementChild
  let x = Infinity, y = 16, drag

  function place() {
    if (!view.clientWidth || !box.offsetWidth) return
    const width = view.clientWidth, height = view.clientHeight
    box.style.maxWidth = width + 'px'
    box.style.maxHeight = height + 'px'
    const left = Math.max(0, Math.min(x, width - box.offsetWidth - (x === Infinity ? 16 : 0)))
    const top = Math.max(0, Math.min(y, height - box.offsetHeight))
    box.style.left = view.offsetLeft + left + 'px'
    box.style.top = view.offsetTop + top + 'px'
  }
  const resize = new ResizeObserver(place)
  resize.observe(view)
  resize.observe(box)
  button.onclick = () => {
    copy.hidden = !copy.hidden
    button.textContent = copy.hidden ? '展开' : '折叠'
    button.setAttribute('aria-expanded', String(!copy.hidden))
    place()
  }
  grip.onpointerdown = e => {
    if (e.target !== grip || e.button !== 0 || !e.isPrimary) return
    grip.setPointerCapture(e.pointerId)
    drag = {id:e.pointerId, dx:e.clientX - box.offsetLeft, dy:e.clientY - box.offsetTop}
  }
  grip.onpointermove = e => {
    if (drag?.id !== e.pointerId) return
    x = e.clientX - drag.dx - view.offsetLeft
    y = e.clientY - drag.dy - view.offsetTop
    place()
  }
  grip.onlostpointercapture = () => { drag = null }
  return (page,key) => {
    const text = page.type === 'image' && AAOTranslations.images[page.content.split('/').pop()]
    box.hidden = !text
    copy.replaceChildren()
    if (!text) return
    for (const line of text.split('\n')) {
      const row = document.createElement('div')
      if (line.startsWith('>')) row.className = 'handwritten'
      row.textContent = line.replace(/^>/, '')
      copy.append(row)
    }
    Bilingual.highlight(copy,key)
    copy.scrollTop = 0
    place()
  }
})()
