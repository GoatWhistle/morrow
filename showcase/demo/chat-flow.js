export function fresh(){
  return {step:"start",product:null,edition:null,requirements:{},history:[{key:"welcome"}],draft:""}
}
const productById=(items,id)=>items.find(product=>product.id===id)
function answer(state,key,step,extra={}){
  state.step=step
  state.history.push({key,...extra})
}
function select(state,id){
  state.product=id
  state.edition=null
  state.requirements={}
}
function terms(state){
  if(!state.requirements){
    state.requirements=state.product==="kaspersky"&&["acquisition","done"].includes(state.step)
      ?{commercial:true,months:12,nodes:20,purchase:state.edition}:{}
  }
  return state.requirements
}
function pick(state,items,id){
  select(state,id)
  if(!productById(items,id)){select(state,null);answer(state,"needCatalog","start");return}
  if(id==="kaspersky"){answer(state,"confirmScope","scope");return}
  if(id==="r7"){answer(state,"deploy","office");return}
  answer(state,"offer","editions",{ref:id,overview:true})
}
function recommend(state,items,id,key){
  const product=productById(items,state.product)
  if(!product?.versions.some(v=>v.id===id)){
    answer(state,"missing","product",{ref:state.product});return
  }
  state.edition=id
  answer(state,key??(product.id==="kaspersky"?"recommendedK":product.id==="r7"?"recommendedR":"selectedEdition"),"done",{ref:product.id,edition:id})
}
function scopeQuestion(state,items){
  const r=terms(state)
  if(r.nodes===undefined){answer(state,"askNodes","scope");return}
  if(r.months===undefined){answer(state,"askTerm","scope");return}
  if(r.commercial===undefined){answer(state,"askCompany","scope");return}
  if(r.purchase){recommend(state,items,r.purchase);return}
  answer(state,"acquisition","acquisition")
}
function unsupported(state){
  const r=terms(state),id=state.product
  if(id==="kaspersky")return r.commercial===false||(r.nodes!==undefined&&(r.nodes<20||r.nodes>24))||(r.months!==undefined&&r.months!==12)
  if(id==="drweb")return (r.nodes!==undefined&&r.nodes!==1)||(r.months!==undefined&&r.months!==12)
  if(id==="office")return (r.nodes!==undefined&&r.nodes!==1)||r.months!==undefined
  if(id==="vk")return (r.nodes!==undefined&&(r.nodes<1||r.nodes>300))||(r.months!==undefined&&![1,12].includes(r.months))
  return id==="yandex"&&r.months!==undefined&&r.months!==1
}
function gap(state){
  state.edition=null
  answer(state,state.product==="kaspersky"?"scopeGap":"otherTerms","gap",{ref:state.product})
}
export function act(state,items,action,userMessage){
  if(userMessage)state.history.push(userMessage)
  if(action.startsWith("product:")){pick(state,items,action.slice(8));return}
  if(action.startsWith("version:")){recommend(state,items,action.slice(8));return}
  switch(action){
    case "known":case "restart":select(state,null);answer(state,"whichProduct","product");break
    case "task":select(state,null);answer(state,"whichTask","task");break
    case "documents":pick(state,items,"r7");break
    case "protect":select(state,null);answer(state,"whichProtection","protection");break
    case "mail":select(state,null);answer(state,"whichMail","mailProducts");break
    case "confirm":{
      const r=terms(state)
      if(state.step==="scope"&&state.history.filter(e=>e.key).at(-1)?.key==="askCompany")r.commercial=true
      else Object.assign(r,{nodes:r.nodes??20,months:12,commercial:true})
      if(unsupported(state))gap(state)
      else scopeQuestion(state,items)
      break
    }
    case "otherScope":gap(state);break
    case "new":case "renewal":terms(state).purchase=action;recommend(state,items,action);break
    case "server":case "desktop":recommend(state,items,action);break
    case "change":
      if(state.product==="kaspersky"){delete terms(state).purchase;state.edition=null;answer(state,"acquisition","acquisition")}
      else if(state.product==="r7"){state.edition=null;answer(state,"deploy","office")}
      else pick(state,items,state.product)
      break
    case "price":answer(state,"price",state.step,{ref:state.product});break
    case "info":answer(state,"productInfo",state.step,{ref:state.product,overview:true});break
    default:answer(state,state.product?"unknownProduct":"unknown",state.step,state.product?{ref:state.product}:{})
  }
}
export function choices(state,items){
  const products=ids=>ids.filter(id=>productById(items,id)).map(id=>"product:"+id)
  if(state.step==="editions")return (productById(items,state.product)?.versions??[]).map(v=>"version:"+v.id).concat("restart")
  if(state.step==="gap")return [...products([state.product]),"restart"]
  const next={start:["known","task"],product:items.map(p=>"product:"+p.id),task:["documents","protect","mail"],officeNeeds:["documents",...products(["office"]),"mail"],protection:products(["kaspersky","drweb"]),mailProducts:products(["vk","yandex"]),scope:["confirm","otherScope"],acquisition:["new","renewal"],office:["desktop","server"],done:["change","price","restart"]}
  if(state.step==="scope"&&["askTerm","askNodes"].includes(state.history.filter(e=>e.key).at(-1)?.key))return ["restart"]
  return next[state.step]??["known","task"]
}
const aliases={kaspersky:/каспер|kaspersky|total security/,r7:/[рr][\s-]?7/,office:/microsoft|майкрософт|\bword\b|\bexcel\b|powerpoint|outlook|onenote|office (?:home|2024)/,drweb:/dr[\s.-]*web|доктор\s*веб|доктор\s*вэб/,vk:/\bvk\b|вк[\s-]*(?:ворк|work)|vkworkspace/,yandex:/яндекс|yandex/}
const normalized=value=>value.toLowerCase().replaceAll("ё","е").replace(/[‑–—]/g,"-").trim()
function requirements(s){
  const r={}
  const nodes=[...s.matchAll(/(\d+)\s*(?:узл|узе|мест|пользоват|сотрудник|устройств|компьютер|машин|человек|рабочих станц|endpoints?|nodes?|users?|seats?|devices?|computers?|people|employees?|pcs?\b)/g)].at(-1)
  if(nodes)r.nodes=Number(nodes[1])
  const duration=s.match(/(\d+)\s*[- ]?(год|лет|года|мес|years?|months?)/)
  if(duration)r.months=Number(duration[1])*(/мес|month/.test(duration[2])?1:12)
  else if(/на год|^год$|один год|годов|annual|one[- ]year|a year|per year/.test(s))r.months=12
  else if(/на месяц|помесяч|monthly|one[- ]month|a month/.test(s))r.months=1
  else if(/два года|two[- ]years?/.test(s))r.months=24
  if(/академ|школ|бюджетн|учебн|для дома|home use|academic|school|educational/.test(s))r.commercial=false
  else if(/коммерч|компани|бизнес|юрлиц|юридическ|commercial|compan|business/.test(s))r.commercial=true
  if(/впервые|первая покупка|первичн|нов(?:ая|ую) лиценз|new licen|first purchase|не продлен|not (?:a )?renew/.test(s))r.purchase="new"
  else if(/продл|renew/.test(s))r.purchase="renewal"
  return r
}
function variant(product,s,r){
  const literal=product.versions.find(v=>Object.values(v.label).some(label=>normalized(label)===s))
  if(literal)return literal.id
  if(product.id==="r7"){
    if(/без сервер|без совмест|только локальн|только на компьютер|without (?:a )?server|desktop only|локальн|desktop editors/.test(s))return "desktop"
    if(/совместн|сервер|в браузере|server|collaborat|together|in (?:a |the )?browser/.test(s))return "server"
  }
  if(product.id==="drweb")return r.purchase
  if(product.id==="vk")return ({1:"monthly",12:"annual"})[r.months]
  if(product.id==="yandex"){
    if(/трекер|tracker/.test(s))return "tracker"
    if(/безопасност|security/.test(s))return "security"
  }
  if(product.id==="office"&&/бессроч|разовая покупка|perpetual|one.time purchase/.test(s))return "perpetual"
}
function generic(state,items,s){
  if(/почт|видеозвон|mail|video call/.test(s))act(state,items,"mail")
  else if(/документ|document|таблиц|spreadsheet/.test(s))act(state,items,"documents")
  else if(/антивирус|безопасност|защит|antivirus|security|protection/.test(s))act(state,items,"protect")
  else if(/офис|office/.test(s)){select(state,null);answer(state,"whichOffice","officeNeeds")}
  else return false
  return true
}
export function replyToText(state,items,raw){
  const s=normalized(raw)
  state.history.push({userText:raw})
  const sku=items.flatMap(p=>p.versions.map(v=>({p,v}))).find(({v})=>v.sku&&s.split(/[^a-z0-9-]+/).includes(v.sku.toLowerCase()))
  const code=s.split(/[^a-z0-9-]+/).find(word=>word.length>=5&&/[a-z]/.test(word)&&/\d/.test(word))
  if(code&&!sku&&(/артикул|\bsku\b|part number/.test(s)||s===code)){
    answer(state,"unknownSku",state.step)
    return
  }
  const featuredPatterns=[
    ["featured-1",/endpoint security.{0,25}(standard|стандарт)|каспер.{0,30}стандарт/],
    ["featured-2",/(?:365|microsoft).{0,22}(?:family|сем)|(?:family|семейн).{0,20}365/],
    ["featured-3",/(?:криптопро|cryptopro|crypto pro).*(?:год|annual|year)/],
    ["featured-4",/(?:365|microsoft).{0,22}(?:personal|персон)/],
    ["featured-5",/astra linux|астра линукс/],
    ["featured-6",/(?:криптопро|cryptopro|crypto pro).*(?:бессроч|perpetual)/]
  ]
  const featured=featuredPatterns.find(([id,match])=>match.test(s)&&productById(items,id))
  const named=featured?productById(items,featured[0]):items.find(p=>aliases[p.id]?.test(s))
  const product=sku?.p??named??productById(items,state.product)
  const newProduct=product&&product.id!==state.product
  if(newProduct)select(state,product.id)
  if(/страна|стране|страны|регион|казахстан|беларус|германи|армени|грузи|узбекист|росси|территори|country|region|kazakhstan|belarus|armenia|russia|germany|united states/.test(s)){
    terms(state).regionPending=true
    state.edition=null
    answer(state,"regionCheck",product?"gap":"product",product?{ref:product.id}:{})
    return
  }
  if(/другой продукт|сменить продукт|another product|switch product/.test(s)){act(state,items,"restart");return}
  if(!named&&!sku&&!product&&generic(state,items,s))return
  if(!product){act(state,items,/подоб|задач|find by task|help me choose/.test(s)?"task":/цен[ауые]|стоимост|price|cost/.test(s)?"known":"unknown");return}
  const parsed=requirements(s)
  const lastPrompt=state.history.filter(e=>e.key).at(-1)?.key
  if(/^\d+$/.test(s)&&lastPrompt==="askNodes")parsed.nodes=Number(s)
  if(product.id==="kaspersky"&&/(?:а если на|теперь на|теперь их|actually|make that)\s+\d+[?.!]*$/.test(s))parsed.nodes=Number(s.match(/\d+/)[0])
  const r=Object.assign(terms(state),parsed)
  if(unsupported(state)){gap(state);return}
  const started=named||sku||newProduct
  if(/сколько стоит|цен[ауые]|стоимост|price|cost|how much/.test(s)){
    if(newProduct)state.step=product.id==="kaspersky"?"scope":product.id==="r7"?"office":"editions"
    act(state,items,"price");return
  }
  if(sku){
    if(product.id==="kaspersky")Object.assign(r,{commercial:true,months:12,nodes:r.nodes??20,purchase:sku.v.id})
    recommend(state,items,sku.v.id,"identifiedSku");return
  }
  if(r.regionPending){answer(state,"regionCheck","gap",{ref:product.id});return}
  if(/артикул|\bsku\b|part number/.test(s)){
    const selected=product.versions.find(v=>v.id===state.edition)
    if(selected){recommend(state,items,selected.id,selected.sku?"skuSummary":"noSku");return}
    if(product.versions.length===1){const v=product.versions[0];recommend(state,items,v.id,v.sku?"skuSummary":"noSku");return}
    if(product.id!=="kaspersky"){answer(state,"chooseVersion","editions",{ref:product.id});return}
  }
  if(/сравни|разниц|чем отлич|compare|difference/.test(s)&&product.id!=="kaspersky"){
    answer(state,"chooseVersion","editions",{ref:product.id,overview:true});return
  }
  if(/расскажи|описани|что умеет|что входит|what is|what does|about|describe|includes/.test(s)){
    if(newProduct)state.step=product.id==="kaspersky"?"scope":product.id==="r7"?"office":"editions"
    act(state,items,"info");return
  }
  if(product.id==="kaspersky"){
    if(state.step==="scope"&&/^(да(?:$|[,\s.!])|подход|верно|yes|correct)/.test(s)&&!["askTerm","askNodes"].includes(lastPrompt)){act(state,items,"confirm");return}
    if(state.step==="scope"&&/^(нет|no\b|другие условия)/.test(s)){act(state,items,"otherScope");return}
    if(Object.keys(parsed).length||/артикул|\bsku\b/.test(s)){scopeQuestion(state,items);return}
  }else{
    const edition=variant(product,s,parsed)
    if(edition){recommend(state,items,edition);return}
  }
  if(started){pick(state,items,product.id);return}
  if(/измен|поменя|change/.test(s)){act(state,items,"change");return}
  if(generic(state,items,s))return
  act(state,items,"unknown")
}
