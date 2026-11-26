import {lang,setLang,setTheme,theme} from "../shared/site.js"
import {local,safe,t} from "./copy.js"
import {card,icon} from "./product.js"
import {openChat,renderChat,setChatItems} from "./chat.js"
import {connectProductPage,openProductPage} from "./item-page.js"
import {popularProducts} from "./popular-items.js"
import {heart,homeContent,isSaved,shellLabels,toggleSaved,word} from "./storefront.js"

const el=id=>document.getElementById(id)
const state={items:[],load:"loading",category:"all",query:"",sort:"recommended",vendors:new Set()}
const routeName=()=>location.hash.slice(1)
const isProduct=()=>routeName().startsWith("product/")
const categoryName=()=>["office","security","platform"].includes(state.category)?word(state.category):routeName()==="favorites"?word("saved"):t("catalog")
function filters(){
 const items=state.items
 el("categories").innerHTML=["all",...new Set(items.map(p=>p.category))].map(key=>{
  const count=items.filter(p=>key==="all"||key===p.category).length
  return '<button type="button" data-cat="'+safe(key)+'" aria-pressed="'+(key===state.category)+'">'+(key==="all"?t("all"):word(key))+' <small>'+count+'</small></button>'
 }).join("")
 const query=el("vendor-search").value.toLocaleLowerCase().trim()
 el("vendors").innerHTML=[...new Set(items.map(p=>p.vendor))].filter(v=>v.toLocaleLowerCase().includes(query)).map(v=>'<label><input type="checkbox" data-vendor="'+safe(v)+'" '+(state.vendors.has(v)?'checked':'')+'>'+safe(v)+'</label>').join("")
}
function visible(){
 const query=state.query.toLocaleLowerCase().trim()
 return state.items.filter(p=>{
  if(routeName()==="favorites"&&!isSaved(p.id))return false
  if(state.category!=="all"&&state.category!==p.category)return false
  if(state.vendors.size&&!state.vendors.has(p.vendor))return false
  const terms=[p.name.ru,p.name.en,p.vendor,...p.versions.flatMap(v=>[v.sku,v.label.ru,v.label.en])].filter(Boolean).join(" ").toLocaleLowerCase()
  return query.split(/\s+/).every(term=>terms.includes(term))
 }).sort((a,b)=>state.sort==="az"?local(a.name).localeCompare(local(b.name),lang()):0)
}
function drawShelf(){
 const valid=state.load==="ready"
 el("launcher").disabled=el("ask-hero").disabled=!valid
 el("sort").disabled=el("query").disabled=!valid
 if(!valid){
  el("count").textContent=""
  el("products").innerHTML=state.load==="error"?'<div class="blank"><strong>'+t("unable")+'</strong><button type="button" data-retry>'+t("retry")+'</button></div>':'<div class="blank" role="status">'+t("loading")+'</div>'
  return
 }
 const list=visible()

 const content=list.map(p=>card(p).replace('<article class="card">','<article class="card">'+heart(p.id))).join("")
 el("count").textContent=t("products")+' · '+list.length
 el("products").innerHTML=content||'<div class="blank"><strong>'+(routeName()==="favorites"?word("emptyFav"):t("empty"))+'</strong><button type="button" data-clear>'+t("clear")+'</button></div>'
}
function headings(){
 el("catalog-title").textContent=categoryName()
 el("crumb-cat").textContent=categoryName()
}
function render(){
 const focused=document.activeElement?.id
 shellLabels();homeContent()
 document.querySelector(".skip").textContent=t("skip")
 el("language").textContent=lang()==="ru"?"EN":"RU";el("language").setAttribute("aria-label",t("language"))
 el("theme").innerHTML=icon(theme()==="dark"?"sun":"moon");el("theme").setAttribute("aria-label",t("theme"))
 el("sort").innerHTML='<option value="recommended">'+word("defaultSort")+'</option><option value="az">'+t("az")+'</option>'
 el("sort").value=state.sort;el("sort").setAttribute("aria-label",t("sort"));el("launcher").setAttribute("aria-label",t("startChat"))
 headings();filters();drawShelf();renderChat()
 if(focused&&document.activeElement===document.body)el(focused)?.focus({preventScroll:true})
}
async function load(){
 state.load="loading";drawShelf()
 try{
  const response=await fetch("./data/catalog.json")
  if(!response.ok)throw Error(String(response.status))
  const records=await response.json()
  if(!Array.isArray(records)||!records.length)throw Error("Invalid catalog")
  state.items=[...records,...popularProducts];state.load="ready";setChatItems(state.items);connectProductPage(state.items,openChat);render()
 }catch{state.load="error";filters();drawShelf()}
}
function reset(){
 state.query=el("query").value="";state.vendors.clear();el("vendor-search").value=""
}
function route(){
 if(isProduct())return
 const name=routeName()
 if(name!=="catalog")reset()
 el("shop-main").hidden=false;el("product-page").hidden=true
 el("store-home").hidden=Boolean(name&&name!=="home")
 state.category=["office","security","platform"].includes(name)?name:"all"
 headings();filters();drawShelf()
 document.title=(el("store-home").hidden?categoryName():"Softline Store")+" · Morrow"
 document.querySelectorAll("#mobile-bar a").forEach(a=>{a.removeAttribute("aria-current");if(a.hash===(el("store-home").hidden?"#catalog":"#home"))a.setAttribute("aria-current","page")})
 window.scrollTo(0,0)
}
function showCatalog(){if(routeName()!=="catalog")location.hash="catalog";else drawShelf()}
el("language").onclick=()=>setLang(lang()==="en"?"ru":"en")
el("theme").onclick=()=>setTheme(theme()==="dark"?"light":"dark")
document.addEventListener("morrow-preference",render)
el("query").oninput=e=>{state.query=e.target.value;state.category="all";state.vendors.clear();showCatalog()}
el("search-form").onsubmit=e=>{e.preventDefault();showCatalog();el("catalog-title").scrollIntoView({block:"nearest"})}
el("sort").onchange=e=>{state.sort=e.target.value;drawShelf()}
el("vendor-search").oninput=filters
el("vendors").onchange=e=>{const v=e.target.dataset.vendor;if(v){if(e.target.checked)state.vendors.add(v);else state.vendors.delete(v);drawShelf()}}
el("categories").onclick=e=>{const b=e.target.closest("[data-cat]");if(b){reset();location.hash=b.dataset.cat==="all"?"catalog":b.dataset.cat;route()}}
el("shop-shell").addEventListener("click",e=>{
 const save=e.target.closest("[data-save]")
 if(save){const id=save.dataset.save;toggleSaved(id);const next=document.createElement("template");next.innerHTML=heart(id);const btn=next.content.firstElementChild;save.replaceWith(btn);btn.focus({preventScroll:true});if(routeName()==="favorites")drawShelf();return}
 if(e.target.closest("[data-retry]")){load();return}
 if(e.target.closest("[data-clear],[data-reset]")){reset();showCatalog();route();return}
 const detail=e.target.closest("[data-detail]")
 if(detail)openProductPage(detail.dataset.detail,detail)
})
el("launcher").onclick=e=>openChat(e.currentTarget)
el("ask-hero").onclick=e=>openChat(e.currentTarget)
let narrowFilters
new ResizeObserver(([entry])=>{
 const narrow=entry.contentRect.width<=800
 if(narrow===narrowFilters)return
 narrowFilters=narrow
 requestAnimationFrame(()=>{document.querySelector(".filters details").open=!narrowFilters})
}).observe(el("shop-shell"))
window.addEventListener("hashchange",route)
render();route();load()
