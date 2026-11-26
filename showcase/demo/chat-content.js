import {theme} from "../shared/site.js"
import {safe,text,t,local} from "./copy.js"
import {icon,source} from "./product.js"

const strings={
 intro:{ru:"Здравствуйте! Помогу выбрать программу или разобраться с лицензией. Что ищете?",en:"Hi! I can help you find software or choose a licence. What are you looking for?"},
 productIntro:{ru:"Подскажу, чем отличаются лицензии и какие условия у этой программы. Что хотите уточнить?",en:"I can help you compare editions and check the terms for this product. What would you like to know?"},
 knownTitle:{ru:"Уже знаю название",en:"I know the product name"},
 taskTitle:{ru:"Хочу описать задачу",en:"I’ll describe my needs"},
 status:{ru:"Чат с консультантом",en:"Chat with your software assistant"},
 draft:{ru:"Напишите сообщение…",en:"Write a message…"},
 catalog:{ru:"Посмотреть в каталоге",en:"View in catalogue"},
 askInfo:{ru:"Что входит?",en:"What’s included?"},
 askPrice:{ru:"Сколько стоит?",en:"How much does it cost?"},
 snapshotPrice:{ru:"Цена в каталоге на 26 ноября 2026 года",en:"Catalogue price on 26 November 2026"},
 data:{ru:"Демо на данных Softline Store",en:"Demo using Softline Store data"},
 close:{ru:"Свернуть чат",en:"Minimise chat"}
}
export const ui=key=>local(strings[key])
export function actionName(action,items,product){
 if(action==="price")return ui("askPrice")
 if(action==="info")return ui("askInfo")
 if(action==="known"||action==="task")return ui(action==="known"?"knownTitle":"taskTitle")
 if(action.startsWith("version:"))return local(items.find(p=>p.id===product)?.versions.find(v=>v.id===action.slice(8))?.label)||action.slice(8)
 if(action.startsWith("product:"))return local(items.find(p=>p.id===action.slice(8))?.name)||action.slice(8)
 return t(action)
}
const mark=()=>'<img class="chat-avatar" src="../shared/brand/agent-'+theme()+'.svg" alt="">'
function agentMessage(body){
 return '<div class="agent-line">'+mark()+'<div class="answer-text"><span class="sr-only">Morrow</span>'+body+'</div></div>'
}
export const greeting=items=>'<div class="chat-intro">'+mark()+'<p>'+ui(currentItem(items)?"productIntro":"intro")+'</p></div>'
export function currentItem(items){
 const id=location.hash.match(/^#product\/([^?#]+)/)?.[1]
 return items.find(item=>encodeURIComponent(item.id)===id)
}
export function responseButton(action,items,product){
 const base='<button type="button" data-action="'+safe(action)+'">'
 return base+safe(actionName(action,items,product))+'</button>'
}
function productSummary(p,v){
 const localLink='<a class="chat-product-link" href="#product/'+encodeURIComponent(p.id)+(v?"?edition="+encodeURIComponent(v.id):"")+'" data-chat-product>'+ui("catalog")+icon("arrow")+'</a>'
 return '<article class="recommendation"><div class="chat-product-head"><img src="'+safe(p.image)+'" alt=""><div><span>'+safe(p.vendor)+'</span><h4>'+text(p.name)+'</h4></div></div>'+
 (v?'<strong class="chat-edition">'+text(v.label)+'</strong><p>'+text(v.detail)+'</p>'+(v.sku?'<div class="chat-sku"><span>'+t("sku")+'</span><code>'+safe(v.sku)+'</code></div>':''):'<p>'+text(p.description)+'</p>')+localLink+'</article>'
}
export function message(entry,items){
 if(entry.userKey||entry.userText)return '<div class="user-line"><span class="sr-only">'+t("you")+'</span><p>'+safe(entry.userText||actionName(entry.userKey,items,entry.ref))+'</p></div>'
 if(entry.key==="welcome")return agentMessage('<p>'+ui(entry.itemGreeting?"productIntro":"intro")+'</p>')
 const p=items.find(it=>it.id===entry.ref)
 const v=p?.versions.find(it=>it.id===entry.edition)
 const details=p&&(v||entry.overview)?productSummary(p,v):''
 const price=entry.key==="price"&&p?.priceSnapshot?ui("snapshotPrice")+" — "+p.priceSnapshot+". ":""
 return agentMessage('<p>'+safe(price+t(entry.key))+'</p>'+details+(p?'<div class="chat-source">'+source(p)+'</div>':''))
}
