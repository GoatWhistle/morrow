const formats = {
  og: {width:1200, height:630},
  square: {width:1080, height:1080},
  portrait: {width:1080, height:1350},
  story: {width:1080, height:1920},
  banner: {width:1600, height:480}
}

const content = {
  ru: {
    ogTitle:"Какую лицензию выбрать?",
    ogText:"Morrow уточняет условия и находит нужную редакцию программы.",
    squareTitle:"Уже есть лицензия?",
    squareText:"От ответа зависит артикул заказа.",
    portraitTitle:"Одна программа. Два артикула.",
    storyTitle:"Нужна защита для 20 компьютеров.",
    buyer:"Покупатель", assistant:"Morrow", buying:"Первая покупка", renewing:"Продление",
    question:"Вы покупаете лицензию впервые или продлеваете действующую?",
    answer:"Продлеваем на год.",
    result:"Артикул для продления", term:"1 год", nodes:"20 узлов",
    audience:"Для компаний", company:"Коммерческая лицензия", brand:"Консультант по выбору ПО",
    bannerTitle:"Помогает выбрать лицензию",
    home:"Условия покупки", closing:"Выбор лицензии", example:"Kaspersky Total Security для бизнеса"
  },
  en: {
    ogTitle:"Which licence fits?",
    ogText:"Morrow asks about your requirements and finds the right software edition.",
    squareTitle:"Already have a licence?",
    squareText:"Your answer changes the order code.",
    portraitTitle:"One product. Two order codes.",
    storyTitle:"We need protection for 20 computers.",
    buyer:"Buyer", assistant:"Morrow", buying:"First purchase", renewing:"Renewal",
    question:"Are you buying your first licence or renewing an existing one?",
    answer:"Renewing for one year.",
    result:"Renewal order code", term:"1 year", nodes:"20 nodes",
    audience:"For businesses", company:"Commercial licence", brand:"Software licensing assistant",
    bannerTitle:"Helps you choose a licence",
    home:"Purchase terms", closing:"Licence selection", example:"Kaspersky Total Security for Business"
  }
}

function wordmark(brand, theme) {
  return '<div class="wordmark" data-fit>'+brand[theme]+'</div>'
}
function end(brand, theme) {
  return '<div class="agent">'+brand['agent-'+theme]+'</div>'
}
function conditions(copy) {
  return '<div class="conditions"><span>'+copy.nodes+'</span><span>'+copy.term+'</span><span>'+copy.audience+'</span></div>'
}
function row(label, value) {
  return '<div class="sku-row"><span>'+label+'</span><strong>'+value+'</strong></div>'
}
function ticket(copy, renew) {
  const code=renew?'KL4869RANFR':'KL4869RANFS'
  return '<div class="ticket '+(renew?'new':'old')+'"><div class="ticket-top">'+copy.example+'</div><div class="ticket-body"><span>'+ (renew?copy.renewing:copy.buying)+'</span><strong>'+code.slice(-2)+'</strong></div><div class="ticket-foot">'+code+'</div></div>'
}
function sheet(copy) {
  return '<div class="stack">'+ticket(copy,false)+ticket(copy,true)+'</div>'
}
function header(brand, copy, tone) {
  return '<div class="mast">'+wordmark(brand,tone)+'<span>'+copy.brand+'</span></div>'
}
function bubble(label, copy, role) {
  return '<div class="speech '+role+'"><strong>'+label+'</strong><p>'+copy+'</p></div>'
}
function artwork(format, language, theme, brand) {
  const c=content[language]
  if(format==='banner'){
    return '<main class="banner '+theme+'">'+wordmark(brand,theme)+'<h1>'+c.bannerTitle+'</h1>'+end(brand,theme)+'</main>'
  }
  if(format==='og'){
    return '<main class="og">'+header(brand,c,'light')+'<section><h1>'+c.ogTitle+'</h1><p class="lead">'+c.ogText+'</p></section>'+sheet(c)+'</main>'
  }
  if(format==='square'){
    return '<main class="square">'+header(brand,c,'accent')+'<h1>'+c.squareTitle+'</h1><p class="lead">'+c.squareText+'</p><div class="order"><div class="order-info"><b>'+c.example+'</b>'+conditions(c)+'</div>'+row(c.buying,'KL4869RANF<i>S</i>')+row(c.renewing,'KL4869RANF<i>R</i>')+'</div></main>'
  }
  if(format==='portrait'){
    return '<main class="portrait">'+header(brand,c,'dark')+'<h1>'+c.portraitTitle+'</h1>'+sheet(c)+conditions(c)+'</main>'
  }
  return '<main class="story">'+header(brand,c,'light')+'<h1>'+c.storyTitle+'</h1><div class="dialogue"><div class="from-agent">'+end(brand,'light')+bubble(c.assistant,c.question,'agent-says')+'</div>'+bubble(c.buyer,c.answer,'buyer-says')+'</div><div class="result"><p>'+c.result+'</p><h2>'+c.example+'</h2><strong>KL4869RANF<i>R</i></strong>'+conditions(c)+'</div></main>'
}

module.exports={formats,artwork}
