const PortableSaves=(()=>{
  let directory,db
  const filename='game_saves.json'
  const controls=document.createElement('div')
  controls.style.cssText='display:flex;flex-wrap:wrap;gap:5px;margin-bottom:8px'
  const status=document.createElement('small')
  status.style.width='100%'
  controls.append(status)
  document.querySelector('#player_saves_buttons').before(controls)
  function request(req){
    return new Promise((ok,fail)=>{
      req.onsuccess=()=>ok(req.result)
      req.onerror=()=>fail(req.error)
    })
  }
  function put(key,value){
    return new Promise((ok,fail)=>{
      const tx=db.transaction('data','readwrite')
      tx.oncomplete=ok
      tx.onabort=()=>fail(tx.error)
      tx.objectStore('data').put(value,key)
    })
  }
  function get(key){return request(db.transaction('data').objectStore('data').get(key))}
  function validate(raw){
    const data=JSON.parse(raw)
    if(data?.constructor!==Object)throw Error('Invalid save file')
    for(const [id,slots] of Object.entries(data)){
      if(!/^\d+$/.test(id)||slots?.constructor!==Object)throw Error('Invalid case')
      for(const [date,value] of Object.entries(slots)){
        if(!/^\d+$/.test(date)||typeof value!=='string'||String(JSON.parse(value).trial_id)!==id)throw Error('Invalid save')
      }
    }
    return data
  }
  function notice(){status.textContent=directory?'Save folder: '+directory.name+' / '+filename:'Stored in this browser. Export a copy before clearing site data.'}
  const ready=(async()=>{
    const open=indexedDB.open('AAO-Portable-v1',1)
    open.onupgradeneeded=()=>open.result.createObjectStore('data')
    db=await request(open)
    const previous=await get('folder')
    if(previous&&await previous.queryPermission({mode:'readwrite'})==='granted')directory=previous
    notice()
    if(previous&&!directory)status.textContent='Browser saves active. Reconnect your save folder to access disk saves.'
  })()
  async function read(){
    await ready
    if(!directory)return await get('saves')||'{}'
    try{
      const data=await (await (await directory.getFileHandle(filename)).getFile()).text()
      validate(data)
      return data
    }catch(e){if(e.name==='NotFoundError')return '{}';throw e}
  }
  async function write(raw,previous){
    validate(raw)
    if(!directory)return put('saves',raw)
    async function save(name,text){
      const file=await directory.getFileHandle(name,{create:true})
      const stream=await file.createWritable()
      await stream.write(text)
      await stream.close()
    }
    if(previous!=='{}')await save(filename+'.bak',previous)
    await save(filename,raw)
  }
  function error(e){if(e.name!=='AbortError')alert('Save operation failed. Keep the game open. '+e.message)}
  // Serialize the entire read/modify/write cycle, including folder switches.
  let pending=Promise.resolve()
  function enqueue(task){
    const result=pending.then(task)
    pending=result.catch(error)
    return result
  }
  function update(change){
    return enqueue(async()=>{
      const previous=await read()
      const data=JSON.parse(previous)
      change(data)
      const raw=JSON.stringify(data)
      await write(raw,previous)
      renderSavesList(raw)
      return raw
    })
  }
  function insert(slots,time,value,checkpoint){
    if(checkpoint){
      for(const [key,old] of Object.entries(slots)){
        if(JSON.parse(old).autosave!==checkpoint)continue
        if(Number(key)>time)return
        delete slots[key]
      }
    }
    while(slots[time] && slots[time]!==value)time++
    slots[time]=value
  }
  function store(value,checkpoint){
    const id=trial_information.id
    return update(data=>{
      const slots=data[id]??={}
      let time=Date.now()
      while(slots[time])time++
      insert(slots,time,value,checkpoint)
    }).then(raw=>{
      EngineEvents.emit('save:created',{saveData:JSON.parse(value)})
      if(window.parent!==window)window.parent.postMessage({type:'save_data_changed',data:raw},'*')
      if(checkpoint&&!directory&&window.showDirectoryPicker&&!localStorage.getItem('aao.folderTip')){
        localStorage.setItem('aao.folderTip','1')
        const note=document.createElement('div')
        note.setAttribute('role','status')
        note.style.cssText='position:fixed;bottom:18px;left:50%;transform:translateX(-50%);z-index:1000;width:min(440px,85vw);padding:12px;background:#392414;color:white;border:1px solid #e8ba84;border-radius:8px;font:15px/1.6 system-ui'
        note.textContent=Bilingual.zh?'已自动存档到浏览器。清除网站数据会删除存档。建议在「设置 → 游戏存档」中连接存档文件夹。切换前可先导出已有存档。':'Autosaved in this browser. Clearing site data deletes browser saves. Export your saves, then choose a save folder in Settings → Game saves.'
        const dismiss=document.createElement('button')
        dismiss.textContent='×'
        dismiss.style.float='right'
        dismiss.onclick=()=>note.remove()
        note.prepend(dismiss)
        document.body.append(note)
        setTimeout(()=>note.remove(),15000)
      }
      return raw
    },()=>null)
  }
  function button(title,fn){
    const b=document.createElement('button')
    b.textContent=title
    b.onclick=()=>fn().catch(error)
    controls.append(b)
  }
  if(window.showDirectoryPicker){
    button('Use save folder',async()=>{
      const selected=await showDirectoryPicker({mode:'readwrite',id:'aao-saves'})
      await ready
      enqueue(async()=>{
        const old=directory
        directory=selected
        try{await read();await put('folder',directory)}catch(e){directory=old;throw e}
        notice()
        refreshSavesList()
      })
    })
    button('Browser saves',async()=>{enqueue(async()=>{await ready;await put('folder',null);directory=null;notice();refreshSavesList()})})
  }
  button('Export',async()=>{
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([await enqueue(read)],{type:'application/json'}))
    a.download=filename
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  })
  button('Import',async()=>{
    const input=document.createElement('input')
    input.type='file'
    input.accept='.json,.bak'
    input.onchange=async()=>{
      try{
        const incoming=validate(await input.files[0].text())
        update(data=>{
          for(const [id,slots] of Object.entries(incoming)){
            const target=data[id]??={}
            for(const [key,value] of Object.entries(slots)){
              const t=Number(key)
              if(!Number.isSafeInteger(t))throw Error('Invalid timestamp')
              insert(target,t,value,JSON.parse(value).autosave)
            }
          }
        })
      }catch(e){error(e)}
    }
    input.click()
  })
  document.addEventListener('aao-language',()=>{
    if(typeof refreshSavesList==='function')refreshSavesList()
  })
  return {get(cb){enqueue(async()=>cb(await read()))},store,update}
})()
