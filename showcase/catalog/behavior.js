import {lang,theme} from "../shared/site.js"
import {brand,button,colorValue,link,pairs,panel,t} from "./view.js"
function luminance(hex){
 const channels=hex.slice(1).match(/../g).map(byte=>parseInt(byte,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
 return channels[0]*.2126+channels[1]*.7152+channels[2]*.0722
}
function contrast(a,b){
 const values=[a,b].map(key=>luminance(colorValue(key))).sort((x,y)=>y-x)
 return ((values[0]+.05)/(values[1]+.05)).toFixed(2)
}
export function access(){
 const checks=[[t("Основной текст","Body text"),"--ink","--surface"],[t("Подписи","Captions"),"--muted","--surface"],[t("Действие","Action"),"--on-action","--action"],[t("Выделенный текст","Text selection"),"--selection-ink","--selection-bg"],[t("Полоса прокрутки","Scrollbar"),"--scroll-thumb","--scroll-track"]]
 return '<div class="stack">'+panel(t("Контраст текущей темы","Current theme contrast"),'<div class="contrast-list">'+checks.map(([name,a,b])=>'<div><span class="contrast-chip" style="background:var('+b+');color:var('+a+')">'+(a==="--scroll-thumb"?'<i class="mini-thumb" aria-hidden="true"></i>':"Aa")+'</span><span>'+name+'</span><code>'+contrast(a,b)+' ∶ 1</code></div>').join('')+'</div><p>'+t("Значения вычисляются из текущих CSS-токенов. Смените тему, чтобы проверить другую палитру.","Ratios are calculated from the current CSS tokens. Change the theme to inspect the other palette.")+'</p>')+
 panel(t("Проверка клавиатурой","Keyboard walkthrough"),pairs([["Tab",t("С первой ссылки можно пропустить меню и перейти к содержанию.","The first link skips navigation and focuses the content.")],["Enter",t("Открывает сводку выбранной лицензии.","Opens the selected licence summary.")],["Escape",t("Закрывает сводку и возвращает фокус.","Closes the summary and returns focus.")]])+button("review",t("Проверить сводку","Try summary"),"PanelRightOpen"))+'</div>'
}
export function motion(){
 return '<div class="stack">'+panel(t("Появление панели","Panel entrance"),'<div class="motion-stage"><div class="motion-object">'+brand("agent")+'<strong>'+t("Консультант Morrow","Morrow assistant")+'</strong></div></div><div class="actions">'+button("replay",t("Воспроизвести","Play entrance"),"Play")+'<code>--panel · '+colorValue("--panel")+'</code></div><label class="tick" for="frame">'+t("Положение панели","Panel position")+'</label><input id="frame" class="timeline" type="range" min="0" max="100" value="100"><output for="frame" id="position">100%</output>')+
 panel(t("Сборка фирменного знака","Brand signature"),'<div class="word-sample"><img id="motion-logo" width="300" class="brand-art" src="shared/brand/motion-'+theme()+'.svg" alt="Morrow"></div><div class="actions">'+button("logo-replay",t("Повторить анимацию","Replay animation"),"RotateCw")+link("shared/brand/motion-"+theme()+".svg",t("Открыть SVG","Open SVG"),"Download")+'</div><p>'+t("При системной настройке уменьшенного движения панель и логотип сразу принимают конечное положение.","With reduced motion enabled, the panel and logo appear in their final position.")+'</p>')+'</div>'
}
export function media(){
 return '<div class="grid2">'+panel(t("Превью ссылки","Link preview"),'<a href="./media/#og"><img class="poster" src="../docs/social/morrow-og-'+lang()+'.png" alt="'+t("Карточка Morrow для публикации","Morrow social preview")+'"></a><p>1200 × 630 · PNG</p>'+link("./media/",t("Все форматы","All formats"),"Images"))+
 panel(t("Обложка репозитория","Repository cover"),'<img class="poster" src="../docs/readme/banner.'+theme()+'.png" alt="Morrow"><p>'+t("Для README подготовлены обложки на светлом и тёмном фоне. Галерея содержит картинки для поста, истории и предпросмотра ссылки в двух языках.","The README has light and dark covers. The gallery includes posts, stories and link previews in two languages.")+'</p>'+link("../docs/readme/banner."+theme()+".png",t("Открыть обложку","Open cover"),"Download"))+'</div>'
}
