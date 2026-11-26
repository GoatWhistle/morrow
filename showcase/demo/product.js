import {local,safe,t,text} from "./copy.js"

export const icon=name=>'<svg aria-hidden="true" class="icon"><use href="icons.svg#'+name+'"/></svg>'
export function source(product){
  const href=new URL(product.url)
  if(href.protocol!=="https:")return ""
  return '<a class="source" href="'+safe(href.href)+'" target="_blank" rel="noopener noreferrer">'+t("source")+icon("external")+'</a>'
}
const productName=p=>text(p.name)
export function card(p){
  const id=safe(p.id)
  return '<article class="card"><button class="cover" type="button" data-detail="'+id+'" aria-label="'+safe(t("open")+' '+local(p.name))+'"><img src="'+safe(p.image)+'" alt="" loading="lazy"></button><div class="card-copy"><p class="vendor">'+safe(p.vendor)+'</p><h3><button type="button" data-detail="'+id+'">'+productName(p)+'</button></h3><p class="card-description">'+text(p.description)+'</p><button class="choose" type="button" data-detail="'+id+'">'+t("choose")+icon("chevron")+'</button></div></article>'
}
