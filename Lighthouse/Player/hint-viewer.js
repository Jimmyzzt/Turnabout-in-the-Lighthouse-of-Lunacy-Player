function setupHintViewer(library) {
  const chapters = {
    140367:['I','第一幕'], 143328:['II','第二幕'], 143685:['III','第三幕'],
    144345:['Δ','第四幕 Δ'], 145622:['O','第五幕 O']
  }
  const id = trial_information.id
  const label = (en,zh) => Bilingual.zh ? zh : en
  if(window.endingReplay){
    library.hidden=true
    library.style.display='none'
    const exit=document.createElement('button')
    exit.className='desk-link'
    exit.dataset.localeContent='replay'
    const update=()=>exit.textContent=label('Exit replay','退出回放')
    update()
    document.addEventListener('aao-language',update)
    exit.onclick=endingReplay.exit
    return exit
  }
  library.onclick = event => {
    event.preventDefault()
    if (confirm(label('Save your game before leaving. Unsaved progress will be lost. Return to the library?',
      '请先存档。返回章节选择会丢失未保存的进度。确定离开当前章节吗？'))) location.href = library.href
  }
  const trigger = document.createElement('button')
  trigger.className = 'desk-link'
  trigger.setAttribute('aria-haspopup','dialog')
  const dialog = document.createElement('dialog')
  dialog.id = 'author-hints'
  dialog.setAttribute('aria-labelledby','hints-heading')
  document.body.append(dialog)

  function add(parent,tag,text) {
    const node = document.createElement(tag)
    if (text) node.textContent = text
    parent.append(node)
    return node
  }
  const names = {'Side Room':'侧室','Main Hall':'大厅','Display Room':'陈列室',
    'Crime Scene':'案发现场',Train:'列车',Coast:'海岸',Continue:'后续步骤',
    'Thought route':'思维路线',Walkthrough:'通关步骤'}
  const refresh = []
  function render() {
    dialog.replaceChildren()
    const header = add(dialog,'div')
    const chapter = chapters[id]
    const heading = add(header,'strong')
    heading.id = 'hints-heading'
    const close = add(header,'button','×')
    close.onclick = () => dialog.close()
    const body = add(dialog,'section')
    const intro = add(body,'p')
    const toggle = add(body,'label')
    const check = add(toggle,'input')
    check.type = 'checkbox'
    const caption = add(toggle,'span')
    refresh.push(()=>{
      heading.textContent = trigger.textContent+' · '+label('Act '+chapter[0],chapter[1])
      close.setAttribute('aria-label',label('Close','关闭'))
      intro.textContent = label('Blackrune’s original walkthrough. Open one hint at a time. Solutions reveal answers.',
        '原作者 Blackrune 的攻略。建议逐条展开提示，解答和通关步骤会直接揭晓答案。')
      caption.textContent = label(' Show section titles (possible spoilers)',' 显示小节标题（可能含剧透）')
    })
    authorHints[id].forEach(([en,zh,rows],i)=>{
      const section = add(body,'details')
      const title = add(section,'summary')
      const number = add(title,'span')
      const subtitle = add(title,'span')
      refresh.push(()=>{
        number.textContent = label('Section ','小节 ')+(i+1)
        subtitle.textContent = ' · '+label(en,zh)
      })
      subtitle.hidden = true
      function updateTitle(){ subtitle.hidden = !section.open && !check.checked }
      check.addEventListener('change',updateTitle)
      section.ontoggle = () => {
        updateTitle()
        if (!section.open) section.querySelectorAll('details').forEach(child=>child.open=false)
      }
      for (const [key,original,translated] of rows) {
        const part = add(section,'details')
        const hint = key.startsWith('Hint')
        part.className = hint ? 'clue' : 'answer'
        const name = names[key] || key.replace('Hint','提示').replace('Solution','解答')
        const summary = add(part,'summary')
        refresh.push(()=>{
          summary.textContent = label(key,name)
          if (part.open) renderText()
        })
        // Keep unrevealed answers out of page search and translation extensions.
        part.ontoggle = renderText
        function renderText() {
          part.querySelector('p')?.remove()
          if (!part.open) return
          const paragraph = add(part,'p')
          paragraph.lang = label('en','zh-CN')
          const text = label(original,translated)
          for (const bit of text.split(/(~~.+?~~|\*[^*]+\*)/g)) {
            if (bit.startsWith('~~')) add(paragraph,'s',bit.slice(2,-2))
            else if (bit.startsWith('*') && bit.endsWith('*')) add(paragraph,'em',bit.slice(1,-1))
            else paragraph.append(bit)
          }
        }
      }
    })
    refresh.forEach(fn=>fn())
  }
  function update() {
    trigger.textContent = label('Author Hints','作者提示')
    if (!dialog.open) return
    // Keep the first visible hint in place when translated paragraphs change height.
    const body = dialog.querySelector('section')
    const relativeTop = node => node.getBoundingClientRect().top - body.getBoundingClientRect().top
    const anchor = [...body.querySelectorAll('details details')].find(node=>
      node.offsetHeight && relativeTop(node) + node.offsetHeight > 0 && relativeTop(node) < body.clientHeight)
    const top = anchor && relativeTop(anchor)
    const fraction = anchor && top < 0 ? top / anchor.offsetHeight : 0
    refresh.forEach(fn=>fn())
    if (anchor && body.scrollTop) {
      const shift = relativeTop(anchor) - (fraction ? fraction * anchor.offsetHeight : top)
      body.scrollTop += shift
    }
  }
  document.addEventListener('aao-language',update)
  update()
  trigger.onclick = () => { render(); dialog.showModal() }
  dialog.onclose = () => { refresh.length = 0; dialog.replaceChildren() }
  // Keep the player's shortcuts from acting behind the modal.
  for (const type of ['keydown','keyup']) window.addEventListener(type,event=>{
    if (dialog.open) event.stopPropagation()
  },true)
  return trigger
}
