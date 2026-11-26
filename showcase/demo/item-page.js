import {lang,theme} from "../shared/site.js"
import {local,safe,text} from "./copy.js"
import {facts} from "./item-facts.js"

const wording=(ru,en)=>lang()==="ru"?ru:en
const get=id=>document.getElementById(id)
let catalog=[],consult,product,selected,view="detail"
function pageName(p){return lang()==="ru"?facts[p.id]?.title||local(p.name):local(p.name)}
function external(p,label,css="",suffix=""){
 return '<a class="'+css+'" href="'+safe(p.url+suffix)+'" rel="noopener noreferrer" target="_blank">'+label+'</a>'
}
function glyph(name,size=16){
 return '<svg role="presentation" aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24"><use href="../shared/icons.svg#'+name+'"></use></svg>'
}
function reviewText(f){
 if(!f.reviews)return wording("Нет отзывов","No reviews")
 const suffix=wording(f.reviews===1?"отзыв":f.reviews<5?"отзыва":"отзывов",f.reviews===1?"review":"reviews")
 return '<span aria-hidden="true" class="item-star">★</span> '+(lang()==="ru"?f.score:f.score.replace(",","."))+' ('+f.reviews+' '+suffix+')'
}
function editions(p){
 return '<div class="item-editions">'+p.versions.map(v=>'<article class="item-edition"'+(v.id===selected?' data-selected="true"':'')+'><div><h3>'+text(v.label)+'</h3><p>'+text(v.detail)+'</p></div>'+(v.sku?'<code>'+safe(v.sku)+'</code>':'')+'</article>').join('')+'</div>'
}
function description(p){
 return '<p>'+text(p.description)+'</p><h2>'+wording("Варианты лицензирования","Licensing options")+'</h2><ul>'+p.versions.map(v=>'<li>'+text(v.label)+'</li>').join('')+'</ul>'+external(p,wording("Подробное описание в Softline Store","Full details at Softline Store")+' ↗')
}
function render(){
 if(!product)return
 const p=product,f=facts[p.id]||p
 const categoryNames={office:wording("Офисные программы","Office software"),platform:wording("Операционные системы","Operating systems"),security:wording("Защита информации","Information security")}
 const cat=categoryNames[p.category]
 const vendor=safe(lang()==="ru"?f.vendor:p.vendor)
 const quote=p.id==="r7"
 const label=wording("Схемы лицензирования","Licensing options")
 const help='<button type="button" class="item-help" data-ask><img src="../shared/brand/agent-'+theme()+'.svg" alt="">'+wording("Поможем с выбором","Help me choose")+'<span aria-hidden="true">›</span></button>'
 const subtitle=p.id==="r7"?wording("Российское офисное ПО (Импортозамещение)","Russian office software"):vendor
 const section=get("product-page")
 section.setAttribute("role","main")
 section.dataset.product=p.id
 section.innerHTML='<nav class="item-crumbs"><a href="#'+p.category+'">'+cat+'</a><span aria-hidden="true">→</span><span>'+subtitle+'</span></nav>'+
 '<div class="item-content"><div class="item-top"><div class="item-product"><div class="item-pic"><img src="'+safe(p.image)+'" alt=""></div><div class="item-summary"><h1 tabindex="-1" id="detail-title">'+safe(pageName(p))+'</h1>'+
 external(p,reviewText(f),"item-rating","#review-list-container")+
 '<div class="item-meta"><span>'+glyph("Info")+wording("Производитель","Manufacturer")+' · '+vendor+'</span><button type="button" data-copy-item>'+glyph("Copy")+wording("Скопировать ссылку","Copy link")+'</button></div>'+
 (f.business?'<p class="item-notice">'+wording("Доступно только юридическим лицам и ИП. Лицензия предназначена для предпринимательской деятельности.","Available to businesses and sole proprietors for commercial use.")+'</p>':'')+'</div></div>'+
 '<aside class="item-purchase"><div>'+(p.priceSnapshot?'<strong class="item-snapshot-price">'+safe(p.priceSnapshot)+'</strong><p>'+wording("Цена в каталоге на 26.11.2026","Catalogue price on 26 Nov 2026")+'</p>':'<p>'+(quote?wording("Цена на этот продукт предоставляется по запросу.","Pricing for this product is available on request."):wording("Условия и стоимость зависят от выбранной лицензии.","Terms and pricing depend on the licence."))+'</p>')+external(p,quote?wording("Запросить цену","Request a quote"):wording("Узнать стоимость","View pricing"),"item-price")+'</div>'+help+'</aside></div>'+
 '<div class="item-tabs"><button data-view="detail" aria-pressed="'+(view==="detail")+'">'+wording("Описание","Description")+'</button><button data-view="compare" aria-pressed="'+(view==="compare")+'">'+label+'</button>'+external(p,wording("Отзывы","Reviews"),"","#review-list-container")+'</div>'+
 '<div class="item-body">'+(view==="detail"?description(p):editions(p))+'</div></div>'
 document.title=pageName(p)+" · Softline Store"
}
function route(focus=true){
 const match=/^#product\/([^?/#]+)(?:\?(.*))?$/.exec(location.hash)
 const section=get("product-page")
 if(!section)return
 delete section.dataset.product
 section.hidden=!match
 if(!match){product=null;get("shop-main").hidden=false;return}
 get("shop-main").hidden=true
 product=catalog.find(p=>p.id===match[1])
 if(!product){
  section.innerHTML='<div class="item-content"><h1>'+wording("Товар не найден","Product not found")+'</h1><a href="#catalog">'+wording("Вернуться в каталог","Back to catalog")+'</a></div>'
  return
 }
 selected=new URLSearchParams(match[2]).get("edition")
 view=product.versions.some(v=>v.id===selected)?"compare":"detail"
 render()
 if(focus){window.scrollTo(0,0);get("detail-title").focus({preventScroll:true})}
}
export function openProductPage(id){
 const hash="#product/"+encodeURIComponent(id)
 if(location.hash===hash)route()
 else location.hash=hash
}
export function connectProductPage(records,openChat){
 catalog=records
 consult=openChat
 route(false)
}
window.addEventListener("hashchange",()=>{if(catalog.length)route()})
document.addEventListener("morrow-preference",render)
document.addEventListener("click",async event=>{
 const button=event.target.closest("#product-page button")
 if(!button||!product)return
 if(button.hasAttribute("data-ask")){consult(button,product.id);return}
 if(button.hasAttribute("data-copy-item")){
  try{await navigator.clipboard.writeText(location.href);button.textContent=wording("Ссылка скопирована","Link copied")}
  catch{button.textContent=location.href}
  return
 }
 if(button.dataset.view){
  view=button.dataset.view
  render()
  get("product-page").querySelector('[data-view="'+view+'"]').focus({preventScroll:true})
 }
})
