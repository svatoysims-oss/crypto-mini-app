import re
def once(s,old,new):
    if s.count(old)!=1: raise ValueError('Неизвестная версия: '+old[:100])
    return s.replace(old,new,1)
def regex(s,p,new):
    matches=list(re.finditer(p,s,re.M|re.S))
    if len(matches)!=1: raise ValueError('Неизвестная версия: '+p[:100])
    return re.sub(p,lambda m:new(m) if callable(new) else new,s,count=1,flags=re.M|re.S)
def patch_server(s):
    if 'CONTINENTAL BOT 1' in s: raise ValueError('Бот уже установлен')
    s="import {installBot} from './telegram-bot.mjs'\n"+s
    s=regex(s,r"^const help=installSupport\([^\n]+\)$",lambda m:m[0]+"""
// CONTINENTAL BOT 1
const bot=installBot(db,{all,one,run,check,txt,now,allClubs,saveClub,help,token:BOT_TOKEN,blocked:u=>typeof blocked5==='function'&&!!blocked5('account',u)})
""")
    s=once(s,"const op=a.op||'load'","""const op=a.op||'load'
 if(['clientPaymentInfo','clientManualSubmit','manualPaySubmit','submitFullApplication'].includes(op))throw Error('Используй новый защищённый способ оплаты или форму заявки')
""")
    s=once(s,"if(op==='unlock')return {ticket:unlock(u,a.password)}","""const botResult=bot.operation(user,a,{admin,op});if(botResult)return botResult
 if(op==='unlock')return {ticket:unlock(u,a.password)}""")
    s=once(s,"if(path==='/health')return res.end('ok')","""if(path==='/bot/status'&&req.method==='GET')return json(res,{state:bot.status.state})
  if(path==='/health')return res.end('ok')""")
    s=once(s,"const data=update(u,action,ticket,web,verified)","""const data=update(u,action,ticket,web,verified)
  if(data.directory){
   data.starEnabled=bot.enabled()
   for(const x of data.directory){x.stars=bot.price(x.id);x.sales=(Number(x.sales)||0)+one("SELECT count(*) n FROM ct_star_orders WHERE club=? AND status='paid'",x.id).n}
   data.directory.sort((a,b)=>b.sales-a.sales||a.name.localeCompare(b.name,'ru'))
  }""")
    return s
def cut(s,start,end,new):
    if s.count(start)!=1 or s.count(end)!=1:raise ValueError('Неизвестная версия: '+start)
    a=s.index(start);b=s.index(end,a)
    return s[:a]+new+'\n\n'+s[b:]
def patch_client(s,addition):
    if 'CONTINENTAL BOT 1' in s:raise ValueError('Бот уже установлен')
    s=once(s,'${ctProfileHeader()}','${ctProfileHeader()}\n ${ctBotButton("Бот и приглашения","user")}')
    s=once(s,"+staffSupportView()+(admin?paymentAdmin():'')","+staffSupportView()+(admin?paymentAdmin()+ctBotButton('Маркетинг и Stars','admin'):'')")
    s=once(s,"const price=data.webMode||data.testAccess\n ?fee(x.price):'Подписка';","const price=ctBotPrice(x);")
    s=once(s,"+(data.paymentReady&&!owner(clubs.find(c=>c.id===x.id)||{owner:''})\n       ?nav('buy/'+x.id,'Продлить подписку','ct26-secondary'):'')"," +(!owner(clubs.find(c=>c.id===x.id)||{owner:''})?ctBotPurchase(x):'')")
    s=once(s,"${nav('channelsettings','Настройки канала')}${nav('studio','Выйти в эфир')}","${nav('channelsettings','Настройки канала')}${nav('studio','Выйти в эфир')}${ctBotButton('Цена подписки в Stars','author')}")
    s=regex(s,r'<div class="card">\s*<h3>4\. Подписка автора на 30 дней</h3>.*?</div>`\+nav\(\'help\'',lambda m:"<div class=\"card\">${ctBotAuthorPay()}</div>`+nav('help'")
    s=cut(s,'function ctAuthorPaymentUniversal(){',"setInterval(()=>{\n if(typeof page==='undefined'||page!=='author'){\n  document.getElementById('ctUniversalPayment')", 'function ctAuthorPaymentUniversal(){return ctBotAuthorPay()}')
    s=cut(s,'function testPaymentButton(x){','function ctClientPurchase(clubId){','function testPaymentButton(x){return ctBotPurchase(x)}')
    # replace the unverified manual checkout by the existing verified checkout / Stars entry
    start=s.index('function ctClientPurchase(clubId){')
    end=s.index('\n}',start)+2  # top-level closing brace, inner braces indented
    s=s[:start]+"""function ctClientPurchase(clubId){
 const x=data.directory.find(c=>c.id===clubId)
 if(!x)return notify('Клуб недоступен')
 if(data.webMode){if(data.paymentReady)go('buy/'+x.id).catch(err=>notify(err.message));else notify('Оплата пока недоступна');return}
 if(x.stars&&data.starEnabled)ctBotOpen(ctBotLink(x));else notify('Цена в Stars ещё не настроена')
}"""+s[end:]
    # Existing application editor still uses its own edit operation. New applications use the normal moderation form.
    s=regex(s,r"if\(!editing\)\{\s*heading\('4\. Оплата подписки автора'\);.*?\n \}else\{\n  const note=document.createElement\('p'\);", "if(!editing){const note=document.createElement('p');note.textContent='Оплата не требуется до модерации.';form.appendChild(note)}else{\n  const note=document.createElement('p');")
    a=s.index("   }else{\n    values.txid=values.txid.trim().toLowerCase();")
    b=s.index("\n   }\n\n   alert(editing",a)
    s=s[:a]+"""   }else{
    const price=Math.round(Number(values.price)*100)
    if(!Number.isSafeInteger(price)||price<1)throw Error('Проверь цену')
    await request({op:'apply',name:values.name,about:values.about,sample:values.sample,plan:values.plan,support:values.support,price})
"""+s[b:]
    # Prevent old crypto checkout widget from being rendered by any stale handler in Telegram.
    return s+'\n'+addition+'\n'
