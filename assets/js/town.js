(() => {
  const calendar = new Intl.DateTimeFormat('sv-SE', {
    timeZone:'Asia/Shanghai', year:'numeric', month:'2-digit', day:'2-digit'
  });
  const seasons = {
    spring:'山坡上的第一棵树开花了。',
    summer:'草丛里亮起了萤火。',
    autumn:'红叶顺着河水往下游漂。',
    winter:'雪先落在了屋顶上。',
    off:'沿着河岸，去镇上走一走。'
  };
  const selects = [...document.querySelectorAll('[data-season-choice]')];
  const art = [...document.querySelectorAll('img[src*="/assets/images/riverbend.svg"]')];
  const map = document.querySelector('.town');
  const memory = document.getElementById('anniversary');
  const books = memory ? JSON.parse(document.getElementById('library').textContent) : [];
  const key = 'town:season';
  function preference(){
    try {return localStorage.getItem(key) || 'auto'} catch {return 'auto'}
  }
  function showSeason(choice, date){
    if (!Object.hasOwn(seasons,choice)) choice='auto';
    selects.forEach(el=>{el.value=choice});
    const month=Number(date.slice(5,7));
    const season=choice==='auto'?['winter','spring','summer','autumn'][Math.floor(month%12/3)]:choice;
    if (map) map.style.setProperty('--map-art','url("/assets/images/town.svg'+(season==='off'?'':'#'+season)+'")');
    const caption=document.querySelector('[data-season-caption]');
    if(caption) caption.textContent=seasons[season];
    art.forEach(img=>{
      const night=img.classList.contains('at-night');
      const hash=season==='off'?(night?'night':''):season+(night?'-night':'');
      const src=img.getAttribute('src').split('#')[0]+(hash?'#'+hash:'');
      if(img.getAttribute('src')!==src)img.src=src;
    });
  }
  function anniversary(date){
    if (!memory) return;
    const matches=books.filter(book=>book.date<date && book.date.slice(5)===date.slice(5));
    const list=memory.querySelector('ul');
    list.replaceChildren();
    memory.hidden=!matches.length;
    memory.querySelector('span').textContent=Number(date.slice(5,7))+' 月 '+Number(date.slice(-2))+' 日';
    for (const book of matches){
      const li=document.createElement('li');
      const link=document.createElement('a');
      link.href=book.url;
      const year=document.createElement('time');
      year.dateTime=book.date;
      year.textContent=book.date.slice(0,4);
      link.append(year,book.title);
      li.append(link);
      list.append(li);
    }
  }
  let date,choice=preference();
  function update(){
    date=calendar.format(new Date());
    showSeason(choice,date);
    anniversary(date);
  }
  function set(value){
    choice=value;
    try{localStorage.setItem(key,value)}catch{}
    update();
  }
  selects.forEach(el=>el.addEventListener('change',()=>set(el.value)));
  document.addEventListener('seasonreset',()=>set('auto'));
  addEventListener('storage',e=>{if(!e.key||e.key===key){choice=preference();update()}});
  addEventListener('pageshow',e=>{if(e.persisted){choice=preference();update()}});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)update()});
  if(art.length||map||memory)setInterval(()=>{
    if(!document.hidden && date!==calendar.format(new Date()))update();
  },60000);
  update();
})();
