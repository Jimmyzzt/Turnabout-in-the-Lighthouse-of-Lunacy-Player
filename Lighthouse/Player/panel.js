(()=>{
 // Let Chrome handle F11 before the desktop player's shortcut consumes it.
 window.addEventListener('keydown',e=>{
   if(e.key==='F11'||e.code==='F11')e.stopPropagation()
 },true)
 function bindFullscreen(){
   const key='display.fullscreen'
   function sync(){
     const active=!!document.fullscreenElement
     if(!!EngineConfig.get(key)!==active)EngineConfig.set(key,active)
   }
   sync()
   document.addEventListener('fullscreenchange',sync)
   EngineEvents.on('config:changed',async ({path})=>{
     if(path&&path!==key)return
     const enabled=!!EngineConfig.get(key)
     if(enabled===!!document.fullscreenElement)return
     try{
       if(enabled)await document.documentElement.requestFullscreen()
       else await document.exitFullscreen()
     }catch{sync()}
   },0,'engine')
 }
 function bindVolumes(){
   const anchor=document.querySelector('[data-locale-content="blip_volume"]')?.closest('label')
   if(!anchor||!window.SoundHowler)return setTimeout(bindVolumes,200)
   const audio=window.SoundHowler
   const levels={}
   const original=new Map()
   const group=id=>id.startsWith('music_')?'music':id.startsWith('sound_')?'sound':null
   function scaled(id,volume){
     const key=group(id)
     if(!key)return volume
     original.set(id,Math.min(100,volume))
     return original.get(id)*levels[key]/100
   }
   const set=audio.setSoundVolume,fade=audio.fadeSound
   audio.setSoundVolume=(id,v)=>set(id,scaled(id,v))
   audio.fadeSound=(id,ms,v,done)=>fade(id,ms,scaled(id,v),done)
   for(const [key,title] of [['music','Music volume'],['sound','Sound effects']]){
     const label=document.createElement('label')
     label.className='regular_label'
     label.innerHTML='<span>'+title+'</span><input type="range" min="0" max="100" aria-label="'+title+'"><span class="slider-value"></span>'
     anchor.before(label)
     const input=label.querySelector('input')
     const storage='desk.volume.'+key
     function apply(){
       levels[key]=input.valueAsNumber
       label.lastChild.textContent=input.value+'%'
       for(const {id,howl} of audio.registeredSounds){
         if(group(id)!==key||!howl._queue)continue
         if(!original.has(id))original.set(id,howl.volume()*100)
         // Music is loaded on demand. playMusic sets its volume on every start.
         if(key==='music'&&howl.state()==='unloaded')continue
         set(id,original.get(id)*levels[key]/100)
       }
     }
     input.value=localStorage.getItem(storage)??'100'
     apply()
     input.oninput=()=>{localStorage.setItem(storage,input.value);apply()}
     EngineEvents.on('config:changed',({path})=>{
       if(path===null){input.value='100';input.oninput()}
     },0,'engine')
   }
 }
 const $=s=>document.querySelector(s)
 const row=$('#content > section'), side=$('#player-parametres')
 const panes=[$('#courtrecord'),$('#screens'),side]
 const wide=matchMedia('(min-width: 900px) and (hover:hover)')
 const style=document.createElement('style')
 style.textContent=`
 .desk-bar{display:flex;align-items:center;gap:6px;min-width:0;padding:0 9px;height:32px;box-sizing:border-box;background:linear-gradient(#aa7551,#874318);color:white;font:bold 14px system-ui;border-radius:5px 5px 0 0;cursor:grab;touch-action:none;user-select:none;overflow:hidden}
 .desk-bar:before{content:'⠿';color:#ffdcac;font:20px system-ui}
 .desk-bar button,.desk-bar a{background:none;border:none;color:white;font:inherit;cursor:pointer;padding:3px 6px;white-space:nowrap;box-shadow:none;text-decoration:none}
 .desk-bar button[aria-pressed=true]{background:var(--color-bg-panel);color:var(--color-text-heading);border-radius:4px}
 .desk-bar .desk-link{margin-left:auto;font-size:12px;border:1px solid #ffdfb4;border-radius:4px;padding:2px 9px;background:#32160455}
 .desk-bar .desk-link:hover,.desk-bar .desk-link:focus-visible{background:#ffdfb4;color:#592605}
 .desk-bar.compact{gap:2px;padding:0 4px;font-size:12px}
 .desk-bar.compact button,.desk-bar.compact .desk-link{padding:2px 3px}
 .desk-bar.compact:before{font-size:14px}
 #player-parametres>.desk-bar{height:auto;min-height:32px;flex-wrap:wrap}
 #courtrecord .courtrecord-switchview,#courtrecord .courtrecord-switchview *{user-select:none;cursor:pointer}
 .desk-bar.target{box-shadow:inset 0 0 0 3px #ffd652}
 .night-mode .desk-bar{background:linear-gradient(#59473b,#382619)}
 #player-parametres.history>details,#player-parametres:not(.history) #desk-log{display:none!important}
 #desk-log{overflow-wrap:anywhere;user-select:text;font:16px/1.6 system-ui}
 #desk-log:empty:after{content:'Dialogue will appear here as you play.';opacity:.65;font-size:14px}
 #desk-log p{display:flow-root;white-space:pre-wrap;margin:0;padding:12px 6px;border-bottom:1px solid var(--color-border-panel);color:inherit}
 #desk-log .speaker{float:right;max-width:45%;text-align:right;font:600 13px/1.3 system-ui;color:var(--color-text-heading);margin:4px 0 0 10px}
 .desk-edge,.desk-bar{display:none}
 .desk-stage{display:contents}
 #player-parametres>.desk-bar{display:flex;position:sticky;top:0;z-index:3;cursor:auto}
 @media(min-width:900px) and (hover:hover){
 body:has(.desk){max-width:var(--desk-width,85vw)!important}
 body #content>section.desk{display:grid!important;position:relative;grid-template-rows:32px minmax(0,1fr);gap:0 6px;overflow:visible;height:100%!important}
 .desk>.desk-bar{display:flex;grid-row:1}
 .desk-stage,.desk>#courtrecord,.desk>#player-parametres{grid-row:2;min-width:0!important;min-height:0!important;box-sizing:border-box;max-width:none!important;margin:0!important}
 .desk>#courtrecord,.desk>#player-parametres{width:100%!important;height:100%!important;align-self:stretch!important}
 .desk-stage{display:block;overflow:auto;scrollbar-width:thin}
 .desk-stage #screens{width:256px!important;margin:0!important;transform-origin:top left;transform:scale(var(--fit))!important}
 .desk-edge{display:block;position:absolute;top:0;bottom:0;width:10px;transform:translateX(-50%);cursor:col-resize;touch-action:none;z-index:20}
 #content.cr-check .desk-edge{display:none}
 .desk-edge:after{content:'';position:absolute;inset:0 3px;background:var(--color-border-panel);border-radius:3px}
 .desk-edge:hover:after,.desk-edge.active:after{background:#b97840}
 #player_settings details:has([data-locale-content=screen_scale]){display:none!important}
 }
 `
 document.head.append(style)
 row.classList.add('desk')
 const stage=document.createElement('div')
 stage.className='desk-stage'
 panes[1].before(stage)
 stage.append(panes[1])
 function make(cls,html){
   const el=document.createElement('div')
   el.className=cls
   el.innerHTML=html
   row.append(el)
   return el
 }
 const bars=['Court Record','Story','<button>Dialogue</button><button>Settings</button><a class="desk-link" href="../Play.html">Library</a>'].map(label=>{
   const bar=make('desk-bar notranslate',label)
   bar.title='Drag to reorder · Double-click to reset'
   return bar
 })
 const log=document.createElement('div')
 log.id='desk-log'
 side.prepend(log)
 const tabs=bars[2].querySelectorAll('button')
 const hints=setupHintViewer(bars[2].querySelector('a'))
 bars[1].append(hints)
 new ResizeObserver(([entry])=>bars[2].classList.toggle('compact',entry.target.offsetWidth<265)).observe(bars[2])
 const scroll=[0,0]
 let tab=Number(localStorage.deskTab||0)
 function select(i){
   scroll[tab]=side.scrollTop
   tab=i
   localStorage.deskTab=i
   side.classList.toggle('history',i===0)
   tabs.forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
   side.scrollTop=scroll[i]
 }
 tabs.forEach((b,i)=>b.onclick=()=>select(i))
 select(tab)
 const defaults=()=>({order:[0,1,2],width:85,ratios:null})
 let layout=JSON.parse(localStorage.deskLayout||'null')||defaults()
 const save=()=>localStorage.deskLayout=JSON.stringify(layout)
 function reset(){layout=defaults();save();draw()}
 const edges=Array.from({length:4},()=>make('desk-edge',''))
 let sizes=[]
 function draw(){
   if(!wide.matches){
     if(hints.parentNode!==bars[2])bars[2].insertBefore(hints,bars[2].lastElementChild)
     side.prepend(bars[2])
     return
   }
   if(hints.parentNode!==bars[1])bars[1].append(hints)
   if(bars[2].parentNode!==row)row.append(bars[2])
   document.body.style.setProperty('--desk-width',layout.width+'vw')
   const w=row.clientWidth-12,h=row.clientHeight-32
   if(w<=0||h<=0)return
   const screen=panes[1]
   const fit=h/Math.max(1,screen.offsetHeight)*256
   const mid=Math.min(w*.5,fit)
   const min=Math.min(205,w/3)
   const weights=layout.ratios||[(w-mid)/2,mid,(w-mid)/2].map(x=>x/w)
   sizes=weights.map(x=>Math.max(min,x*w))
   const extra=sizes.reduce((a,b)=>a+b)-w
   if(extra>0)sizes[sizes.indexOf(Math.max(...sizes))]-=extra
   row.style.gridTemplateColumns=sizes.map(x=>x+'px').join(' ')
   layout.order.forEach((id,i)=>{
     const pane=id===1?stage:panes[id]
     pane.style.gridColumn=bars[id].style.gridColumn=i+1
   })
   const sw=sizes[layout.order.indexOf(1)]
   const actual=sw>fit+1?sw-12:Math.min(sw,fit)
   screen.style.setProperty('--fit',actual/256)
   edges.forEach((e,i)=>e.style.left=[1,sizes[0]+3,sizes[0]+sizes[1]+9,w+11][i]+'px')
 }
 function drag(el,move,end){
   el.onpointermove=move
   el.onlostpointercapture=()=>{
     el.onpointermove=null
     el.onlostpointercapture=null
     end()
     save()
   }
 }
 edges.forEach((el,i)=>{
   el.title='Drag to resize · Double-click to reset'
   el.ondblclick=reset
   el.onpointerdown=e=>{
     if(e.button)return
     e.preventDefault()
     el.setPointerCapture(e.pointerId)
     el.classList.add('active')
     const x=e.clientX,start=sizes.slice(),w=row.clientWidth-12,initial=layout.width
     drag(el,event=>{
       const dx=event.clientX-x
       if(i===0||i===3){
         layout.width=Math.min(100,Math.max(100*680/innerWidth,initial+(i?1:-1)*200*dx/innerWidth))
       }else{
         const d=Math.max(205-start[i-1],Math.min(dx,start[i]-205))
         const next=start.slice()
         next[i-1]+=d
         next[i]-=d
         layout.ratios=next.map(n=>n/w)
       }
       draw()
     },()=>el.classList.remove('active'))
   }
 })
 bars.forEach((bar,id)=>{
   bar.ondblclick=e=>{if(e.target===bar)reset()}
   bar.onpointerdown=e=>{
     if(!wide.matches||e.button||e.target!==bar)return
     e.preventDefault()
     bar.setPointerCapture(e.pointerId)
     let to=-1
     drag(bar,event=>{
       to=layout.order.findIndex(k=>{
         const r=bars[k].getBoundingClientRect()
         return event.clientX>=r.left&&event.clientX<=r.right
       })
       bars.forEach((b,k)=>b.classList.toggle('target',layout.order[to]===k&&k!==id))
     },()=>{
       bars.forEach(b=>b.classList.remove('target'))
       const from=layout.order.indexOf(id)
       if(to<0||to===from)return
       layout.order.splice(from,1)
       layout.order.splice(to,0,id)
       const moved=sizes.splice(from,1)[0]
       sizes.splice(to,0,moved)
       layout.ratios=sizes.map(n=>n/(row.clientWidth-12))
       draw()
     })
   }
 })
 const observer=new ResizeObserver(draw)
 observer.observe(row)
 observer.observe(panes[1])
 wide.onchange=draw
 draw()
 function attach(){
   const box=document.querySelector('#screen-top .dialogue')
   if(!box||!window.top_screen?.text_display)return setTimeout(attach,100)
   bindFullscreen()
   bindVolumes()
   box.classList.add('notranslate')
   box.translate=false
   dialogue(top_screen.text_display,box,log,()=>{if(tab===0&&side.scrollTop<30)side.scrollTop=0})
   Bilingual.mount()
 }
 // Keep the source text in engine state. Only the typewriter receives translated text.
 function dialogue(display,box,log,onAdd){
   const names=display.name_box
   const snapshots=new WeakMap()
   const lines=new WeakMap()
   let typing=false,first,lastLine,lastSpeaker,lastText
   function snapshot(span,i){
     if(snapshots.has(span))return snapshots.get(span)
     const source=display.displayed_texts[i]
     const translated=Bilingual.strings['frames.'+span.dataset.frame]||source
     const pair=[span.cloneNode(true),span.cloneNode(true)]
     if(source!==translated||source?.includes('var:')){
       for(let j=0;j<2;j++){
         pair[j].replaceChildren()
         display.instantTypeText(pair[j],j?translated:source,null,j)
       }
     }
     pair.changed=source!==translated||source?.includes("var:")
     snapshots.set(span,pair)
     return pair
   }
   function renderLine(line){
     const {texts,speakers}=lines.get(line)
     const j=Number(Bilingual.zh)
     line.textContent=texts[j]
     if(speakers[j]){
       const label=document.createElement('span')
       label.className='speaker notranslate'
       label.translate=false
       label.textContent=speakers[j]
       line.prepend(label)
     }
   }
   function repaint(){
     if(typing)return
     if(names._pair)names.textContent=names._pair[Number(Bilingual.zh)]
     for(const span of box.children){
       const pair=snapshots.get(span)
       if(pair&&pair.changed)span.replaceChildren(...pair[Number(Bilingual.zh)].cloneNode(true).childNodes)
     }
   }
   function record(){
     if(typing||!box.firstChild)return
     const pairs=Array.from(box.children,snapshot)
     const texts=[0,1].map(j=>pairs.map(pair=>{
       const clone=pair[j].cloneNode(true)
       clone.querySelectorAll('br').forEach(br=>br.replaceWith('\n'))
       return clone.textContent
     }).join('').trim())
     const speakers=names.checkVisibility({visibilityProperty:true,opacityProperty:true})?
       names._pair||[names.innerText,names.innerText]:['','']
     const continued=first===box.firstChild&&speakers[0]===lastSpeaker
     if(!texts[0]||continued&&texts[0]===lastText)return
     const line=document.createElement('p')
     lines.set(line,{texts,speakers})
     renderLine(line)
     if(continued)lastLine.replaceWith(line)
     else log.prepend(line)
     first=box.firstChild
     lastLine=line
     lastSpeaker=speakers[0]
     lastText=texts[0]
     if(log.children.length>200)log.lastChild.remove()
     onAdd()
   }
   function restore(){
     typing=false
     const idx=player_status.current_frame_index
     const frame=trial_data.frames[idx]
     if(!frame)return
     const spans=Array.from(box.children)
     let cursor=idx
     for(let i=spans.length-1;i>=0;i--){
       while(cursor>1&&!trial_data.frames[cursor].text_content&&trial_data.frames[cursor-1]?.merged_to_next)cursor--
       const source=trial_data.frames[cursor--]
       if(source&&source.text_content===display.displayed_texts[i])spans[i].dataset.frame=source.id
     }
     Bilingual.speaker(names,frame,names.textContent)
     record()
     repaint()
   }
   const load=display.loadFrameText
   display.loadFrameText=function(frame,done){
     typing=true
     return load.call(this,frame,function(){
       typing=false
       try{record();repaint()}finally{done?.()}
     })
   }
   document.addEventListener('aao-language',()=>{
     repaint()
     for(const line of log.children)if(lines.has(line))renderLine(line)
   })
   EngineEvents.on('frame:willLeave',record,0,'engine')
   EngineEvents.on('save:loaded',restore,0,'engine')
   if(window.player_status?.proceed_typing_met)restore()
 }

 attach()
})()
