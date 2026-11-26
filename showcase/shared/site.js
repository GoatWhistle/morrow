const systemTheme = matchMedia("(prefers-color-scheme:dark)")
function saved(key) {
  try {return localStorage.getItem("morrow-" + key)} catch {return null}
}
const root = document.documentElement
let manualTheme = saved("theme")
root.lang = saved("lang") === "en" ? "en" : "ru"
root.dataset.theme = ["dark","light"].includes(manualTheme) ? manualTheme : systemTheme.matches ? "dark" : "light"
export const lang = () => root.lang
export const theme = () => root.dataset.theme
function notify() {
  document.dispatchEvent(new CustomEvent("morrow-preference",{detail:{lang:lang(),theme:theme()}}))
}
function persist(key,value) {
  try {localStorage.setItem("morrow-"+key,value)} catch {}
}
export function setLang(value) {
  if(!["ru","en"].includes(value))return
  root.lang=value
  persist("lang",value)
  notify()
}
export function setTheme(value) {
  if(!["light","dark"].includes(value))return
  manualTheme=value
  root.dataset.theme=value
  persist("theme",value)
  notify()
}
systemTheme.addEventListener("change",event=>{
  if(["light","dark"].includes(manualTheme))return
  root.dataset.theme=event.matches?"dark":"light"
  notify()
})
window.addEventListener("pageshow",event=>{
  if(!event.persisted)return
  root.lang=saved("lang")==="en"?"en":"ru"
  manualTheme=saved("theme")
  root.dataset.theme=["dark","light"].includes(manualTheme)?manualTheme:systemTheme.matches?"dark":"light"
  notify()
})
