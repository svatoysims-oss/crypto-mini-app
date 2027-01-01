const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--disable-gpu']})
 try{
 const p=await browser.newPage(),errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 let submission;const data=JSON.parse(fs.readFileSync('/tmp/sample.json'))
 data.webMode=true
 for(const x of data.clubs)x.logo=''
 for(let i=0;i<9;i++)data.clubs.push({...data.clubs[0],id:'id'+i,name:'Клуб участников '+i,owner:'4',members:{2:Date.now()+864000000},posts:[]})
 await p.route('http://localhost/**',r=>{
 const path=r.request().url().split('/').pop()
 if(path==='api'){
 let a=r.request().postDataJSON().action
 if(a?.op==='orbitSubmit')submission=a
 return r.fulfill({json:a?.op==='orbitInfo'?{wallet:'T'.repeat(34)}:data})
 }
 return r.fulfill({path:'/tmp/cm/'+(path||'platform.html')})
 })
 await p.goto('http://localhost/')
 await p.waitForTimeout(550)
 console.log((await p.locator('body').innerText()).slice(0,80))
 for(const width of [390,320,430]){
 await p.setViewportSize({width,height:844})
 await p.screenshot({path:'/tmp/orbit'+width+'.png'})
 const sizes=await p.evaluate(()=>[document.documentElement.scrollWidth,...['.oa','.osearch','.club','nav'].map(s=>document.querySelector(s)?.offsetHeight)])
 console.log(width,sizes)
 assert.deepEqual(sizes,[width,68,44,86,64])
 }
 await p.fill('.osearch input','участников 8');assert.equal(await p.locator('#list .club').count(),1)
 await p.click('.oa',{timeout:2000})
 await p.click('[data-go="author"]',{timeout:2000})
 await p.click('[data-ob="new"]',{timeout:2000})
 assert.equal(await p.locator('dialog [name="category"]').count(),1)
 assert.equal(await p.locator('dialog [name="proof"]').count(),1)
 const f=p.locator('dialog form')
 const jpg=await p.screenshot({type:'jpeg'})
 for(const name of ['cover','logo','proof'])await f.locator('[name='+name+']').setInputFiles({name:'image.jpg',mimeType:'image/jpeg',buffer:jpg})
 for(const [key,val] of Object.entries({name:'Континент',category:'Автор',about:'Описание '.repeat(5),plan:'План '.repeat(8),sample:'Текст '.repeat(10),txid:'f'.repeat(64),price:'8.50'}))await f.locator('[name='+key+']').fill(val,{timeout:2000})
 await f.locator('[type=submit]').click({timeout:2000})
 await p.waitForTimeout(500)
 assert.equal(submission?.price,850)
 assert.equal(submission?.category,'Автор')
 assert.equal(submission?.txid,'f'.repeat(64))
 assert.deepEqual(errors,[])
 console.log('Mobile OK')
 }finally{await browser.close()}
})()
