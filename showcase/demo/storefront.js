import {lang,theme} from "../shared/site.js"
import {safe,t} from "./copy.js"
import {campaigns,popular} from "./home-data.js"

const label={
 feedback:["Отзыв о сайте","Site feedback"],platform:["Операционные системы","Operating systems"],city:["Москва","Moscow"],catalog:["Каталог","Catalogue"],popular:["Популярные товары","Popular products"],help:["Нужна помощь?","Need help?"],filters:["Фильтры","Filters"],reset:["Сбросить все","Reset all"],vendor:["Производитель","Publisher"],sort:["Показывать сначала","Show first"],prototype:["Демо Morrow для Softline Store","Morrow demo for Softline Store"],notice:["Вы смотрите демо Softline Store с консультантом Morrow. Цены и подборка товаров сохранены 26 ноября 2026 года. Текущие условия доступны в магазине.","This Softline Store demo includes the Morrow assistant. Products and prices were captured on 26 November 2026. Check the store for current terms."],menu:["Меню","Menu"],previous:["Назад","Previous"],next:["Вперёд","Next"],sale:["Реклама","Ad"],saved:["Избранное","Favourites"],home:["Главная","Home"],compare:["Сравнение","Compare"],login:["Войти","Sign in"],cart:["Корзина","Basket"],promo:["Акции","Offers"],office:["Офисные программы","Office software"],security:["Антивирусы для организаций","Business antivirus"],search:["Продукт, производитель или артикул (SKU)","Product, publisher or SKU"],searchSmall:["Поиск","Search"],prices:["Запрос цены","Request pricing"],tenders:["Тендеры","Tenders"],business:["Для юр.лиц","For business"],delivery:["Оплата и доставка","Payment and delivery"],contacts:["Контакты","Contacts"],vendors:["Производители","Publishers"],protection:["Защита информации","Information protection"],computers:["Компьютеры","Computers"],inferit:["Инферит","Inferit"],blog:["Блог","Blog"],ai:["ИИ","AI"],defaultSort:["По рекомендации Softline","Softline recommendations"],items:["Товары","Products"],emptyFav:["В избранном пока нет товаров","No favourite products yet"],favourite:["Сохранить","Save"],remove:["Убрать из избранного","Remove from favourites"]
}
export const word=key=>label[key]?.[lang()==="en"?1:0]??key
const el=id=>document.getElementById(id)
export const official="https://store.softline.ru"
export const glyph=name=>'<svg class="sf-icon" aria-hidden="true"><use href="store-art/interface.svg#'+name+'"/></svg>'
const urls={home:"#home",catalog:"#catalog",saved:"#favorites",office:"#office",security:"#security",promo:"/specials/",vendors:"/vendors/",protection:"/antivirusi-bezopasnost/bezopasnost-zaschita-informatsii/",computers:"/computers/",inferit:"/inferit-tech/",blog:"/blog/",ai:"/ii/",prices:"/writeorder/",tenders:"/tenders/",business:"/b2b/",delivery:"/delivery_info/",contacts:"/contacts/",compare:"/compare/",login:"/user/login/",cart:"/basket/"}
function link(key,icon){
 const href=urls[key]
 return '<a href="'+(href.startsWith("#")?href:official+href)+'">'+(icon?glyph(icon):'')+'<span>'+word(key)+'</span></a>'
}
export function shellLabels(){
 document.querySelectorAll("[data-label]").forEach(n=>n.textContent=word(n.dataset.label))
 document.querySelectorAll("[data-store-icon]").forEach(n=>n.innerHTML=glyph(n.dataset.storeIcon))
 el("utility-links").innerHTML='<a href="https://softline.ru/">Softline.ru</a>'+["prices","tenders","business","delivery","contacts"].map(k=>link(k)).join("")
 const topics=link("promo","fire")+["vendors","office","security","protection","computers","inferit","blog","ai"].map(k=>link(k)).join("")
 el("topics").innerHTML=topics
 el("services").innerHTML=[["compare","chart"],["login","store-user"],["saved","heart"],["cart","store-cart"]].map(([k,i])=>link(k,i)).join("")
 el("mobile-topics").innerHTML='<a class="phone" href="tel:88002000860">8 (800) 200-08-60</a>'+["prices","inferit","blog"].map(k=>link(k)).join("")
 el("mobile-bar").innerHTML=[["home","home"],["catalog","store-catalog"],["cart","store-cart"],["promo","fire"],["login","store-user"]].map(([k,i])=>link(k,i)).join("")
 el("mobile-links").innerHTML=link("catalog")+topics+link("saved")+link("contacts")
 el("mobile-menu").setAttribute("aria-label",word("menu"))
 el("search-submit").setAttribute("aria-label",word("searchSmall"))
 el("query").placeholder=word("search");el("query").setAttribute("aria-label",word("search"))
 el("vendor-search").placeholder=word("searchSmall");el("vendor-search").setAttribute("aria-label",word("vendor"))
 document.querySelectorAll(".round").forEach(b=>b.setAttribute("aria-label",word(b.classList.contains("prev")?"previous":"next")))
 document.querySelectorAll("[data-brand]").forEach(n=>n.src="../shared/brand/"+n.dataset.brand+"-"+theme()+".svg")
 document.querySelector(".system-link").textContent=t("system")
}
let slide=0
let favourites=[]
try{const stored=JSON.parse(localStorage.getItem("morrow-softline-favourites"));if(Array.isArray(stored))favourites=stored}catch{}
export const isSaved=id=>favourites.includes(id)
export function heart(id){
 return '<button class="sf-save" type="button" data-save="'+safe(id)+'" aria-label="'+word(isSaved(id)?"remove":"favourite")+'" aria-pressed="'+isSaved(id)+'">'+glyph("heart")+'</button>'
}
export function toggleSaved(id){
 favourites=isSaved(id)?favourites.filter(x=>x!==id):[...favourites,id]
 try{localStorage.setItem("morrow-softline-favourites",JSON.stringify(favourites))}catch{}
}
const titles=["Kaspersky Endpoint Security for Business Standard, one-year base licence per endpoint","Microsoft 365 Family, 6GQ-00084, one year for six users","CryptoPro CSP 5.0, annual workstation licence","Microsoft 365 Personal, one year for one user","Astra Linux Special Edition 1.8, Orel, workstation licence","CryptoPro CSP 5.0, perpetual single-workstation licence"]
function popularCard(p,index){
 const name=lang()==="ru"?p.title:titles[index]
 return '<article class="popular-card">'+heart("featured-"+(index+1))+'<a class="popular-link" href="#product/featured-'+(index+1)+'"><img src="'+p.image+'" alt=""><span class="sf-vendor">'+safe(p.vendor)+'</span><span class="sf-item-name">'+safe(name)+'</span></a><div class="sf-rating">'+safe(p.rating||"")+' <span>★</span> <a href="'+p.url+'#reviews">'+(lang()==="en"?parseInt(p.reviews,10)+" reviews":safe(p.reviews||""))+'</a></div><div class="sf-price">'+safe(p.price||"")+'</div></article>'
}
function drawBanners(){
 el("campaign-pair").innerHTML=campaigns.map((_,offset)=>{
  const p=campaigns[(slide+offset)%campaigns.length]
  return '<div class="campaign"><a href="'+p.url+'"><img src="'+p.image+'" alt="'+safe(p.title)+'" width="574" height="300"></a><details class="ad-info"><summary>'+word("sale")+'</summary><span>'+safe(p.advertiser)+'<br>ERID: '+safe(p.token)+'</span></details></div>'
 }).join("")
}
export function homeContent(){
 drawBanners()
 el("popular-row").innerHTML=popular.map(popularCard).join("")
}
el("mobile-menu").onclick=()=>{const n=el("mobile-links");n.hidden=!n.hidden;el("mobile-menu").setAttribute("aria-expanded",String(!n.hidden))}
el("mobile-links").onclick=()=>{el("mobile-links").hidden=true;el("mobile-menu").setAttribute("aria-expanded","false")}
document.querySelector(".campaigns").onclick=e=>{const b=e.target.closest("[data-shift]");if(b){slide=(slide+Number(b.dataset.shift)+campaigns.length)%campaigns.length;drawBanners()}}
document.querySelector(".popular-section").onclick=e=>{const b=e.target.closest("[data-popular]");if(b){const row=el("popular-row"),end=row.scrollWidth-row.clientWidth;const d=Number(b.dataset.popular);row.scrollTo({left:d>0&&row.scrollLeft>=end-1?0:d<0&&row.scrollLeft<=1?end:row.scrollLeft+d*row.clientWidth,behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"instant":"smooth"})}}
try{el("store-note").hidden=sessionStorage.getItem("morrow-store-note")==="read"}catch{}
el("acknowledge").onclick=()=>{el("store-note").hidden=true;try{sessionStorage.setItem("morrow-store-note","read")}catch{}}

new ResizeObserver(()=>requestAnimationFrame(()=>document.body.style.setProperty("--store-note-height",el("store-note").offsetHeight+"px"))).observe(el("store-note"))
