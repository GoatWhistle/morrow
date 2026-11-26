import {theme} from "../shared/site.js"
import {brand,colorValue,label,link,pairs,panel,t} from "./view.js"
export function markUsage(){
 const tiles=[["favicon.svg",16,"Favicon"],["symbol.svg",32,t("Знак","Symbol")],["agent-"+theme()+".svg",48,t("Чат","Chat")]]
 return '<div class="grid2 extra-spec">'+panel(t("Малые размеры","Small sizes"),'<div class="mark-sizes">'+tiles.map(([file,n,name])=>'<figure><span><img width="'+n+'" height="'+n+'" alt="" src="shared/brand/'+file+'"></span><figcaption>'+name+' · '+n+' px</figcaption></figure>').join('')+'</div>')+
 panel(t("Охранное поле","Clear space"),'<div class="clearspace">'+brand("lockup")+'</div><p>'+t("В шапке оставляем вокруг надписи свободное поле не меньше высоты одного её штриха. На кнопке чата используем отдельный аватар.","In the header, leave at least one stroke height clear around the lettering. The chat launcher uses the standalone avatar.")+'</p>')+'</div>'
}
export function cardAnatomy(){
 return '<div class="grid2 extra-spec">'+panel(t("Отступы на карточке","Card spacing"),'<figure class="measured"><div><img src="demo/data/kaspersky.webp" width="46" height="46" alt=""><span>'+label("Kaspersky")+'<strong>Total Security</strong></span></div><figcaption>20–24 · SKU KL4869RANFR</figcaption></figure>'+pairs([[t("Поле карточки","Card inset"),colorValue("--space-6")],[t("Зазор между знаком и текстом","Logo to text"),colorValue("--space-3")],[t("Радиус","Corner"),colorValue("--radius-card")]]))+
 panel(t("Слои интерфейса","Interface layers"),'<div class="layer-stage"><span>'+t("Полотно","Canvas")+'</span><div>'+t("Карточка","Card")+'<strong>'+t("Открытая панель","Open panel")+'</strong></div></div><p>'+t("В каталоге карточка отделена границей. У раскрытой панели появляется тень, фон затемняется, фокус остаётся внутри диалога.","A border separates the card from the canvas. An open panel adds a shadow and backdrop, and keeps keyboard focus in the dialog.")+'</p>'+link("#overlays",t("Проверить панель","Inspect the panel")) )+'</div>'
}
