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
  async function write(raw){
    validate(raw)
    if(!directory)return put('saves',raw)
    async function save(name,text){
      const file=await directory.getFileHandle(name,{create:true})
      const stream=await file.createWritable()
      await stream.write(text)
      await stream.close()
    }
    const previous=await read()
    if(previous!=='{}')await save(filename+'.bak',previous)
    await save(filename,raw)
  }
  function error(e){if(e.name!=='AbortError')alert('Save operation failed. Keep the game open. '+e.message)}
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
      const old=directory
      directory=selected
      try{await read();await put('folder',directory)}catch(e){directory=old;throw e}
      notice()
      refreshSavesList()
    })
    button('Browser saves',async()=>{await ready;await put('folder',null);directory=null;notice();refreshSavesList()})
  }
  button('Export',async()=>{
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([await read()],{type:'application/json'}))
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
        const data=validate(await read())
        for(const [id,slots] of Object.entries(incoming)){
          const target=data[id]??={}
          for(const [key,value] of Object.entries(slots)){
            let t=Number(key)
            if(!Number.isSafeInteger(t))throw Error('Invalid timestamp')
            while(target[t]&&target[t]!==value)t++
            target[t]=value
          }
        }
        await write(JSON.stringify(data))
        refreshSavesList()
      }catch(e){error(e)}
    }
    input.click()
  })
  return {get(cb){read().then(cb,error)},set(raw,cb){write(raw).then(()=>cb(true),error)}}
})()
