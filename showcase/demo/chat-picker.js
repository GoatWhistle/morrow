import {local,safe,text} from "./copy.js"
const caption={ru:"Название или артикул",en:"Product name or SKU"}
const missing={ru:"Совпадений нет. Попробуйте название производителя.",en:"No matches. Try the publisher name."}
let query=""
function results(items){
 const words=query.toLocaleLowerCase().trim().split(/\s+/)
 const matches=items.filter(p=>{
  const terms=[p.name.ru,p.name.en,p.vendor,...p.versions.map(v=>v.sku)].filter(Boolean).join(" ").toLocaleLowerCase()
  return words.every(word=>terms.includes(word))
 })
 if(!matches.length)return '<p role="status">'+text(missing)+'</p>'
 return matches.map(p=>'<button type="button" data-action="product:'+safe(p.id)+'"><img src="'+safe(p.image)+'" alt=""><span>'+text(p.name)+'</span></button>').join('')
}
export function renderPicker(items){
 return '<div class="chat-picker"><input type="search" id="chat-product-query" aria-controls="chat-products" aria-label="'+safe(local(caption))+'" placeholder="'+safe(local(caption))+'" value="'+safe(query)+'"><div id="chat-products">'+results(items)+'</div></div>'
}
export function resetPicker(){query=""}
export function filterPicker(input,items){
 query=input.value
 document.getElementById("chat-products").innerHTML=results(items)
}
