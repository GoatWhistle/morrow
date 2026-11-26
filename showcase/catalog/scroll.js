import {colorValue,icon,panel,t} from "./view.js"
export function scrollIndicators(){
 return '<div class="scroll-readout"><span aria-hidden="true">'+icon("ChevronsUpDown",16)+'</span><span>'+t("Положение","Position")+'</span><code id="scroll-position">X 0% · Y 0%</code><button class="btn" id="scroll-origin" type="button">'+t("В начало таблицы","Back to table start")+'</button></div>'
}
export function scrollPalette(){
 const roles=[["--scroll-track",t("Дорожка","Track")],["--scroll-thumb",t("Бегунок","Thumb")],["--scroll-active",t("Активный бегунок","Active thumb")],["--focus",t("Контур фокуса","Focus ring")],["--selection-bg",t("Выделение","Selection")],["--caret",t("Каретка","Caret")]]
 return panel(t("Цвета системных элементов","Native control colours"),'<div class="scroll-palette">'+roles.map(([token,name])=>'<div><i style="background:var('+token+')"></i><span>'+name+'</span><code>'+colorValue(token)+'</code></div>').join('')+'</div>')
}
document.addEventListener("scroll",event=>{
 const el=event.target
 if(!el.classList?.contains("scrollbox"))return
 const ratio=(offset,range)=>range>0?Math.round(100*offset/range):0
 document.getElementById("scroll-position").textContent="X "+ratio(el.scrollLeft,el.scrollWidth-el.clientWidth)+"% · Y "+ratio(el.scrollTop,el.scrollHeight-el.clientHeight)+"%"
},true)
document.addEventListener("click",event=>{
 if(!event.target.closest("#scroll-origin"))return
 const table=document.querySelector(".scrollbox")
 table.focus({preventScroll:true})
 table.scrollTo({top:0,left:0,behavior:"smooth"})
 if(matchMedia("(prefers-reduced-motion: reduce)").matches)table.scrollTo({top:0,left:0,behavior:"instant"})
})
