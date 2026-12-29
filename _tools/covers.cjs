// From the repository root, run node _tools/covers.cjs with Playwright and Edge.
const fs=require('node:fs')
const {chromium}=require('playwright')
const dir='assets/editions/'
fs.mkdirSync(dir,{recursive:true})
const covers={
 player:['随笔','《天使》的下一首','2000s    /    随身听','#f3d9b7','#5c3333','#b44731',
  `<path d="M248 285 Q480 412 442 203 T365 76 Q290 21 256 84" fill="none" stroke="#975f49" stroke-width="5"/>
  <g transform="rotate(-12 220 210)" stroke-width="4" stroke="#563536"><rect x="95" y="49" width="211" height="321" rx="33" fill="#844239"/>
  <rect x="86" y="40" width="211" height="321" rx="33" fill="#fff3d4"/>
  <rect x="108" y="65" width="168" height="113" rx="8" fill="#abc2a6"/>
  <path d="M128 138H255 M128 153H219" stroke-width="6"/><path d="M130 88V118L155 103Z" fill="#563536"/>
  <text x="169" y="111" font-family="monospace" font-size="24" stroke="none" fill="#563536">01:28</text>
  <circle cx="191" cy="266" r="64" fill="#da6849"/><circle cx="191" cy="266" r="26" fill="#fff3d4"/>
  <path d="M185 255V277L203 266Z" fill="#563536"/><path d="M179 223H203M179 309H203"/></g>
  <g transform="rotate(18 380 135)" fill="#fff3d4" stroke="#563536" stroke-width="4"><rect x="360" y="102" width="23" height="74" rx="9"/><ellipse cx="379" cy="97" rx="36" ry="25"/><ellipse cx="401" cy="96" rx="11" ry="21" fill="#bc563b"/></g>`],
 tape:['日志','降噪','大学的第一个学期','#e1e9de','#183f45','#a73c26',
 `<path d="M63 226C-50 7 367 -20 413 120S310 400 169 309 361 195 442 354" stroke="#274448" stroke-width="5" fill="none"/>
 <g transform="rotate(-11 240 203)" stroke="#26464a" stroke-width="5">
 <rect x="49" y="90" width="382" height="247" rx="23" fill="#355354"/>
 <rect x="41" y="81" width="382" height="247" rx="23" fill="#729491"/>
 <rect x="62" y="104" width="340" height="155" rx="11" fill="#fff2cd"/>
 <path stroke="#b8422c" d="M64 146H400M64 159H400"/>
 <rect x="92" y="173" width="280" height="72" rx="35" fill="#233e46"/>
 <path d="M188 197H276V221H188Z" fill="#bb976e"/>
 <g fill="#f3e6ba">${[135,329].map(x=>'<circle cx="'+x+'" cy="209" r="26"/><circle cx="'+x+'" cy="209" r="10" fill="#8f624e"/>').join('')}</g>
 <path d="M127 326L142 280H323L340 326Z" fill="#abc1ae"/><path d="M172 304h18m84 0h18"/></g>`],
 terminal:['笔记','第一周学习记录','Hello World   /   Go','#1e3940','#fff0c8','#f7a16d',
 `<g transform="translate(43 22)" stroke="#132c34" stroke-width="6">
 <rect x="43" y="22" width="318" height="268" rx="20" fill="#b9a988"/><rect x="20" y="10" width="318" height="268" rx="20" fill="#e1d7af"/>
 <rect x="47" y="35" width="260" height="177" rx="30" fill="#173136"/>
 <path d="M78 80L104 103L78 126M121 126H179" stroke="#bae896" stroke-width="10" fill="none"/>
 <path d="M63 237h44m116 0h74"/><path d="M20 284H350L385 345H-13Z" fill="#e1d7af"/><path stroke-dasharray="14 5" d="M33 302H340M25 317H350"/><path d="M122 331h110"/></g>`],
 paper:['笔记','博客使用说明','上传日志和随笔','#efe4cc','#273d46','#a2432f',
 `<g stroke="#294753" stroke-width="5" stroke-linejoin="round"><path fill="#fff7df" d="M80 55h292v290H80z"/>
 <path d="M116 117h215m-215 42h180m-180 42h189m-189 42h138" stroke="#bcad96"/>
 <path fill="#c95535" d="M33 225l191 43 219-92-78 147H119Z"/><path fill="#ed9464" d="M119 323L217 215 365 323Z"/></g>`],
 riverbend:['小说','第八大奇迹','河湾镇纪事','#f8f2de','#193741','#a23f29',null]
}
;(async()=>{
 const b=await chromium.launch({channel:'msedge'})
 try{
 const p=await b.newPage({viewport:{width:1200,height:630}})
 for(const [id,[type,title,subtitle,bg,ink,accent,art]] of Object.entries(covers)){
  const svg=art?'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 400">'+art+'</svg>':fs.readFileSync('assets/images/riverbend.svg','utf8')
  if(art)fs.writeFileSync(dir+id+'.svg',svg+'\n')
  await p.setContent(`<style>body{margin:0;background:${bg};color:${ink};font:28px Georgia,SimSun;box-sizing:border-box;padding:56px 70px;height:630px;border:18px solid ${accent}28}main{margin-top:110px;color:${accent};letter-spacing:6px;font-size:23px}h1{font-size:62px;letter-spacing:1px;margin:26px 0}img{position:absolute;width:${art?490:590}px;top:50%;transform:translateY(-50%);right:42px}footer{position:absolute;bottom:64px;letter-spacing:4px;font-size:21px}</style><b><i>WasteLeser</i></b><main>选读　/　${type}</main><h1>${title}</h1>${subtitle}<img src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}"><footer>二〇二六　·　河湾镇</footer>`)
  await p.screenshot({path:dir+id+'.png'})
 }
 }finally{await b.close()}
})()
