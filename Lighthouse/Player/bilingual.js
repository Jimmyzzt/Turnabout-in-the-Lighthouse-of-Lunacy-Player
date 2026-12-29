const Bilingual=(()=>{
 const pack=window.AAOTranslations, library=!window.trial_information
 const strings=pack.acts[window.trial_information?.id]||{}
 const key='aao.language'
 let zh=localStorage.getItem(key)==='zh'
 const ui=en=>zh&&Object.hasOwn(pack.ui,en)?pack.ui[en]:en
 const text=(k,en)=>zh&&strings[k]||en
 const variable=(k,v)=>text('variables.'+k+'.'+v,v)
 // Act I omits the anonymous name on a few frames, including two transition cues.
 const anonymousDoctor = new Set([1521,1535,1555,1557,1559,1578,1580,1581,1583,1585,1591])
 function speaker(node,frame,en){
   if(en && Number(trial_information.id)===140367 && frame.speaker_id===3 && anonymousDoctor.has(frame.id))en='???'
   const k=frame.speaker_use_name?'speakers.'+frame.id:'profiles.'+frame.speaker_id+'.short_name'
   const cn=!en||/^[?？]+$/.test(en)?en:strings[k]||(en==='Judge'?pack.engine.profile_judge:null)||en
   node._pair=[en,cn]
   node.textContent=zh?cn:en
 }
 const bound=new WeakMap()
 const updates=pack.updates[window.trial_information?.id]||{}
 function highlight(node,k){
   if(!k.startsWith('evidence.'))return
   const phrases=updates[k.slice(9)]
   if(!phrases)return
   // Match only text already rendered for this version, never insert a future clue.
   for(const phrase of phrases){
     const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT)
     for(let part;part=walker.nextNode();){
       const start=part.data.indexOf(phrase)
       if(start<0)continue
       const match=part.splitText(start)
       match.splitText(phrase.length)
       const mark=document.createElement('strong')
       mark.className='evidence-update'
       match.replaceWith(mark)
       mark.append(match)
       break
     }
   }
 }
 function bind(node,k,en,limit){
   bound.set(node,{k,en,limit})
   node.dataset.bilingual=''
   const value=text(k,en)
   setNodeTextContents(node,limit?value.slice(0,limit):value)
   if(zh&&!limit)highlight(node,k)
 }
 function choice(node,id,i,en){
   const k='choices.'+id+'.'+i
   const value=strings[k]
   if(value?.includes('{')){
     const translated=value.replace(/\{(\w+)\}/g,(_,name)=>{
       const v=player_status.game_env.get(name)
       return strings['variables.'+name+'.'+v]||v
     })
     bound.set(node,{k,en,translated})
     node.dataset.bilingual=''
     setNodeTextContents(node,zh?translated:en)
   }else bind(node,k,en)
 }
 const picker=document.createElement('label')
 picker.className='language-picker notranslate'
 picker.innerHTML='<span></span><select aria-label="Language"><option value="en">English</option><option value="zh">简体中文</option></select><kbd>T</kbd>'
 const select=picker.querySelector('select')
 const css=document.createElement('style')
 css.textContent=`
 .language-picker{display:flex;align-items:center;gap:7px;flex-wrap:wrap;font:600 14px system-ui;margin:4px 0 10px;padding:8px;border:1px solid #aa755177;border-radius:6px;color:inherit}
 .language-picker span{float:none;margin-right:auto}
 .language-picker select{font:14px system-ui;border:1px solid #b68b69;border-radius:4px;padding:3px 6px;cursor:pointer}
 .language-picker kbd{font:600 12px system-ui;padding:1px 5px;border:1px solid #ac8565;border-radius:4px}
 .history>.language-picker{display:none}
 html:lang(zh) div.textbox .dialogue{font-family:aaDialogueText,"Microsoft YaHei",sans-serif;line-break:strict}
 html:lang(zh) div.textbox .name{font-family:"Microsoft YaHei",sans-serif;line-height:12px}
 html:lang(zh) #desk-log:empty:after{content:var(--empty-log)}
 `
 document.head.append(css)
 const labels=new WeakMap()
 function translateUI(root){
   const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT)
   for(let node;node=walk.nextNode();){
     if(node.parentElement.closest('#desk-log,[data-bilingual],[data-locale-content],.language-picker,script,style,textarea'))continue
     const raw=labels.get(node)||node.data
     const en=raw.trim()
     if(!Object.hasOwn(pack.ui,en))continue
     labels.set(node,raw)
     const value=raw.replace(en,()=>ui(en))
     if(node.data!==value)node.data=value
   }
 }
 function update(){
   document.documentElement.lang=zh?'zh-CN':'en'
   document.documentElement.style.setProperty('--empty-log',JSON.stringify(ui('Dialogue will appear here as you play.')))
   picker.firstChild.textContent=ui('Language')
   select.value=zh?'zh':'en'
   picker.title=ui('Switch language')+' (T)'
   if(library){
     translateUI(document.querySelector('main'))
     document.dispatchEvent(new Event('aao-language'))
     document.querySelector('#language-note').textContent=zh?ui('English fallback for untranslated text.'):''
     return
   }
   for(const node of document.querySelectorAll('[data-bilingual]')){
     const item=bound.get(node)
     if(!item)continue
     const value=zh?item.translated||text(item.k,item.en):item.en
     setNodeTextContents(node,item.limit?value.slice(0,item.limit):value)
     if(zh&&!item.limit)highlight(node,item.k)
   }
   if(typeof translateNode==='function'&&window.lang)translateNode(document.body)
   for(const root of document.querySelectorAll('.desk-bar,#player-parametres'))translateUI(root)
   for(const el of document.querySelectorAll('.desk-bar,.desk-edge')){
     el.dataset.enTitle??=el.title
     el.title=ui(el.dataset.enTitle)
   }
   document.dispatchEvent(new Event('aao-language'))
 }
 function change(value){
   zh=value
   localStorage.setItem(key,zh?'zh':'en')
   update()
 }
 select.onchange=()=>{change(select.value==='zh');select.blur()}
 window.addEventListener('keydown',e=>{
   if(e.isComposing||e.ctrlKey||e.altKey||e.metaKey||e.repeat||e.key.toLowerCase()!=='t')return
   if(e.target.isContentEditable||e.target.closest?.('input:not([type=range]):not([type=checkbox]),textarea,select,[role=textbox]'))return
   e.preventDefault()
   e.stopPropagation()
   change(!zh)
 },true)
 function mount(){
   if(library){
     const note=document.createElement('div')
     note.id='language-note'
     note.style.cssText='font-size:13px;margin:0 0 12px;color:#86502b'
     document.querySelector('main>a').before(picker,note)
   }else{
     const side=document.querySelector('#player-parametres')
     side.prepend(picker)
     const observer=new MutationObserver(records=>{
       for(const r of records)for(const el of r.addedNodes)
         if(el.nodeType===1&&!el.closest('#desk-log,.language-picker'))translateUI(el)
     })
     observer.observe(side,{childList:true,subtree:true})
   }
   update()
 }
 if(library)mount()
 window.addEventListener('pageshow',e=>{if(e.persisted)change(localStorage.getItem(key)==='zh')})
 return {get zh(){return zh},ui,text,bind,highlight,choice,variable,mount,strings,speaker}
})()

