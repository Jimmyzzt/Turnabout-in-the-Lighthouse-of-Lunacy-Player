;(()=>{
  const t=(en,cn)=>Bilingual.zh?cn:en
  // Branch entry and exclusive end. The first three non-kiss farewells
  // include the common hug before the branch-specific dialogue.
  const scenes={
    kiss:[5442,5531],trust:[5429,5531],doubt:[5331,5531],ordinary:[5215,5531],
    cova:[5563,5578],susan:[5579,5702],review:[5703,5783],letter:[5784,5937],plan:[5938,6021]
  }
  async function completion(){
    const data=JSON.parse(await PortableSaves.read())
    return Object.values(data[145622]||{}).map(JSON.parse).find(s=>s.autosave==='clear')
  }
  if(window.trial_information){
    const params=new URLSearchParams(location.search)
    const key=params.get('replay')
    if(trial_information.id!=145622||!Object.hasOwn(scenes,key)||params.has('save_data'))return
    const [branch,stop]=scenes[key]
    const exit=()=>location.replace('../Play.html#endings-'+key)
    let started=false
    window.endingReplay={branch,stop,exit,async start(){
      if(started)return
      started=true
      try{
        const clear=await completion()
        if(!clear)return exit()
        for(const [k,v] of Object.entries(clear.player_status.game_env))player_status.game_env.set(k,v)
        readFrame(stop===5531&&key!=='kiss'?5209:branch)
      }catch(error){console.error(error);exit()}
    }}
    return
  }
  const link=document.createElement('a')
  link.href='#endings'
  link.dataset.localeContent=''
  function label(){
    link.textContent=t('Special endings','特殊结局一览')
    el(link,'span','›')
  }
  const dialog=document.createElement('dialog')
  dialog.id='endings'
  dialog.setAttribute('aria-labelledby','end-title')
  const css=document.createElement('link')
  css.rel='stylesheet'
  css.href='Player/endings.css'
  document.head.append(css)
  document.body.append(dialog)
  let env
  window.addEventListener('pageshow',async()=>{
    link.remove()
    if(dialog.open)dialog.close()
    env=null
    try{
      const clear=await completion()
      if(!clear)return
      env=clear.player_status.game_env
      label()
      document.querySelector('main footer').before(link)
      if(location.hash.startsWith('#endings-'))link.click()
    }catch(error){console.warn(error)}
  })
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
  dialog.onclose=()=>{if(location.hash.startsWith('#endings-'))location.hash=''}
  link.onclick=e=>{
    e.preventDefault()
    if(!env)return
    if(window.initial_trial_data)return show()
    const script=document.createElement('script')
    script.src='Player/acts/145622.js'
    script.onload=show
    document.head.append(script)
  }
  function el(parent,tag,text){
    const node=document.createElement(tag)
    if(text)node.textContent=text
    parent.append(node)
    return node
  }
  function show(){
    dialog.replaceChildren()
    const header=el(dialog,'header')
    el(header,'strong',t('Special endings','特殊结局一览')).id='end-title'
    const close=el(header,'button','×')
    close.ariaLabel=t('Close','关闭')
    close.onclick=()=>dialog.close()
    const body=el(dialog,'section')
    const n=k=>Number(env[k]||0)
    const l=n('lilian'),love=n('love'),c=n('celise')
    const kiss=love>=3&&l>=3
    el(body,'p',t('Full spoilers. Results use your latest Act Ο completion save. Replay any scene without changing your saves.','以下含全剧透。达成情况以最近一次第五幕通关存档为准。回放任意剧情均不影响存档。'))
    guide(body)
    el(body,'h2',t('Farewell','通关结局'))
    el(body,'p',t('The first matching route plays. Romance and high affinity share the last conversation.','按下列顺序判定，只播放第一条符合条件的路线。恋爱和高好感路线在后半段汇合。'))
    function route(key,title,rule,desc,hit,...art){
      const card=el(body,'article')
      card.id='scene-'+key
      picture(card,...art)
      const info=el(card,'div')
      const when=scenes[key][1]===5531?t('Before the credits','制作人员名单前'):t('After the credits','制作人员名单后')
      const row=el(info,'h3',title)
      el(row,'small',hit?t('Matched','本次达成'):t('Missed','未达成')).classList.toggle('matched',hit)
      const conditions=el(info,'div')
      conditions.className='conditions'
      for(const token of rule.split(/(Lilian|Love|Hellinger|Cova|Susan|Melanie|Lawsuit|Knife code|Aurelia|Secret encounter|莉莉安|恋爱|海林格|科瓦|苏珊|梅拉妮|诉讼记录|小刀暗号|奥蕾莉娅|秘密会面)/)){
        const key=Object.keys(stats).find(k=>t(stats[k][0],stats[k][1])===token)
        if(key)stat(conditions,key)
        else conditions.append(token)
      }
      el(info,'p',desc)
      const foot=el(info,'footer',when)
      const play=el(foot,'a',t('Replay','回放剧情'))
      el(play,'span','›')
      play.href='Player/player.html?trial_id=145622&replay='+key
    }
    route('kiss',t('Romance','恋爱路线'),t('Love ≥ 3 and Lilian ≥ 3','恋爱 ≥ 3 且莉莉安 ≥ 3'),t('Lilian kisses Aurelia, then talks to Hellinger about her feelings.','莉莉安亲吻奥蕾莉娅，随后向海林格吐露心意。'),kiss,133)
    route('trust',t('High affinity','高好感路线'),t('Lilian ≥ 4 and Love ≤ 2','莉莉安 ≥ 4 且恋爱 ≤ 2'),t('Lilian returns to the lighthouse to talk to Hellinger about her regrets.','莉莉安折返灯塔，与海林格谈起尚未解开的心结。'),!kiss&&l>=4,31,5430)
    route('doubt',t('Low affinity','低好感路线'),t('Lilian ≤ −4','莉莉安 ≤ −4'),t('Hellinger questions Lilian’s motives. Lilian finally admits what she thinks of herself.','海林格追问莉莉安的真实意图。莉莉安最终承认自己是个糟糕的女孩。'),l<=-4,28,5333)
    route('ordinary',t('A catchphrase','普通路线'),t('−3 ≤ Lilian ≤ 2, or Lilian = 3 and Love ≤ 2','莉莉安 −3 至 2，或莉莉安 = 3 且恋爱 ≤ 2'),t('They promise to keep investigating. Pick one of four catchphrases.','两人约好继续追查未解之谜。告别时，你可以从四句招牌台词里选一句。'),!kiss&&l>=-3&&l<=3,132)
    el(body,'h2',t('Extra scenes','片尾彩蛋'))
    el(body,'p',t('Each scene is checked in order. The review and the letter are mutually exclusive.','依次播放所有符合条件的彩蛋。「工作评估」与「秘密信件」互斥，单次最多可看四段。'))
    route('cova',t('Cova survives','科瓦幸存'),t('Cova ≥ 8','科瓦 ≥ 8'),t('Found wounded on the coast, Cova lives to offer everyone cake again.','坠落后，重伤的科瓦在海岸边获救。他又邀大家一起吃蛋糕。'),n('cova')>=8,28,5565)
    route('susan',t('Susan’s debt','苏珊的债务'),t('Susan ≥ 5 · Lawsuit = 1 · Melanie ≥ 1','苏珊 ≥ 5 · 诉讼记录 = 1 · 梅拉妮 ≥ 1'),t('A mysterious creditor forgives Susan’s debt and reveals part of her mother’s past.','神秘债主免除了苏珊的债务，还透露了她母亲的一段往事。'),n('susan')>=5&&n('lawsuitflag')===1&&n('holden')>=1,136,5585)
    route('review',t('Hellinger’s performance review','海林格的工作评估'),t('Hellinger ≥ 6 · Lilian ≤ 2','海林格 ≥ 6 · 莉莉安 ≤ 2'),t('Hellinger checks the records on supernatural objects and learns what Lilian’s necklace can do.','海林格接受工作评估，查阅超自然道具的资料，进一步了解莉莉安项链的能力。'),c>=6&&l<3,137)
    route('letter',t('Dr. Leid’s secret letter','莱德博士的秘密信件'),t('Knife code ≥ 5 · Hellinger ≤ 5 · Lilian ≥ 3','小刀暗号 ≥ 5 · 海林格 ≤ 5 · 莉莉安 ≥ 3'),t('Lilian and Hellinger decipher the note inside the knife and find a letter about the sisters’ father.','莉莉安与海林格重返灯塔地下，破解小刀里的谜题，发现一封揭示姐妹俩父亲往事的信。'),n('knifecode')>=5&&c<6&&l>=3,0)
    route('plan',t('Aurelia’s secret plan','奥蕾莉娅的秘密计划'),t('Aurelia ≥ 4 · Secret encounter = 3','奥蕾莉娅 ≥ 4 · 秘密会面 = 3'),t('Aurelia discusses her next move with an unidentified contact.','奥蕾莉娅与身份不明的人商议下一步计划，为后续故事埋下伏笔。'),n('aurelia')>=4&&n('secretchoice')===3,138,5940)
    if(!dialog.open)dialog.showModal()
    const mark=document.getElementById('scene-'+location.hash.slice(9))
    if(mark)mark.scrollIntoView({block:'center'})
    else dialog.scrollTop=0
  }
  const stats={
    lilian:['Lilian','莉莉安','#174cab'],love:['Love','恋爱','#b02062'],cova:['Cova','科瓦','#965000'],
    susan:['Susan','苏珊','#00675a'],holden:['Holden','梅拉妮','#64439b'],lawsuitflag:['Lawsuit','诉讼记录','#a13020'],
    celise:['Hellinger','海林格','#006a89'],knifecode:['Knife code','小刀暗号','#524b38'],
    aurelia:['Aurelia','奥蕾莉娅','#317021'],secretchoice:['Secret encounter','秘密会面','#85318a']
  }
  function stat(node,key,change=''){
    const [en,zh,color]=stats[key]
    const b=el(node,'strong',t(en,zh)+(change?' '+change:''))
    b.style.color=color
    b.className='stat'
  }
  function guide(body){
    const details=el(body,'details')
    el(details,'summary',t('Scores and how to earn them','本次积分与获取方式'))
    const grid=el(details,'div')
    grid.className='scores'
    for(const key of Object.keys(stats))stat(el(grid,'div'),key,String(env[key]??'—'))
    el(details,'p',t('A dash counts as zero. “=” sets a value. “+” and “−” change it. Choose Present and open Profiles unless the item is marked as evidence.','「—」按 0 计算。「=」直接设为该值，「+」「−」在原值上增减。下文的「出示」默认从「人物资料」选人，小刀则从「证物」中选。'))
    function table(title,heading=t('What to do','操作或回答')){
      el(details,'h3',title)
      const table=el(details,'table')
      const head=el(table,'tr')
      for(const h of [t('When and where','场景与对象'),heading,t('Result','结果')])el(head,'th',h)
      let scene
      return (where,action,points)=>{
        const tr=el(table,'tr')
        if(where===null || scene?.textContent===where)scene.rowSpan++
        else scene=el(tr,'th',where)
        el(tr,'td',action)
        const result=el(tr,'td')
        for(const [key,value] of Object.entries(points))stat(result,key,value)
      }
    }
    const first=table(t('I · Introductions','第一幕 · 介绍莉莉安与调查现场'))
    const train=t('Train · Show Lilian her own profile.','列车上，向莉莉安出示她本人的资料。')
    first(train,t('When she asks “Who’s that cutie?”, choose “My best friend”.','她问「这小可爱是谁呀？」时选「我最好的朋友」。'),{lilian:'= 1'})
    first(null,t('“My partner in crime”','「我的共犯」'),{lilian:'= 1',love:'= 1'})
    first(null,t('“My worst enemy”','「我的头号死敌」'),{lilian:'= −1',love:'= 1'})
    first(t('Coast · Cova','海岸 · 科瓦'),t('Show Cova his own profile to discuss his outfit. The pistol choice does not award points.','出示科瓦本人的资料，聊到他的打扮。出示手枪后选「快住手吧」不加分。'),{cova:'= 1'})
    first(t('Coast · Show Cova Lilian’s profile.','海岸，向科瓦出示莉莉安的资料。'),t('When he asks how you know each other, choose “My friend”.','科瓦问「二位是什么关系？」时选「我朋友」。'),{lilian:'+1'})
    first(null,t('“My wife”','「我老婆」'),{lilian:'+1',love:'+1'})
    first(null,t('“My mother” or “Don’t know her”','「我妈」或「我不认识她」'),{lilian:'−1'})
    const doctor=t('Crime scene · Hellinger','案发现场 · 海林格')
    first(doctor,t('Present Aurelia’s profile and hear about the photos.','出示奥蕾莉娅的资料，听她说已经拍了照片。'),{aurelia:'= 1'})
    first(doctor,t('Present Cova’s profile and hear his warning about the auction.','出示科瓦的资料，听她转述别参加拍卖的警告。'),{cova:'+1'})
    const second=table(t('II · Present Lilian’s profile','第二幕 · 以下对话都从出示莉莉安的资料开始'))
    second(t('Side room · Lilian','侧室 · 莉莉安'),t('When asked whether you trust her, pick “In Lilian we trust”.','她问你信不信她，选「我信莉莉安」。'),{lilian:'+1'})
    second(null,t('“I shouldn’t”','「我不该信她」'),{lilian:'−1'})
    second(t('Side room · After trusting her','侧室 · 已选信任'),t('Present Lilian to herself twice more. The third conversation awards the point.','再向莉莉安出示她的资料两次。第三次对话才加分。'),{love:'+1'})
    second(t('Hall · Gardt','大厅 · 加德'),t('When Gardt asks you to defend him, pick “Coward!”.','加德说你也会觉得他只是在自保时，选「胆小鬼！」。'),{lilian:'+1'})
    second(null,t('“Understandable, have a nice day”','「可以理解，祝你愉快」'),{lilian:'−1'})
    second(t('Hall · Gardt again','大厅 · 再找加德'),t('After “Coward!”, present again. After “Understandable”, present three more times. Choose “I’m ready to die” when asked whether to proceed.','选过「胆小鬼！」后再出示一次，或选过「可以理解」后再出示三次。看到「我真要出示这个吗？」时选「我已做好赴死的准备」。'),{lilian:'−1'})
    second(doctor,t('When Lilian invites you to ask about her, pick “Relationship status”.','莉莉安让你直接问她时，选「感情状况」。'),{lilian:'+1',love:'+1'})
    second(null,t('“Favorite thing” → “Animal”, “Book” or “Song”. Color gives no point.','选「最爱」，再选「动物」「书」或「歌曲」。「颜色」不加分。'),{lilian:'+1'})
    el(details,'h3',t('II · Investigation checklist','第二幕 · 按调查顺序出示资料'))
    el(details,'p',t('Present each listed profile separately to the person on the left. Each awards one point to the matching character. Holden means Melanie, not Susan.','左栏是你正在交谈的人，右边列出要逐一出示的人物资料。每出示一份，给资料对应的人加 1 分。梅拉妮和苏珊是两份不同的霍尔登资料。'))
    function stops(title,rows){
      el(details,'h4',title)
      const table=el(details,'table')
      for(const [en,zh,keys] of rows){
        const tr=el(table,'tr')
        el(tr,'th',t(en,zh))
        const td=el(tr,'td')
        for(const k of keys.split(' '))stat(td,k,'+1')
      }
    }
    stops(t('First investigation','第一次调查'),[
      ['Side room · Lilian','侧室 · 莉莉安','celise holden cova susan'],
      ['Hall · Gardt','大厅 · 加德','susan celise cova holden'],
      ['Crime scene · Hellinger','案发现场 · 海林格','susan cova celise']
    ])
    stops(t('Later investigation · Before Cova reveals his FBI role','再次调查 · 科瓦表明 FBI 身份前'),[
      ['Hall · Susan','大厅 · 苏珊','celise cova susan aurelia'],
      ['Crime scene · Hellinger','案发现场 · 海林格','celise cova aurelia susan'],
      ['Display room · Cova','陈列室 · 科瓦','holden celise cova susan aurelia']
    ])
    stops(t('After Cova’s profile changes · Present his updated profile again','科瓦资料更新为 FBI 探员后 · 回访前两处，再找波利'),[
      ['Hall · Susan','大厅 · 苏珊','cova'],
      ['Crime scene · Hellinger','案发现场 · 海林格','cova'],
      ['Display room · Poly','陈列室 · 波利','celise cova susan aurelia']
    ])
    const extra=table(t('II · Lawsuit and knife code','第二幕 · 诉讼记录与小刀暗号'))
    extra(t('Later visit · Hellinger','再次调查 · 海林格'),t('At the crime scene present Melanie Holden’s profile. Listen for the previous lawsuit.','在案发现场出示梅拉妮·霍尔登的资料，听到她曾卷入诉讼。此处只记诉讼，不加梅拉妮积分。'),{lawsuitflag:'= 1'})
    el(details,'p',t('First examine the cube in the display room. Show Hellinger the knife at the crime scene until its description mentions the folded note in the sheath. Only that version scores.','先调查陈列室的魔方，再回案发现场向海林格出示小刀。确认小刀描述已写明刀鞘中藏有折叠字条。接下来要出示的是这把更新后的小刀，不是字条。'))
    const knife=table(t('Six opportunities · Five needed','小刀暗号共六处，彩蛋需要至少五分'))
    knife(doctor,t('Present the updated knife again.','拿到字条后，再向海林格出示一次小刀。'),{knifecode:'+1'})
    knife(t('Side room · Lilian','侧室 · 莉莉安'),t('Return and present the updated knife.','回到侧室，出示更新后的小刀。'),{knifecode:'+1'})
    knife(t('Display room · Cube','陈列室 · 魔方'),t('Examine the cube again after finding the note.','拿到字条后再调查魔方，重看星形、钥匙和刀的暗号。'),{knifecode:'+1'})
    for(const [en,zh] of [['Crime scene · Hellinger','案发现场 · 海林格'],['Display room · Cova','陈列室 · 科瓦'],['Display room · Poly','陈列室 · 波利']])
      knife(t(en,zh),t('During the later investigation present the knife.','再次调查时，向此人出示小刀。'),{knifecode:'+1'})
    el(details,'h3',t('Δ → Ο · How to unlock Aurelia’s secret plan','第四幕 → 第五幕 · 怎样触发「奥蕾莉娅的秘密计划」'))
    const intro=el(details,'p')
    intro.append(t('The “','「'))
    stat(intro,'secretchoice')
    intro.append(t('” flag tracks two hidden conversations. The last scene after the credits also requires ','」记录你是否完成了两次隐藏对话，不是好感度。要看最后一段片尾彩蛋，还需要 '))
    stat(intro,'aurelia','≥ 4')
    intro.append(t('. Earn one point in Act I and three more by presenting Aurelia to different people in Act II.','。第一幕向海林格出示自己的资料拿 1 分，第二幕再次调查时向苏珊、海林格、科瓦、波利中的至少三人出示奥蕾莉娅的资料。'))
    const steps=el(details,'ol')
    function step(title,desc){
      const li=el(steps,'li')
      el(li,'b',title)
      el(li,'div',desc)
      return li
    }
    const name=step(t('Δ · Name the culprit','第四幕 · 在法庭上用英文输入姓名'),t('When the court asks for the culprit’s full name without a profile, type the following in the text box.','法官要求蔡斯小姐说出要指控之人的全名，画面显示「凶手的全名就是这个！（请输入英文全名）」时，在输入框填入下方姓名。'))
    el(name,'code','Junio Zanoch Driehl')
    const question=step(t('Ask one question','第四幕 · 进入第一次秘密对话'),t('When asked what you wish to know, choose either question.','听到「你想寻求怎样的答案？」后，下面两项任选其一。'))
    for(const [en,zh,v] of [['Who are you?','你是谁？',1],["What’s your goal?",'你的目的是什么？',2]]){
      const line=el(question,'div',t(en,'「'+zh+'」')+' → ')
      stat(line,'secretchoice','= '+v)
    }
    step(t('Carry this choice into Ο','跨幕 · 保留刚才的选择'),t('Finish Δ and continue into Ο. If asked to choose a save, pick one made after this conversation.','完成第四幕后直接继续，或从章节选择进入第五幕并继承第四幕通关档。若弹出存档选择，请选上述对话结束后的档。'))
    step(t('Ο · Choose “His murderer” first','第五幕 · 先选「杀害他的凶手」'),t('When Driehl asks about his connection to Dr. Leid and you see “You are…”, choose the third answer. The question repeats.','德里尔问自己和莱德博士是什么关系，奥蕾莉娅说「解释只有一个。你是……」时，选第三项「杀害他的凶手」。对话结束会回到同一道题。'))
    const option=step(t('Choose the new fourth answer','第五幕 · 第二次答题时选乱码'),t('Select the new fourth option exactly as shown below.','这次不要选「他的下属」。选择新出现的第四项，屏幕上就是这串字符。'))
    el(option,'code','%i6 &§C?9<')
    const done=step(t('Finish the second conversation','第五幕 · 与神秘人再次交谈'),t('At “What do you want to know?”, ask either question and finish the conversation.','看到「你想知道什么？」后任选一项，听到「让我们继续观测这个故事余下的部分吧。」即完成。'))
    stat(done,'secretchoice','= 3')
    el(details,'p',t('If the garbled option loops back to the answers, the first encounter was missing. Resume from a Δ save after the first encounter and carry it into Ο.','如果点乱码后仍然回到选项，说明当前进度没有继承第一次会面。请读第四幕秘密对话结束后的档，接着进入第五幕。只反复点乱码无法补上前置条件。'))
  }
  document.addEventListener('aao-language',()=>{
    label()
    if(!dialog.open)return
    const scroll=dialog.scrollTop
    const open=dialog.querySelector('details').open
    show()
    dialog.querySelector('details').open=open
    dialog.scrollTop=scroll
  })

  function picture(card,id,frame){
    const data=window.initial_trial_data
    const fig=el(card,'figure')
    function image(path){
      const img=el(fig,'img')
      img.alt=''
      img.src='Player/'+path
    }
    if(!id){
      fig.className='pair'
      for(const i of [2,3])image(data.profiles[i].icon)
      return
    }
    image(data.places.find(p=>p.id===id).background.image)
    if(frame){
      const cast=data.frames[frame].characters
      for(const c of cast){
        const sprite=data.profiles[c.profile_id].custom_sprites.find(s=>s.id===c.sprite_id)
        image(sprite.still)
        if(cast.length>1)fig.lastChild.style.left=c.profile_id===2?'-23%':'23%'
      }
    }
  }
})()
