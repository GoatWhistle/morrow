import {lang,theme,setLang,setTheme} from "../shared/site.js"

const words={
  ru:{
    title:"Материалы для публикаций",system:"Дизайн-система",market:"Демо",formats:"Формат публикации",
    og:"Превью ссылки",square:"Квадратный пост",portrait:"Вертикальный пост",story:"История",
    themeLight:"Светлая тема",themeDark:"Тёмная тема",download:"Скачать PNG",original:"Открыть оригинал",
    covers:"Обложки README",manifest:"Список файлов (JSON)",light:"Светлая обложка",dark:"Тёмная обложка",
    notice:"Обложка на русском языке", language:"Switch to English",nav:"Навигация"
  },
  en:{
    title:"Publication assets",system:"Design system",market:"Demo",formats:"Publication format",
    og:"Link preview",square:"Square post",portrait:"Portrait post",story:"Story",
    themeLight:"Light theme",themeDark:"Dark theme",download:"Download PNG",original:"Open original",
    covers:"README covers",manifest:"Asset list (JSON)",light:"Light cover",dark:"Dark cover",
    notice:"Russian-language cover",language:"Переключить на русский",nav:"Navigation"
  }
}
const formats=[["og",1200,630],["square",1080,1080],["portrait",1080,1350],["story",1080,1920]]
const byId=id=>document.getElementById(id)
const source=(format,locale)=>"../../docs/social/morrow-"+format+"-"+locale+".png"
const selected=()=>formats.find(([id])=>id===(location.hash.slice(1)))?.[0] || "og"

function makeFormats(){
  for(const [id,width,height] of formats){
    const button=document.createElement("button")
    button.type="button"
    button.className="format"
    button.dataset.format=id
    const thumbnail=document.createElement("img")
    thumbnail.alt=""
    const label=document.createElement("span")
    const title=document.createElement("b")
    const dimensions=document.createElement("small")
    dimensions.textContent=width+" × "+height
    label.append(title,dimensions)
    button.append(thumbnail,label)
    button.onclick=()=>{
      history.replaceState(null,"","#"+id)
      refresh()
    }
    byId("formats").append(button)
  }
}
function banners(copy){
  const result=[]
  for(const variant of ["light","dark"]){
    const figure=document.createElement("figure")
    const img=document.createElement("img")
    img.src="../../docs/readme/banner."+variant+".png"
    img.alt=copy[variant]+" · "+copy.notice
    img.width=1600
    img.height=480
    const caption=document.createElement("figcaption")
    const description=document.createElement("span")
    description.textContent=copy[variant]+(lang()==="en"?" (RU)":"")
    const download=document.createElement("a")
    download.href=img.src
    download.download=""
    download.textContent=copy.download
    caption.append(description,download)
    figure.append(img,caption)
    result.push(figure)
  }
  byId("banners").replaceChildren(...result)
}
function refresh(){
  const locale=lang()
  const copy=words[locale]
  const current=selected()
  const src=source(current,locale)
  byId("brand").src="../shared/brand/lockup-"+theme()+".svg"
  byId("preview").src=src
  byId("preview").alt=copy[current]+" — Morrow"
  byId("download").href=src
  byId("original").href=src
  byId("language").textContent=locale==="ru"?"EN":"RU"
  byId("language").setAttribute("aria-label",copy.language)
  byId("theme").textContent=theme()==="dark"?copy.themeLight:copy.themeDark
  byId("format-title").textContent=copy.formats
  document.querySelector("nav").setAttribute("aria-label",copy.nav)
  document.title=copy.title+" | Morrow"
  for(const id of ["title","system","market","download","original","covers","manifest"])byId(id).textContent=copy[id]
  for(const button of document.querySelectorAll(".format")){
    const id=button.dataset.format
    button.setAttribute("aria-pressed",String(current===id))
    button.querySelector("b").textContent=copy[id]
    button.querySelector("img").src=source(id,locale)
  }
  banners(copy)
}
byId("language").onclick=()=>setLang(lang()==="ru"?"en":"ru")
byId("theme").onclick=()=>setTheme(theme()==="dark"?"light":"dark")
window.addEventListener("hashchange",refresh)
document.addEventListener("morrow-preference",refresh)
makeFormats()
refresh()
