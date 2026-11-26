import {theme} from "../shared/site.js"
import {t} from "./copy.js"
import {act,choices,fresh,replyToText} from "./chat-flow.js"
import {icon} from "./product.js"
import {renderPicker,resetPicker,filterPicker} from "./chat-picker.js"
import {currentItem,greeting,message,responseButton,ui} from "./chat-content.js"

const el=id=>document.getElementById(id)
const panel=el("chat")
const log=el("transcript")
const replies=el("replies")
const form=el("compose")
const desktop=matchMedia("(min-width:1100px)")
const draft=document.createElement("textarea")
draft.id="draft"
draft.rows=2
draft.required=true
draft.maxLength=500
el("draft").replaceWith(draft)
const lines=document.createElement("div")
lines.className="chat-lines"
lines.setAttribute("role","log")
lines.setAttribute("aria-live","polite")
log.removeAttribute("aria-live")
log.setAttribute("role","region")
log.append(lines,replies)
const foot=document.createElement("div")
foot.className="chat-footnote"
form.after(foot)
let items=[]
let opener=null
let engaged=false
let started=false
let state=fresh()
const historyKey="morrow-store-conversation"
const visibilityKey="morrow-store-chat-closed"
function read(key){try{return sessionStorage.getItem(key)}catch{return null}}
function write(key,value){try{sessionStorage.setItem(key,value)}catch{}}
try{
 const prior=JSON.parse(read(historyKey))
 if(typeof prior?.draft==="string"&&Array.isArray(prior.history)&&prior.history.length&&typeof prior.step==="string")state=prior
}catch{}
const save=()=>write(historyKey,JSON.stringify(state))
const scrollEnd=()=>requestAnimationFrame(()=>{log.scrollTop=log.scrollHeight})
function syncExpanded(){
 document.body.classList.toggle("chat-open",panel.open)
 for(const id of ["launcher","ask-hero"]){
  const trigger=el(id)
  trigger?.setAttribute("aria-controls","chat")
  trigger?.setAttribute("aria-expanded",String(panel.open))
 }
}
function reveal(explicit){
 if(!panel.open){
  const before=document.activeElement
  desktop.matches?panel.show():panel.showModal()
  syncExpanded()
  if(!explicit&&before===document.body&&panel.contains(document.activeElement))document.activeElement.blur()
  else if(!explicit&&before?.isConnected)before.focus({preventScroll:true})
 }
 if(explicit)el("close-chat").focus({preventScroll:true})
}
function dismiss(remember,restore){
 if(!panel.open)return
 if(remember){write(visibilityKey,"true");engaged=false}
 panel.close()
 syncExpanded()
 if(restore)(opener?.isConnected?opener:el("launcher"))?.focus({preventScroll:true})
}
function labelButton(id,key,glyph){
 const button=el(id)
 button.title=button.ariaLabel=key
 button.innerHTML=icon(glyph)
}
export function renderChat(){
 const welcome=state.step==="start"&&state.history.length===1
 const wasAtEnd=log.scrollHeight-log.clientHeight-log.scrollTop<6
 const focusKey=document.activeElement?.closest("#replies [data-action]")?.dataset.action
 el("chat-title").innerHTML='<img src="../shared/brand/wordmark-'+theme()+'.svg" alt="Morrow">'
 el("chat-status").textContent=ui("status")
 log.setAttribute("aria-label",t("conversation"))
 lines.setAttribute("aria-label",t("conversation"))
 labelButton("close-chat",ui("close"),"close")
 labelButton("reset-chat",t("reset"),"reset")
 el("reset-chat").hidden=welcome&&!state.draft
 labelButton("send",t("send"),"send")
 draft.placeholder=ui("draft")
 el("draft-label").textContent=ui("draft")
 if(draft.value!==state.draft)draft.value=state.draft
 draft.disabled=!items.length
 el("send").disabled=!items.length||!state.draft.trim()
 panel.classList.toggle("chat-welcome",welcome)
 if(welcome)state.history[0].itemGreeting=Boolean(currentItem(items))
 lines.innerHTML=welcome?greeting(items):state.history.map(entry=>message(entry,items)).join("")
 if(state.step==="product"&&items.length)replies.innerHTML=renderPicker(items)
 else{
  resetPicker()
  const options=welcome&&currentItem(items)?["info","price","task"]:choices(state,items)
  replies.innerHTML=items.length?options.map(action=>responseButton(action,items,state.product)).join(""):""
 }
 foot.textContent=ui("data")
 if(focusKey)Array.from(replies.children).find(button=>button.dataset.action===focusKey)?.focus({preventScroll:true})
 if(wasAtEnd&&!welcome)scrollEnd()
 syncExpanded()
}
export function setChatItems(data){
 items=data
 renderChat()
 if(!started&&desktop.matches&&read(visibilityKey)!=="true")reveal(false)
 started=true
}
export function openChat(trigger,id=null){
 opener=trigger
 engaged=true
 write(visibilityKey,"false")
 if(id&&state.product!==id){act(state,items,"product:"+id,{userKey:"product:"+id});save()}
 renderChat()
 reveal(true)
 scrollEnd()
}
desktop.addEventListener("change",()=>{
 const inside=panel.contains(document.activeElement)
 const focused=document.activeElement
 const reopen=desktop.matches?(started&&read(visibilityKey)!=="true"):(panel.open&&engaged)
 dismiss(false,false)
 if(reopen){
  reveal(false)
  if(inside&&focused?.isConnected)focused.focus({preventScroll:true})
 }else if(inside)el("launcher")?.focus({preventScroll:true})
})
window.addEventListener("hashchange",()=>{if(state.step==="start")renderChat()})
el("close-chat").onclick=()=>dismiss(true,true)
panel.addEventListener("cancel",event=>{event.preventDefault();dismiss(true,true)})
panel.addEventListener("keydown",event=>{
 if(event.key==="Escape"&&desktop.matches){event.preventDefault();dismiss(true,true)}
})
panel.addEventListener("click",event=>{
 if(event.target.closest("[data-chat-product]")&&!desktop.matches)dismiss(false,false)
})
el("reset-chat").onclick=()=>{
 state=fresh()
 engaged=true
 save()
 renderChat()
 draft.focus()
}
replies.onclick=event=>{
 const button=event.target.closest("[data-action]")
 if(!button)return
 engaged=true
 if(button.dataset.action==="info"||button.dataset.action==="price")usePageContext()
 act(state,items,button.dataset.action,{userKey:button.dataset.action,ref:state.product})
 save()
 renderChat()
 const nextControl=replies.querySelector("input, button")
 nextControl?.focus({preventScroll:true})
 scrollEnd()
}
replies.oninput=event=>{if(event.target.id==="chat-product-query")filterPicker(event.target,items)}
draft.oninput=()=>{
 engaged=true
 state.draft=draft.value
 el("send").disabled=!state.draft.trim()
 el("reset-chat").hidden=state.history.length===1&&!state.draft
 save()
}
draft.onkeydown=event=>{
 if(event.key==="Enter"&&!event.shiftKey&&!event.isComposing){
  event.preventDefault()
  if(!el("send").disabled)form.requestSubmit()
 }
}
function usePageContext(){
 if(state.step==="start"&&!state.product){
  const context=currentItem(items)
  if(context){
   state.product=context.id
   const edition=new URLSearchParams(location.hash.split("?")[1]).get("edition")
   state.edition=context.versions.find(v=>v.id===edition)?.id
   state.step=state.edition?"done":context.id==="kaspersky"?"scope":context.id==="r7"?"office":"editions"
  }
 }
}
form.onsubmit=event=>{
 event.preventDefault()
 if(!state.draft.trim()||!items.length)return
 engaged=true
 const value=state.draft.trim()
 usePageContext()
 state.draft=""
 replyToText(state,items,value)
 save()
 renderChat()
 draft.focus()
 scrollEnd()
}
