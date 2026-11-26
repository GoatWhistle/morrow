import {lang,theme} from "../shared/site.js"
import {brand,colorValue,icon,link,offer,purchaseControls,sku,state,t} from "./view.js"

const reference=document.getElementById("store-reference")
if(!reference.sheet)await new Promise((resolve,reject)=>{
 reference.addEventListener("load",resolve,{once:true})
 reference.addEventListener("error",()=>reject(Error("Store stylesheet unavailable")),{once:true})
})

const screen=(id,mobile=false)=>"catalog/screens/"+id+"-"+lang()+"-"+theme()+(mobile?"-mobile":"")+".webp"
const preview=(id,description)=>'<img width="1210" height="680" src="'+screen(id)+'" alt="'+description+'">'
export function cover(){
 const routes=[
  ["storefront","ShoppingBag",t("Экраны магазина","Store screens")],
  ["conversation","MessageSquare",t("Попробовать чат","Try the chat")],
  ["colors","Palette",t("Цвета двух тем","Theme colours")]
 ]
 const index=routes.map(([id,glyph,title])=>'<a href="#'+id+'">'+icon(glyph,20)+title+icon("ArrowRight",16)+'</a>').join("")
 return '<div class="stack"><section class="hero book-cover"><div class="cover-copy"><h2>'+t("Витрина <br>и чат","Storefront <br>and chat")+'</h2><p>'+t("Покупатель сравнивает лицензии в Softline Store и уточняет условия у Morrow.","Buyers compare licences in Softline Store and check the terms with Morrow.")+'</p>'+link("./demo/",t("Открыть демо","Open demo"),"ArrowUpRight")+'</div><div class="cover-scene"><div class="cover-screen">'+preview("home","Softline Store")+'</div><div class="cover-message" aria-live="polite">'+brand("agent")+'<div><span>'+offer()+'</span><code>'+sku()+'</code></div></div></div></section><div class="cover-condition"><span>'+t("Лицензия Kaspersky на год · 20 узлов","Annual Kaspersky licence · 20 endpoints")+'</span>'+purchaseControls()+'</div><nav class="index-routes" aria-label="'+t("Быстрый переход","Quick links")+'">'+index+'</nav></div>'
}
const scenes={
 home:["Главная","Home","Каталог, поиск и подборки","Catalogue, search and featured software","Поиск принимает название, производителя и артикул. Из популярной подборки товар открывается в той же витрине.","Search accepts product names, publishers and SKUs. Featured items open in the same storefront.","./demo/"],
 item:["Товар","Product","Карточка Р7-Офис","R7-Office product page","Вкладка лицензирования показывает редакции. Кнопка помощи передаёт консультанту открытую карточку.","The licensing tab lists editions. The help button passes the open product to the assistant.","./demo/#product/r7"]
}
export function storefront(){
 const selected=state.storeScreen,v=scenes[selected]
 const image='<picture><source media="(max-width:570px)" width="390" height="720" srcset="'+screen(selected,true)+'">'+preview(selected,t(v[2],v[3]))+'</picture>'
 const switches=Object.entries(scenes).map(([key,s])=>'<button data-scene="'+key+'" aria-pressed="'+(key===selected)+'">'+t(s[0],s[1])+'</button>').join("")
 return '<div class="surface-inspector"><div class="surface-meta"><div class="segments" role="group" aria-label="'+t("Экран магазина","Store screen")+'">'+switches+'</div><div><h3>'+t(v[2],v[3])+'</h3><p>'+t(v[4],v[5])+'</p></div>'+link(v[6],t("Открыть в демо","Open in demo"))+'</div><figure class="surface-screen">'+image+'</figure></div>'
}
export function storePalette(){
 const rules=[...reference.sheet.cssRules]
 const styles=rules.filter(r=>r.style?.getPropertyValue("--sf-bg")&&(r.selectorText==="#shop-shell"||(theme()==="dark"&&r.selectorText===':root[data-theme="dark"] #shop-shell')))
 return Object.assign({},...styles.map(r=>Object.fromEntries([...r.style].filter(k=>k.startsWith("--sf-")).map(k=>[k,r.style.getPropertyValue(k).trim()]))))
}
export function paletteExamples(){
 const host=storePalette()
 function example(name,desc,key,value,surface,ink,onAction,sample){
  return '<article class="colour-example" style="--sample:'+value+';--ground:'+surface+';--copy:'+ink+';--sample-ink:'+onAction+'"><h3>'+name+'</h3><p>'+desc+'</p><div class="colour-use">'+sample+'</div><div class="colour-strip"><i></i><button data-copy="'+value+'" aria-label="'+t("Скопировать","Copy")+' '+value+'"><code>'+key+'</code><b>'+value.toUpperCase()+'</b>'+icon("Copy",16)+'</button></div></article>'
 }
 return '<div class="grid2 role-examples">'+example("Softline Store",t("Каталог и запрос цены","Catalogue and pricing buttons"),"--sf-red",host["--sf-red"],host["--sf-bg"],host["--sf-text"],"#fff",'<a class="catalog-action" href="./demo/#catalog">'+icon("Menu",17)+t("Каталог","Catalog")+'</a>')+example("Morrow",t("Отправка и сообщение покупателя","Send action and buyer messages"),"--action",colorValue("--action"),colorValue("--surface"),colorValue("--ink"),colorValue("--on-action"),'<span class="buyer-sample">'+t("Продлеваю лицензию","I’m renewing my licence")+'</span>')+'</div>'
}

const stages=[
 ["welcome","Начало","Welcome"],
 ["question","Уточнение","Clarification"],
 ["result","Рекомендация","Recommendation"]
]
export function conversation(){
 const modes=stages.map(([key,ru,en])=>'<button data-chat-stage="'+key+'" aria-pressed="'+(state.chatStage===key)+'">'+t(ru,en)+'</button>').join("")
 const notes=[
  [t("На компьютере","On desktop"),t("От 1100 px диалог занимает правую колонку. Покупатель видит переписку и открытую лицензию рядом.","From 1100 px, the conversation occupies the right column alongside the open licence.")],
  [t("На телефоне","On mobile"),t("Чат открывается на весь экран. После возврата в каталог покупатель может продолжить с того же места.","Chat fills the screen. Buyers can return to the catalogue and resume their conversation.")],
  [t("В рекомендации","In a recommendation"),t("Ссылка под артикулом ведёт к выбранной редакции. Источник открывает страницу поставщика.","The link below the SKU opens the selected edition. The source opens the supplier’s page.")]
 ]
 return '<div class="chat-inspector"><div class="chat-notes"><h3>'+t("От вопроса до артикула","From question to SKU")+'</h3><p>'+t("Выберите момент разговора или напишите свой вопрос консультанту.","Pick a point in the conversation or write your own question to the assistant.")+'</p><dl>'+notes.map(([name,desc])=>'<div><dt>'+name+'</dt><dd>'+desc+'</dd></div>').join("")+'</dl>'+link("./demo/#product/r7",t("К товару в демо","Open product in demo"))+'</div><div class="chat-workbench"><div class="segments" role="group" aria-label="'+t("Момент разговора","Conversation stage")+'">'+modes+'</div><iframe title="'+t("Пример консультации Morrow","Morrow consultation example")+'" src="catalog/chat-specimen.html?stage='+state.chatStage+'"></iframe></div></div>'
}
