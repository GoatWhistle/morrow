import {popular} from "./home-data.js"
const selections=[
 ["security","Kaspersky Endpoint Security for Business Standard","Базовая лицензия","Base licence","Первичная лицензия на год. Число узлов определяет условия покупки.","First purchase for one year. Terms depend on the endpoint count.","KL4863RAKFS"],
 ["office","Microsoft 365 Family","Семейная подписка","Family subscription","Годовая подписка для шести пользователей.","Annual subscription for six users.","6GQ-00084"],
 ["security","CryptoPro CSP 5.0 Annual","Годовая лицензия","Annual licence","КриптоПро CSP 5.0 для одного рабочего места на год.","CryptoPro CSP 5.0 for one workstation for one year."],
 ["office","Microsoft 365 Personal","Персональная подписка","Personal subscription","Электронная подписка на один год для одного пользователя.","Electronic subscription for one user for one year.","QQ2-00004"],
 ["platform","Astra Linux Special Edition 1.8 Orel","Для рабочей станции","Workstation licence","Редакция «Орёл» для рабочей станции x86-64, обновления типа 1 на 12 месяцев.","Orel edition for an x86-64 workstation with 12 months of Type 1 updates.","OS2200X8618DIGSKTWS01-SO12"],
 ["security","CryptoPro CSP 5.0 Perpetual","Бессрочная лицензия","Perpetual licence","КриптоПро CSP 5.0 для одного рабочего места без ограничения срока.","Perpetual CryptoPro CSP 5.0 licence for one workstation."]
]
export const popularProducts=popular.map((p,index)=>{
 const [category,name,ru,en,details,translation,sku]=selections[index]
 const description={ru:details,en:translation}
 return {id:"featured-"+(index+1),category,name:{ru:p.title,en:name},description,vendor:p.vendor,image:p.image,url:p.url,priceSnapshot:p.price,score:p.rating,reviews:parseInt(p.reviews,10),versions:[{id:"licence",label:{ru,en},detail:description,...(sku?{sku}:{})}]}
})
