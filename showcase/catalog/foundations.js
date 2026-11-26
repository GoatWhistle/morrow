import {theme} from "../shared/site.js"
import {paletteExamples} from "./product-surfaces.js"
import {brand,button,colorValue,icon,label,link,pairs,panel,sku,t} from "./view.js"
export function identity(){
  return `<div class="stack"><div class="brandwall">${brand("lockup","accent")}</div><div class="grid2">${panel(t("Надпись","Lettering"),`<div class="word-sample">${brand("wordmark")}</div><p>${t("Цвет поднимается по последнему штриху w. Для шапки, презентации и публикаций используется один векторный оригинал.","Colour follows the final upstroke of the w. Headers, slides and social assets share the same vector outlines.")}</p>${link("shared/brand/lockup-"+theme()+".svg",t("Открыть SVG","Open SVG"),"Download")}`)}
  ${panel(t("Аватар консультанта","Assistant avatar"),`<div class="scale-icons">${[24,32,56,96].map(n=>`<figure><img width="${n}" height="${n}" src="shared/brand/agent-${theme()}.svg" alt="Morrow"><figcaption>${n} px</figcaption></figure>`).join('')}</div>${link("shared/brand/agent-"+theme()+".svg",t("Открыть иконку","Open icon"),"Download")}`)}</div></div>`
}
const roles=[
 ["--canvas","Полотно","Canvas"],["--surface","Карточка","Card"],["--subtle","Подложка","Inset"],["--ink","Основной текст","Primary text"],["--muted","Подпись","Secondary text"],["--line","Граница","Border"],["--action","Действие","Action"],["--on-action","Текст кнопки","Button text"],["--focus","Фокус","Focus"],["--highlight","Выбор","Selection"],["--success","Подтверждение","Success"],["--danger","Ошибка","Error"],["--warning","Предупреждение","Warning"],["--brand","Бордовый","Burgundy"],["--silver","Сгиб","Fold"]
]
export function colors(){
  return `<div class="stack">${paletteExamples()}<div class="actions">${link("shared/tokens.css",t("Открыть CSS","Open CSS"),"Download")}${button("tokens",t("Скачать JSON текущей темы","Download theme JSON"),"Download")}</div><div class="swatches">${roles.map(([key,ru,en])=>`<button class="swatch" data-copy="${colorValue(key)}" aria-label="${t('Скопировать','Copy')} ${colorValue(key)}"><i style="background:var(${key})"></i><strong>${t(ru,en)}</strong><code>${key}</code><small>${colorValue(key)}</small></button>`).join('')}</div></div>`
}
export function type(){
 const samples=[["display","Заголовок раздела","Section title"],["title","Название продукта","Product title"],["body","Ответ агента","Assistant reply"],["input","Поле сообщения","Message field"],["sku","Артикул","SKU"]]
 const examples={display:t("Выбор лицензии","Licence selection"),title:t("Офисные программы","Office software"),body:t("Вы продлеваете подписку или покупаете лицензию впервые?","Are you renewing a subscription or buying a new licence?"),input:t("Напишите сообщение…","Write a message…"),sku:sku()}
 return `<div class="stack">${panel("Inter",`<div class="typelines">${samples.map(([key,ru,en])=>`<div>${label(t(ru,en))}<span class="type-${key}">${examples[key]}</span></div>`).join('')}</div>`)}${panel(t("Состав текста","Text composition"),pairs([[t("Текст ответа","Reply text"),t("14 px / 21 px","14 px / 21 px")],[t("Ввод сообщения","Message input"),"16 px / 1.4"],[t("Длинные артикулы","Long identifiers"),t("Моноширинно, перенос внутри значения","Monospace, wrap inside the value")]]))}</div>`
}
export function geometry(){
 return `<div class="grid2">${panel(t("Шкала отступов","Spacing scale"),`<div class="rulers">${[1,2,3,4,6,8].map(k=>`<div><code>--space-${k}</code><i style="width:var(--space-${k})"></i><span>${colorValue("--space-"+k)}</span></div>`).join('')}</div>`)}
 ${panel(t("Границы объекта","Object boundaries"),`<div class="shapes">${['control','card','sheet'].map(k=>`<div style="border-radius:var(--radius-${k})"><code>${colorValue('--radius-'+k)}</code></div>`).join('')}</div>${pairs([[t("Контрол","Control"),t("Управляет одним значением","Controls one value")],[t("Карточка","Card"),t("Объединяет условия лицензии","Groups licence terms")],[t("Панель","Panel"),t("Содержит самостоятельный диалог","Contains a conversation")]])}`)}</div>`
}
export function icons(){
 return panel(t("Действия и объекты","Actions and objects"),`<div class="glyphs">${[["Search","Поиск","Search"],["ListFilter","Фильтр","Filter"],["MessageSquare","Сообщение","Message"],["ExternalLink","Источник","Source"],["FileText","Лицензия","Licence"],["Copy","Копировать","Copy"],["Check","Выбрано","Selected"],["CircleAlert","Ошибка","Error"],["RotateCw","Повторить","Retry"],["Download","Скачать","Download"],["PanelRightOpen","Панель","Panel"],["X","Закрыть","Close"]].map(([id,ru,en])=>`<div>${icon(id,26)}<span>${t(ru,en)}</span></div>`).join('')}</div>${link("shared/icons.svg",t("SVG-спрайт","SVG sprite"),"Download")}`)
}
