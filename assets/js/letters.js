Journal.page(({on, interval}) => {
  if (!document.querySelector('#letter-form')) return;
  const box=document.querySelector('#postbox');
  const form=document.querySelector('#letter-form');
  const status=form.querySelector('[role=status]');
  function day(){
    const d=new Date();
    return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  }
  function letters(){
    try{return JSON.parse(localStorage.getItem('postbox:v1')||'[]')}catch{return null}
  }
  function save(list){
    try{localStorage.setItem('postbox:v1',JSON.stringify(list));render();return true}
    catch{status.textContent='浏览器无法保存信件，请先复制留存。';return false}
  }
  let today;
  function render(){
    today=day();
    form.elements.date.min=today;
    const items=letters();
    if(!Array.isArray(items)){
      status.textContent='无法读取本地信箱。';
      form.querySelector('button').disabled=true;
      return;
    }
    box.replaceChildren();
    for(const letter of items.sort((a,b)=>a.date.localeCompare(b.date))){
      const el=document.createElement('article');
      const open=letter.date<=today;
      el.innerHTML='<small></small><h3></h3><button type="button">移除</button>';
      el.querySelector('small').textContent=(open?'可以拆信　':'封存中　')+letter.date+' 开启';
      el.querySelector('h3').textContent=letter.title;
      const remove=el.querySelector('button');
      if(open){
        const body=document.createElement('details');
        body.innerHTML='<summary>拆信</summary><p></p>';
        body.querySelector('p').textContent=letter.body;
        remove.before(body);
      }
      remove.onclick=()=>{
        if(confirm('确定从这个浏览器移除这封信？移除后不能找回。'))save(letters().filter(x=>x.id!==letter.id));
      };
      box.append(el);
    }
  }
  form.onsubmit=e=>{
    e.preventDefault();
    const letter=Object.fromEntries(new FormData(form));
    if(!letter.title.trim()||!letter.body.trim()||letter.date<day()){
      status.textContent='请填好题字和正文，日期请选择今天或以后。';return;
    }
    const items=letters();
    if(!items){status.textContent='无法保存，请先复制内容。';return}
    if(save([...items,{...letter,id:crypto.randomUUID?.()||String(Date.now())}])){
      form.reset();
      status.textContent='已封好。'+letter.date+' 起，回到这里就能拆信。';
    }
  };
  render();
  on(window,'storage',e=>{if(e.key==='postbox:v1'||!e.key)render()});
  on(window,'pageshow',render);
  interval(()=>{if(day()!==today)render()},30000);
});
