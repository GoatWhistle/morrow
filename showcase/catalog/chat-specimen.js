import {theme} from "../shared/site.js"
import {act,choices,fresh,replyToText} from "../demo/chat-flow.js"
import {greeting,message,responseButton,ui} from "../demo/chat-content.js"
import {renderPicker,resetPicker,filterPicker} from "../demo/chat-picker.js"
import {popularProducts} from "../demo/popular-items.js"
import {icon} from "../demo/product.js"
import {t} from "../demo/copy.js"
const get=id=>document.getElementById(id)
const stage=new URLSearchParams(location.search).get("stage")
const snapshot=window.frameElement?.dataset.snapshot
let data=[],state=snapshot?JSON.parse(snapshot):fresh()
window.snapshotConsultation=()=>state
function select(key){act(state,data,key,{userKey:key,ref:state.product})}
function render(showResult=false){
 const welcome=state.history.length===1&&state.step==="start"
 get("chat").classList.toggle("chat-welcome",welcome)
 get("restart").hidden=welcome&&!state.draft
 get("messages").innerHTML=welcome?greeting(data):state.history.map(e=>message(e,data)).join("")
 if(state.step==="product")get("replies").innerHTML=renderPicker(data)
 else{
  resetPicker()
  get("replies").innerHTML=choices(state,data).map(key=>responseButton(key,data,state.product)).join("")
 }
 get("draft").value=state.draft
 get("send").disabled=!state.draft.trim()
 requestAnimationFrame(()=>{
  const log=get("transcript")
  const result=showResult&&log.querySelector(".agent-line:last-child .recommendation")
  if(result)log.scrollTop+=result.getBoundingClientRect().top-log.getBoundingClientRect().top-8
  else log.scrollTop=welcome?0:log.scrollHeight
 })
}
get("chat-title").innerHTML='<img src="../shared/brand/wordmark-'+theme()+'.svg" alt="Morrow">'
get("chat-status").textContent=ui("status")
get("transcript").ariaLabel=t("conversation")
get("restart").innerHTML=icon("reset")
get("restart").ariaLabel=t("reset")
get("send").innerHTML=icon("send")
get("send").ariaLabel=t("send")
get("draft").ariaLabel=get("draft").placeholder=ui("draft")
document.querySelector(".chat-footnote").textContent=ui("data")
try{
 const response=await fetch("./data/catalog.json")
 if(!response.ok)throw Error(String(response.status))
 data=[...await response.json(),...popularProducts]
 get("draft").disabled=false
 if(!snapshot&&(stage==="question"||stage==="result")){
  select("known");select("product:kaspersky");select("confirm")
  if(stage==="result")select("renewal")
 }
 render(stage==="result")
}catch{
 get("messages").textContent=t("unable")
 get("draft").disabled=true
 get("restart").hidden=false
 get("restart").ariaLabel=t("retry")
}
get("restart").onclick=()=>{if(!data.length){location.reload();return}state=fresh();render();get("draft").focus()}
get("replies").onclick=e=>{
 const button=e.target.closest("[data-action]")
 if(!button)return
 select(button.dataset.action)
 render()
 get("replies").querySelector("button,input")?.focus({preventScroll:true})
}
get("replies").oninput=e=>{if(e.target.id==="chat-product-query")filterPicker(e.target,data)}
get("draft").oninput=e=>{state.draft=e.target.value;get("send").disabled=!state.draft.trim();get("restart").hidden=state.history.length===1&&!state.draft}
get("draft").onkeydown=e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing){e.preventDefault();get("compose").requestSubmit()}}
get("compose").onsubmit=e=>{
 e.preventDefault()
 if(!state.draft.trim())return
 replyToText(state,data,state.draft.trim())
 state.draft=""
 render()
 get("draft").focus()
}
