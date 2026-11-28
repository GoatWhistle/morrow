const fs=require("node:fs")
const path=require("node:path")
const {formats,artwork}=require("./src/campaign.cjs")

const root=path.resolve(__dirname,"../..")
const read=(name,encoding)=>fs.readFileSync(path.join(root,name),encoding)
const brand=Object.fromEntries(
  [["light","lockup-light"],["dark","lockup-dark"],["accent","lockup-accent"],["agent-light","agent-light"],["agent-dark","agent-dark"]]
    .map(([key,file])=>[key,read("showcase/shared/brand/"+file+".svg","utf8")])
)
const style=read("showcase/media/src/artwork.css","utf8")
const manifest=[]
const faces=[]
for(const subset of ["latin","cyrillic"]){
  for(const [family,file] of [["Inter","inter"],["Mono","jetbrains-mono"]]){
    const source=path.join("frontend","node_modules","@fontsource-variable",file,"files",file+"-"+subset+"-wght-normal.woff2")
    const ranges=subset==="latin"?"U+0000-024F,U+2000-206F":"U+0400-052F,U+20BD"
    faces.push('@font-face{font-family:'+family+';font-weight:100 900;src:url(data:font/woff2;base64,'+read(source).toString("base64")+') format("woff2");unicode-range:'+ranges+'}')
  }
}

async function renderBanner(browser,theme){
  const width=880
  const height=200
  const scale=2
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:scale})
  try{
    const image=Buffer.from(brand[theme]).toString("base64")
    await page.setContent(`<!doctype html><style>body{margin:0;height:100vh;display:grid;place-items:center}img{width:480px;height:auto}</style><img alt="Morrow" src="data:image/svg+xml;base64,${image}">`)
    await page.locator("img").evaluate(img=>img.decode())
    const name="docs/readme/banner."+theme+".png"
    await page.screenshot({path:path.join(root,name),omitBackground:true})
    return {format:"banner",theme,width:width*scale,height:height*scale,path:name}
  }finally{await page.close()}
}

async function render(browser,format,lang) {
  const viewport=formats[format]
  const name="docs/social/morrow-"+format+"-"+lang+".png"
  const page=await browser.newPage({viewport,deviceScaleFactor:1})
  try{
    await page.setContent('<!doctype html><html lang="'+lang+'"><head><meta charset="utf-8"><style>'+faces.join("")+style+'</style></head><body>'+artwork(format,lang,brand)+'</body></html>')
    await page.evaluate(()=>document.fonts.ready)
    const exceeds=await page.locator('h1,h2,.mast,.conditions,.ticket,.sku-row,.wordmark,.agent,.speech,.result').evaluateAll(items=>items.filter(el=>{
      const box=el.getBoundingClientRect()
      return box.top<0||box.left<0||box.right>innerWidth+1||box.bottom>innerHeight+1
    }).map(el=>el.className||el.tagName))
    if(exceeds.length)throw Error(name+" exceeds canvas at "+exceeds.join(", "))
    await page.screenshot({path:path.join(root,name)})
    return {format,lang,...viewport,path:name}
  }finally{
    await page.close()
  }
}

async function run(){
  const {chromium}=require(require.resolve("playwright",{paths:[path.join(root,"frontend"),__dirname]}))
  const browser=await chromium.launch()
  fs.mkdirSync(path.join(root,"docs/social"),{recursive:true})
  try{
    for(const format of ["og","square","portrait","story"]){
      manifest.push(...await Promise.all(["ru","en"].map(lang=>render(browser,format,lang))))
    }
    manifest.push(...await Promise.all(["light","dark"].map(theme=>renderBanner(browser,theme))))
    fs.writeFileSync(path.join(root,"docs/social/manifest.json"),JSON.stringify(manifest,null,2)+"\n")
    console.log("Exported "+manifest.length+" Morrow images")
  }finally{
    await browser.close()
  }
}
run().catch(error=>{console.error(error);process.exitCode=1})
