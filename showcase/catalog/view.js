import {lang,theme} from "../shared/site.js"
export const t=(ru,en)=>lang()==="ru"?ru:en
export const esc=value=>String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c])
export const icon=(id,size=20)=>`<svg class="icon" width="${size}" height="${size}" aria-hidden="true"><use href="shared/icons.svg#${id}"></use></svg>`
export function brand(view="lockup",tone=theme()){return `<img class="brand-art" src="shared/brand/${view}-${tone}.svg" alt="Morrow">`}
export function button(action,label,glyph,primary=false){
  return `<button type="button" class="btn ${primary?'primary':''}" data-action="${action}">${glyph?icon(glyph,18):''}${label}</button>`
}
export const link=(href,label,glyph="ArrowUpRight")=>`<a class="btn" href="${href}">${label}${icon(glyph,17)}</a>`
export const label=(text)=>`<span class="caption">${text}</span>`
export function panel(title,body){return `<section class="panel"><h2>${title}</h2>${body}</section>`}
export function pairs(rows){return `<dl class="pairs">${rows.map(([key,val])=>`<div><dt>${key}</dt><dd>${val}</dd></div>`).join('')}</dl>`}
export function segment(name,choices,value){
  return `<div class="segments" role="group" aria-label="${esc(name)}">${choices.map(([id,caption])=>`<button data-action="${id}" aria-pressed="${id===value}">${caption}</button>`).join('')}</div>`
}
export const chapters=[
 ["overview","PanelTop","Обзор","Overview"],
 ["storefront","ShoppingBag","Витрина Softline","Softline storefront"],
 ["conversation","MessageSquare","Диалог","Conversation"],
 ["licence","FileText","Лицензия","Licence"],
 ["identity","Layers","Айдентика","Identity"],
 ["colors","Palette","Цвет","Colour"],
 ["type","Type","Типографика","Typography"],
 ["geometry","Ruler","Геометрия","Geometry"],
 ["icons","Shapes","Иконки","Icons"],
 ["controls","MousePointer2","Управление","Controls"],
 ["forms","SlidersHorizontal","Формы","Forms"],
 ["overlays","PanelRightOpen","Панели и подсказки","Panels and hints"],
 ["browser","ChevronsUpDown","Прокрутка и ввод","Scrolling and input"],
 ["navigation","ListFilter","Навигация и фильтры","Navigation and filters"],
 ["states","Activity","Состояния","States"],
 ["motion","Play","Движение","Motion"],
 ["access","Accessibility","Доступность","Accessibility"],
 ["media","Images","Публикации","Publishing"]
]
export const state={storeScreen:"home",chatStage:"welcome",purchase:"new",status:"ready",seats:20,output:"",sample:"body",density:"regular",motion:"panel",spoken:false,onlyDiff:false}
export const source="https://store.softline.ru/kaspersky/kaspersky-total-security-dlya-biznesa/"
export const sku=()=>state.purchase==="new"?"KL4869RANFS":"KL4869RANFR"
export const offer=()=>state.purchase==="new"?t("Первая покупка","New licence"):t("Продление","Renewal")
export const purchaseControls=()=>segment(t("Тип покупки","Purchase type"),[["new",t("Первая покупка","New licence")],["renewal",t("Продление","Renewal")]],state.purchase)
export const colorValue=name=>getComputedStyle(document.documentElement).getPropertyValue(name).trim()
export const tokens=["--canvas","--surface","--subtle","--ink","--muted","--line","--action","--on-action","--focus","--highlight","--success","--danger","--warning","--brand","--silver","--night","--blush","--space-1","--space-2","--space-3","--space-4","--space-6","--space-8","--radius-control","--radius-card","--radius-sheet","--fast","--panel","--exit","--ease","--font","--mono"]
