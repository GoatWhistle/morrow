import {lang,setLang,setTheme,theme} from "../shared/site.js"
import {brand,button,chapters,colorValue,icon,link,offer,pairs,sku,state,t} from "./view.js"
import {cover as overview,storefront,storePalette,conversation} from "./product-surfaces.js"
import {identity,colors,type,geometry,icons} from "./foundations.js"
import {controls,forms,overlays,browserDetails,states,licence} from "./interactions.js"
import {markUsage,cardAnatomy} from "./anatomy.js"
import {navigation,delivery} from "./patterns.js"
import {access,motion,media} from "./behavior.js"
const pages={overview,storefront,identity:()=>identity()+markUsage(),colors,type,geometry:()=>geometry()+cardAnatomy(),icons,controls,forms,overlays,browser:browserDetails,states,licence,conversation:()=>conversation()+delivery(),navigation,motion,access,media}
const get=id=>document.getElementById(id)
const page=()=>location.hash.slice(1)||"overview"
const nav=get("sidebar"), main=get("content"), modal=get("modal")
let noticeTimer,retryTimer,animation
function header(){
 get("skip").textContent=t("К содержанию","Skip to content")
 get("top").innerHTML='<button id="menu" class="square" aria-controls="sidebar" aria-expanded="'+nav.classList.contains("open")+'" aria-label="'+t("Разделы","Chapters")+'">'+icon("Menu")+'</button><a class="top-brand" href="#overview">'+brand()+'</a><span class="top-label">'+t("Дизайн-система","Design system")+'</span><div class="top-actions">'+link("demo/",t("Витрина","Storefront"),"ArrowUpRight")+'<button class="square" id="language" aria-label="'+t("Switch to English","Переключить на русский")+'">'+t("EN","RU")+'</button><button class="square" id="theme" aria-label="'+t("Сменить тему","Change theme")+'">'+icon(theme()==="dark"?"Sun":"Moon")+'</button></div>'
 const groups={overview:t("Продукт","Product"),identity:t("Основы","Foundations"),controls:t("Компоненты","Components"),motion:t("Поведение и материалы","Behaviour and assets")}
 nav.innerHTML='<nav aria-label="'+t("Разделы системы","System chapters")+'">'+chapters.map(([id,glyph,ru,en])=>(groups[id]?'<div class="nav-title">'+groups[id]+'</div>':'')+'<a class="navlink" href="#'+id+'" '+(id===page()?'aria-current="location"':'')+'>'+icon(glyph,18)+t(ru,en)+'</a>').join('')+'</nav>'
}
function render(){
 const title=t("Дизайн-система Morrow","Morrow design system")
 document.title=title
 if(!chapters.some(([id])=>id===page())){
  main.innerHTML='<h1>'+t("Раздел не найден","Section not found")+'</h1>'+link("#overview",t("К обзору","Back to overview"))
  return
 }
 main.innerHTML=chapters.map(([id,,ru,en],i)=>{
  const heading=i?'h2':'h1'
  return '<section class="chapter" id="'+id+'" tabindex="-1" aria-labelledby="title-'+id+'"><div class="titleblock"><'+heading+' id="title-'+id+'">'+(i?t(ru,en):title)+'</'+heading+'></div><div class="chapter-body">'+pages[id]()+'</div></section>'
 }).join('')
}
function readingChapter(){
 const line=get("top").offsetHeight+26
 const sections=main.querySelectorAll(".chapter")
 for(let i=sections.length-1;i>=0;i--)if(sections[i].getBoundingClientRect().top<=line)return sections[i]
 return sections[0]
}
function highlight(){
 const id=readingChapter()?.id
 const active=nav.querySelector("[aria-current]")
 if(active?.hash==="#"+id)return
 active?.removeAttribute("aria-current")
 const next=nav.querySelector('a[href="#'+id+'"]')
 if(!next)return
 next.setAttribute("aria-current","location")
 if(nav.clientHeight){
  const top=next.getBoundingClientRect().top-nav.getBoundingClientRect().top
  if(top<0)nav.scrollTop+=top
  if(top+next.offsetHeight>nav.clientHeight)nav.scrollTop+=top+next.offsetHeight-nav.clientHeight
 }
}
let queued=false
function onScroll(){
 if(queued)return
 queued=true
 requestAnimationFrame(()=>{queued=false;highlight()})
}
window.addEventListener("scroll",onScroll,{passive:true})
window.addEventListener("resize",onScroll)
function refresh(ids){
 const active=document.activeElement
 const owner=active.closest(".chapter")?.id
 const attr=["id","data-action","data-copy","data-scene","data-chat-stage","href"].find(key=>active.hasAttribute(key))
 const value=attr&&active.getAttribute(attr)
 if(Array.isArray(ids)){
  for(const id of ids){
   const body=get(id)?.querySelector(".chapter-body")
   if(body)body.innerHTML=pages[id]()
  }
 }else{
  const chapter=readingChapter()
  const y=chapter?.getBoundingClientRect().top
  const specimen=main.querySelector(".chat-workbench iframe")
  const snapshot=specimen?.contentWindow?.snapshotConsultation?.()
  header()
  render()
  if(snapshot)main.querySelector(".chat-workbench iframe").dataset.snapshot=JSON.stringify(snapshot)
  if(chapter)window.scrollBy(0,get(chapter.id).getBoundingClientRect().top-y)
 }
 if(attr&&!active.isConnected){
  const scope=owner?get(owner):document
  scope?.querySelector('['+attr+'="'+CSS.escape(value)+'"]')?.focus({preventScroll:true})
 }
 highlight()
}
function menu(open){
 nav.classList.toggle("open",open)
 main.inert=open
 get("menu").setAttribute("aria-expanded",String(open))
 if(open)(nav.querySelector("[aria-current]")||nav.querySelector("a"))?.focus()
}
matchMedia("(max-width:720px)").addEventListener("change",e=>{if(!e.matches)menu(false)})
function followAnchor(){
 menu(false)
 const known=chapters.some(([id])=>id===page())
 if(known!==Boolean(main.querySelector(".chapter")))render()
 const target=known?get(page()):main
 if(location.hash||!known){
  target.focus({preventScroll:true})
  target.scrollIntoView({block:"start"})
 }
 highlight()
}
window.addEventListener("hashchange",followAnchor)
document.addEventListener("morrow-preference",refresh)
function notify(message){
 clearTimeout(noticeTimer)
 get("notice").textContent=message
 noticeTimer=setTimeout(()=>get("notice").textContent="",2600)
}
async function copy(value){
 try{
  await navigator.clipboard.writeText(value)
  notify(t("Скопировано","Copied")+" · "+value)
 }catch{notify(t("Скопируйте вручную","Copy manually")+" · "+value)}
}
function exportTheme(){
 const sheet=[...document.styleSheets].find(s=>s.href?.endsWith("/shared/tokens.css"))
 const names=[...sheet.cssRules].filter(r=>r.selectorText===":root").flatMap(r=>[...r.style]).filter(key=>key.startsWith("--"))
 const json=JSON.stringify({theme:theme(),storefront:storePalette(),tokens:Object.fromEntries(names.map(k=>[k,colorValue(k)]))},null,2)
 const url=URL.createObjectURL(new Blob([json],{type:"application/json"}))
 const a=document.createElement("a")
 a.href=url
 a.download="morrow-"+theme()+".json"
 a.click()
 setTimeout(()=>URL.revokeObjectURL(url),1000)
}
function review(){
 modal.setAttribute("aria-labelledby","review-title")
 modal.innerHTML='<h2 id="review-title">'+t("Выбранная лицензия","Selected licence")+'</h2><p>Kaspersky Total Security</p>'+pairs([[t("Покупка","Purchase"),offer()],["SKU",sku()],[t("Срок","Term"),t("1 год","1 year")],[t("Диапазон","Endpoints"),"20–24"]])+button("close",t("Закрыть","Close"),"X",true)
 modal.showModal()
}
function setFrame(amount){
 const object=document.querySelector(".motion-object")
 if(!object)return
 object.style.transform='translateX('+(100-amount)+'%)'
 get("frame").value=amount
 get("position").textContent=amount+"%"
}
function replay(){
 animation?.cancel()
 setFrame(100)
 const object=document.querySelector(".motion-object")
 const duration=parseFloat(colorValue("--panel"))
 if(duration)animation=object.animate([{transform:"translateX(100%)"},{transform:"translateX(0)"}],{duration,easing:colorValue("--ease")})
}
document.addEventListener("click",e=>{
 const el=e.target.closest("button,a")
 if(!el)return
 const action=el.dataset.action
 if(el.id==="menu")return menu(!nav.classList.contains("open"))
 if(el.id==="skip"){e.preventDefault();menu(false);main.focus();return}
 if(el.id==="theme")return setTheme(theme()==="dark"?"light":"dark")
 if(el.id==="language")return setLang(lang()==="ru"?"en":"ru")
 if(el.matches('a[href^="#"]'))menu(false)
 if(el.dataset.copy)return void copy(el.dataset.copy)
 if(el.dataset.scene){
  if(state.storeScreen!==el.dataset.scene){state.storeScreen=el.dataset.scene;refresh(["storefront"])}
  return
 }
 if(el.dataset.chatStage){
  if(state.chatStage!==el.dataset.chatStage){
   state.chatStage=el.dataset.chatStage
   const inspector=el.closest(".chat-inspector")
   for(const option of inspector.querySelectorAll("[data-chat-stage]"))option.setAttribute("aria-pressed",String(option===el))
   inspector.querySelector("iframe").src="catalog/chat-specimen.html?stage="+state.chatStage
   if(matchMedia("(max-width:720px)").matches)inspector.querySelector(".chat-workbench").scrollIntoView({block:"nearest"})
  }
  return
 }
 if(action==="tokens")return exportTheme()
 if(action==="review")return review()
 if(action==="close")return modal.close()
 if(action==="copySku")return void copy(sku())
 if(action==="replay")return replay()
 if(action==="logo-replay"){get("motion-logo").src="shared/brand/motion-"+theme()+".svg?play="+Date.now();return}
 if(["new","renewal"].includes(action)){
  if(state.purchase===action)return
  const chapter=el.closest(".chapter")
  changePurchase(action)
  const result=chapter.querySelector(".cover-message, #sku-output")
  if(result&&parseFloat(colorValue("--fast"))>0)result.animate([{opacity:.5},{opacity:1}],{duration:parseFloat(colorValue("--fast")),easing:colorValue("--ease")})
  return
 }
 if(["ready","loading","empty","error","stale","retry"].includes(action)){
  clearTimeout(retryTimer)
  state.status=action==="retry"?"loading":action
  refresh(["states"])
  if(action==="retry")retryTimer=setTimeout(()=>{state.status="ready";refresh(["states"])},650)
 }
})
modal.addEventListener("click",e=>{if(e.target===modal){
 const r=modal.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()
}})
document.addEventListener("keydown",e=>{
 if(e.key!=="Escape")return
 document.querySelector(".hint")?.setAttribute("data-dismissed","true")
 if(nav.classList.contains("open")){menu(false);get("menu").focus()}
})
for(const name of ["focusin","pointerover"]){
 document.addEventListener(name,e=>{
  const hint=e.target.closest(".hint")
  if(hint&&!hint.contains(e.relatedTarget))hint.removeAttribute("data-dismissed")
 })
}
document.addEventListener("input",e=>{
 const el=e.target
 if(el.id==="seats"){state.seats=el.value;el.removeAttribute("aria-invalid");get("form-result").textContent=""}
 if(el.id==="draft"){state.draft=el.value;get("count").textContent=el.value.length+" / 320"}
 if(el.id==="browser-text")state.browserText=el.value
 if(el.id==="frame"){animation?.cancel();setFrame(Number(el.value))}
})
function changePurchase(value){
 state.purchase=value
 refresh(["overview","type","controls","licence"])
 const choice=main.querySelector('input[name="order"][value="'+value+'"]')
 if(choice)choice.checked=true
 get("form-result").textContent=""
}
document.addEventListener("change",e=>{
 if(e.target.name==="order")changePurchase(e.target.value)
 if(e.target.id==="only-diff"){state.onlyDiff=e.target.checked;refresh(["licence"])}
})
document.addEventListener("submit",e=>{
 if(e.target.id!=="request-form")return
 e.preventDefault()
 const seats=get("seats")
 const ok=Number.isInteger(seats.valueAsNumber)&&seats.valueAsNumber>=20&&seats.valueAsNumber<=24
 seats.setAttribute("aria-invalid",String(!ok))
 get("form-result").textContent=ok?t("Подходит артикул ","Matching SKU ")+sku():t("Введите целое число от 20 до 24.","Enter a whole number between 20 and 24.")
 if(!ok)seats.focus()
})
header()
render()
if(location.hash)followAnchor()
else highlight()
