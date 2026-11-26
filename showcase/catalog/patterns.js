import {esc,icon,link,panel,t} from "./view.js"
const data={category:"all",stock:false,fail:false,message:"",status:"idle"}
const messageBox=()=>document.getElementById("message-lab")
export function navigation(){
 return '<div class="stack">'+panel(t("Путь покупателя","Buyer navigation"),'<nav class="crumbs" aria-label="'+t("Хлебные крошки","Breadcrumbs")+'"><a href="#overview">'+t("Обзор","Overview")+'</a><span aria-hidden="true">/</span><a href="#licence">'+t("Лицензия","Licence")+'</a></nav><p>'+t("Раздел и выбранный формат публикации имеют собственные ссылки. Кнопки браузера возвращают к предыдущему разделу.","Chapters and publication formats have direct links. Browser history returns to the preceding chapter.")+'</p>'+link("#missing",t("Проверить переход по неизвестной ссылке","Try an unknown chapter"),"ExternalLink"))+
 panel(t("Панель фильтров","Filters"),'<div class="filter-sample"><label>'+t("Категория","Category")+'<select id="lab-category">'+[["all",t("Все продукты","All products")],["security",t("Безопасность","Security")],["office",t("Офисные программы","Office software")]].map(([id,name])=>'<option value="'+id+'" '+(id===data.category?'selected':'')+'>'+name+'</option>').join('')+'</select></label><label class="tick"><input id="sku-filter" role="switch" type="checkbox" '+(data.stock?'checked':'')+'>'+t("Только с артикулом","With SKU only")+'</label></div><div class="filter-sample" id="filter-result" aria-live="polite">'+filterResult()+'</div>')+'</div>'
}
function filterResult(){
 const items=[["Kaspersky Total Security","security",true],["Р7-Офис","office",false]]
 const matches=items.filter(([,group,sku])=>(data.category==="all"||group===data.category)&&(!data.stock||sku))
 return matches.length?matches.map(([name])=>'<span class="filter-chip">'+name+'</span>').join(''):'<span>'+t("Нет совпадений","No matches")+'</span>'
}
export function delivery(){
 const busy=data.status==="pending", error=data.status==="error"
 const status=busy?t("Отправляется…","Sending…"):error?t("Сообщение не доставлено. Текст сохранён.","Message delivery failed. Your text was kept."):data.status==="sent"?t("Доставлено","Delivered"):""
 return '<div id="message-lab">'+panel(t("Доставка сообщения","Message delivery"),'<p>'+t("Локальный пример для проверки черновика, сбоя и повтора.","Local sample for testing drafts, delivery failure and retry.")+'</p><form id="delivery-form"><label for="delivery-text">'+t("Ваш вопрос","Your question")+'</label><textarea id="delivery-text" class="write-test" maxlength="320" required '+(busy?'readonly':'')+'>'+esc(data.message)+'</textarea><label class="tick"><input type="checkbox" id="fail-next" '+(data.fail?'checked':'')+' '+(busy?'disabled':'')+'>'+t("Проверить сбой при следующей отправке","Fail next delivery")+'</label><button class="btn primary" type="submit" '+(busy?'disabled':'')+'>'+icon(error?"RotateCw":"ArrowRight",16)+(error?t("Повторить","Retry"):t("Отправить","Send"))+'</button><output class="lab-status" id="delivery-status" role="status">'+status+'</output></form>')+'</div>'
}
function repaintDelivery(focus){
 if(!messageBox())return
 messageBox().outerHTML=delivery()
 if(focus)document.querySelector("#delivery-form button")?.focus({preventScroll:true})
}
document.addEventListener("change",event=>{
 const el=event.target
 if(el.id==="lab-category"||el.id==="sku-filter"){
  data.category=document.getElementById("lab-category").value
  data.stock=document.getElementById("sku-filter").checked
  document.getElementById("filter-result").innerHTML=filterResult()
 }
 if(el.id==="fail-next")data.fail=el.checked
})
document.addEventListener("input",event=>{
 if(event.target.id==="delivery-text"){
  data.message=event.target.value
  if(data.status==="sent"){data.status="idle";document.getElementById("delivery-status").textContent=""}
 }
})
document.addEventListener("submit",event=>{
 if(event.target.id!=="delivery-form")return
 event.preventDefault()
 if(!data.message.trim()||data.status==="pending")return
 const triggerFailed=data.fail
 data.status="pending"
 data.fail=false
 repaintDelivery(false)
 setTimeout(()=>{data.status=triggerFailed?"error":"sent";repaintDelivery(document.activeElement===document.body)},450)
})
