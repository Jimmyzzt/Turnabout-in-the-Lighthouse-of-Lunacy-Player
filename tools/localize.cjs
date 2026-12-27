const fs=require('fs'),path=require('path')
const base=path.resolve(__dirname,'..'),folder=path.join(base,'Localization'),game=path.join(base,'Lighthouse','Player')
const json=file=>JSON.parse(fs.readFileSync(file,'utf8'))
fs.mkdirSync(folder,{recursive:true})
const output={}
const images=json(path.join(folder,'evidence-images.json'))
const updates=json(path.join(folder,'evidence-updates.json'))
function catalog(name,source){
 const file=path.join(folder,name+'.json')
 if(!fs.existsSync(file))fs.writeFileSync(file,JSON.stringify(source,null,2)+'\n')
 const result=json(file)
 function check(a,b,key){
   if(a&&typeof a==='object'){
     if(!b||Object.keys(a).length!==Object.keys(b).length)throw Error(key+' missing or extra keys')
     for(const k in a)check(a[k],b[k],key+'.'+k)
   }else if(key.endsWith('.zh')){
     if(typeof b!=='string')throw Error(key+' expected a string')
   }else if(a!==b)throw Error(key+' source mismatch')
   if(a?.en&&b.zh){
     if(/^[?？]+$/.test(a.en)&&a.en!==b.zh)throw Error(key+' must remain anonymous')
     const tags=s=>JSON.stringify(s.match(/\[#[^\]]*\]|\[\/#\]|<\w+>|\{\w+\}/g)||[])
     if(tags(a.en)!==tags(b.zh))throw Error(key+' changed control tags')
   }
 }
 check(source,result,name)
 return result
}
const intro=[
 '你来了。[#250]\n谢谢你。',
 '有你相助，\n我的计划才能继续下去。',
 '你也觉得它们很迷人吗？',
 '许多人不相信命运。[#250]\n因为他们并不理解它。',
 '已经发生的事，\n又怎能否认呢？',
 '就像天上的星辰，[#125]\n它们的光早在亿万年前\n便已启程。',
 '它们步调一致地运转着，[#125]\n如同机器里的齿轮。',
 '环环相扣的必然，[#125]\n在目光短浅的人看来，\n却仿佛只是偶然。'
]
const entry=(en,zh='')=>({en,zh})
const terms=new Map()
function term(kind,en,act){
 if(!en?.trim()||/^[?\s.]+$/.test(en))return
 const key=kind+'|'+en
 if(!terms.has(key))terms.set(key,{kind,en,zh:'',acts:[],notes:''})
 const t=terms.get(key)
 if(!t.acts.includes(act))t.acts.push(act)
}
const acts=['act1','act2','act3','act_delta','act_omicron']
for(const [index,id] of ['140367','143328','143685','144345','145622'].entries()){
 const name=acts[index]
 const src=fs.readFileSync(path.join(game,'acts',id+'.js'),'utf8')
 const [info,raw]=src.slice('var trial_information='.length,-1).split(';var initial_trial_data=')
 const d=JSON.parse(raw)
 const a={id,title:entry(JSON.parse(info).title),frames:{},speakers:{},profiles:{},evidence:{},choices:{},locations:{},moves:{},topics:{}}
 for(const kind of ['profiles','evidence']){
   for(const item of d[kind].filter(Boolean)){
     const fields=a[kind][item.id]={}
     for(const field of ['long_name','short_name','civil_status','name','metadata','description']){
       if(item[field]?.trim()){
         fields[field]=entry(item[field])
         if(field.includes('name'))term(kind+'.'+field,item[field],name)
       }
     }
     item.check_button_data?.forEach((page,i)=>{if(page.type==='text')fields['page'+i]=entry(page.content)})
   }
 }
 for(const f of d.frames.filter(Boolean)){
   const speaker=f.speaker_use_name?f.speaker_name:f.speaker_id===-1?'???':f.speaker_id===0?'Judge':a.profiles[f.speaker_id]?.short_name?.en||''
   if(f.speaker_name){a.speakers[f.id]=entry(f.speaker_name);term('alias',f.speaker_name,name)}
   if(f.text_content?.trim())a.frames[f.id]={speaker,...entry(f.text_content,index===0?intro[f.id-4]||'':'')}
   f.action_parameters?.multiple?.answer?.forEach((ans,i)=>{
     if(ans.answer_text.startsWith('val='))a.choices[f.id+'.'+i]=entry(ans.answer_text.slice(4))
     else {
       const expr=ans.answer_text.slice(4)
       const template=expr.split(' . ').map(v=>v.startsWith("'")?v.slice(1,-1):'{'+v+'}').join('')
       a.choices[f.id+'.'+i]=entry(template)
     }
   })
 }
 for(const scene of d.scenes.filter(Boolean)){
   if(scene.name){a.locations[scene.id]=entry(scene.name);term('location',scene.name,name)}
   scene.move_list.forEach((m,i)=>{if(m.name_override)a.moves[scene.id+'.'+i]=entry(m.name_override)})
   for(const dialog of scene.dialogues)for(const topic of dialog.talk_topics)
     a.topics[[scene.id,dialog.id,topic.id].join('.')]=entry(topic.title)
 }
 const used=new Set([...JSON.stringify(a).matchAll(/var:([^\]]+)\]|\{(\w+)\}/g)].map(m=>m[1]||m[2]))
 a.variables={}
 for(const f of d.frames.filter(Boolean))for(const v of f.action_parameters?.multiple?.variable||[]){
   const key=v.var_name?.slice(4)
   if(used.has(key)&&v.var_value?.startsWith('val=')&&/[a-z]/i.test(v.var_value.slice(4))){
     const value=v.var_value.slice(4)
     a.variables[key]??={}
     a.variables[key][value]=entry(value)
   }
   // Act Ο also assigns display strings through conditional expressions.
   if(name==='act_omicron'&&['shelfamount','tx3time1','tx3time2'].includes(key)&&v.var_value?.startsWith('xpr=')){
     for(const [,value] of v.var_value.matchAll(/[&|]\s*'([^']+)'/g)){
       a.variables[key]??={}
       a.variables[key][value]=entry(value)
     }
   }
 }
 const translated=catalog(name,a)
 const dict={}
 function collect(obj,key){
   if(obj&&typeof obj==='object'){
     if(obj.zh?.trim())dict[key]=obj.zh
     else for(const [k,v] of Object.entries(obj))collect(v,key?key+'.'+k:k)
   }
 }
 collect(translated,'')
 output[id]=dict
 for(const [key,phrases] of Object.entries(updates[id]||{})){
   const [item,field]=key.split('.')
   const page=d.evidence.find(e=>e.id===Number(item))?.check_button_data?.[Number(field.slice(4))]
   const value=page?.type==='image'?images[path.basename(page.content)]:dict['evidence.'+key]
   for(const phrase of phrases){
     if(!phrase || value?.split(phrase).length!==2)throw Error('Check evidence update '+id+' / '+key+' / '+phrase)
   }
 }
 console.log(name,Object.keys(a.frames).length,'frames',Object.keys(a.choices).length,'choices',Object.keys(dict).length,'translations')
}
const ui={engine:{},interface:{}}
const labels=require('./ui-seed.cjs')
for(const section of ['common','player']){
 const strings=json(path.join(base,'engine/Languages/en',section+'.js'))
 for(const [key,en] of Object.entries(strings))ui.engine[key]=entry(en,labels[en]||'')
}
const engineLabels=new Set(Object.values(ui.engine).map(item=>item.en))
for(const [en,zh] of Object.entries(labels))if(!engineLabels.has(en))ui.interface[en]=entry(en,zh)
const translated=catalog('ui',ui)
const interfaceText={},engineText={}
for(const [key,item] of Object.entries(translated.interface))if(item.zh)interfaceText[key]=item.zh
for(const [key,item] of Object.entries(translated.engine))if(item.zh){
 engineText[key]=item.zh
 interfaceText[item.en]=item.zh
}
const glossary=path.join(folder,'glossary.json')
if(!fs.existsSync(glossary))fs.writeFileSync(glossary,JSON.stringify({
 instructions:['Translate only zh fields. Preserve control tags in order, punctuation clues, aliases and intentional ambiguity.','Keep ??? anonymous. Do not reveal hidden identities. Use short names for nameplates.','Do not change IDs, variable names, answers, branching logic or paths. Flag wordplay for manual review.','Check line breaks in the 256px dialogue box. Use one consistent translation per referent, not per spelling.'],
 terminology:{'Court Record':'法庭记录','Evidence':'证物','Profiles':'人物资料','Objection!':'异议！','Hold it!':'等一下！','Take that!':'看招！','cross-examination':'询问','testimony':'证言','Judge':'法官','lighthouse':'灯塔','fate':'命运'},
 candidates:[...terms.values()]
},null,2)+'\n')
json(glossary)
const hints=json(path.join(folder,'author-hints.json'))
for(const id of Object.keys(output)){
 if(!hints[id]?.length)throw Error('Missing author hints for '+id)
 for(const [en,zh,rows] of hints[id]){
   if(!en||!zh||!rows.length||rows.some(([key,original,translated])=>!key||!original?.trim()||!translated?.trim()))
     throw Error('Incomplete author hints for '+id+' / '+en)
 }
}
fs.writeFileSync(path.join(game,'author-hints.js'),'// Blackrune, AAO topic 13616, archived July 11, 2024.\nconst authorHints = '+JSON.stringify(hints,null,2)+'\n')
fs.writeFileSync(path.join(game,'translations.js'),'window.AAOTranslations='+JSON.stringify({acts:output,ui:interfaceText,engine:engineText,images,updates})+';\n')

