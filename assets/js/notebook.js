Journal.page(({on}) => {
  if (!document.querySelector('.quote-tools,#catalog')) return;
  const $=s=>document.querySelector(s);
  function tell(message){
    const status=$('.site-notice');
    status.textContent=message;
    clearTimeout(tell.timer);
    tell.timer=setTimeout(()=>status.textContent='',3600);
  }
  function download(blob,name){
    const link=document.createElement('a');
    link.href=URL.createObjectURL(blob);
    link.download=name;
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }
  async function picture({title,art},quote){
    const image=new Image();
    image.src=art==='riverbend'?'/assets/images/riverbend.svg':'/assets/editions/'+art+'.svg';
    try{await image.decode()}catch{tell('插画未能加载，请稍后再试。');return}
    const canvas=document.createElement('canvas');
    const ctx=canvas.getContext('2d');
    const font='44px SimSun, serif';
    ctx.font=font;
    const lines=[];
    let line='';
    for(const c of quote){
      if(c==='\n'||ctx.measureText(line+c).width>840){lines.push(line);line=''}
      if(c!=='\n') line+=c;
    }
    if(line) lines.push(line);
    canvas.width=1080;
    canvas.height=610+lines.length*82;
    ctx.fillStyle=art==='tape'?'#e1e9de':'#fbf2df';
    ctx.fillRect(0,0,1080,canvas.height);
    ctx.drawImage(image,390,48,300,art==='riverbend'?172:250);
    ctx.fillStyle='#bd4c33';ctx.font='128px Georgia';ctx.fillText('“',96,342);
    ctx.fillStyle='#193741';ctx.font=font;
    lines.forEach((s,i)=>ctx.fillText(s,120,400+i*82));
    ctx.fillRect(120,canvas.height-166,840,2);
    ctx.font='30px SimSun, serif';ctx.fillText(title,120,canvas.height-90,580);
    ctx.font='italic bold 34px Georgia';ctx.fillText('WasteLeser',738,canvas.height-90);
    canvas.toBlob(blob=>blob?download(blob,'WasteLeser-摘录.png'):tell('图片生成失败'));
  }
  function clips(){
    try {const values=JSON.parse(Shelf.get('clips'));return Array.isArray(values)?values:[]}catch{return []}
  }
  const tools=$('.quote-tools');
  if(tools){
    const text=$('#prose,#post-content');
    const book={url:$('[data-entry]').dataset.entry,title:$('h1').textContent,art:$('.afterword').dataset.art};
    let selected;
    on(document,'selectionchange',()=>{
      const sel=getSelection();
      if(!sel.rangeCount || sel.isCollapsed || !text.contains(sel.anchorNode) || !text.contains(sel.focusNode)){
        tools.hidden=true;return;
      }
      const node=sel.getRangeAt(0).startContainer;
      const start=node.nodeType===1?node:node.parentElement;
      selected={url:book.url,anchor:start.closest('[id]')?.id||'',text:sel.toString().trim()};
      tools.hidden=!selected.text;
    });
    tools.onmousedown=e=>e.preventDefault();
    tools.onclick=e=>{
      if(!e.target.matches('button')) return;
      if(!e.target.matches('[data-dismiss]')){
        if(selected.text.length>360){tell('请选取 360 字以内的片段。');return}
        if(e.target.matches('[data-card]')) picture(book,selected.text);
        else {
          const values=clips();
          if(values.some(c=>c.url===selected.url&&c.text===selected.text))tell('已经收藏过这段文字。');
          else if(Shelf.put('clips',JSON.stringify([selected,...values]))) tell('已存入「归档 · 摘录与备份」。');
          else tell('浏览器无法保存，请先检查可用空间。');
        }
      }
      tools.hidden=true;
      getSelection().removeAllRanges();
    };
    return;
  }
  const catalog=JSON.parse($('#catalog').textContent);
  const books=new Map(catalog.map(b=>[b.url,b]));
  const list=$('#clippings');
  function render(){
    list.replaceChildren();
    for(const clip of clips()){
      const book=books.get(clip.url);
      const entry=document.createElement('article');
      entry.innerHTML='<blockquote></blockquote><a></a><button>生成图片</button><button>移除</button>';
      entry.firstChild.textContent=clip.text;
      const link=entry.querySelector('a');
      link.textContent=book?.title||'文章已移动';
      if(book) link.href=book.url+'#'+encodeURIComponent(clip.anchor);
      const [card,remove]=entry.querySelectorAll('button');
      card.onclick=()=>picture(book||{title:'WasteLeser',art:'paper'},clip.text);
      remove.onclick=()=>{
        if(!confirm('从本浏览器移除这条摘录？'))return;
        if(Shelf.put('clips',JSON.stringify(clips().filter(c=>c.url!==clip.url||c.text!==clip.text))))render();
        else tell('无法保存改动。');
      };
      list.append(entry);
    }
    if(!list.children.length)list.textContent='还没有摘录。';
  }
  render();
  on(window,'storage',render);
  $('#backup').onclick=()=>{
    const entries=catalog.map(({url})=>({url,saved:Shelf.get('saved:'+url)==='1',position:Shelf.position(url)}));
    const data={version:1,entries,clips:clips()};
    download(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),'WasteLeser-阅读备份.json');
  };
  $('#upload').onclick=()=>$('#import-file').click();
  $('#import-file').onchange=async e=>{
    const file=e.target.files[0];
    e.target.value='';
    if(!file) return;
    try{
      if(file.size>5000000) throw Error();
      const data=JSON.parse(await file.text());
      if(data.version!==1||!Array.isArray(data.clips)||!Array.isArray(data.entries))throw Error();
      const values=clips(), writes=new Map();
      for(const c of data.clips){
        if(!books.has(c.url)||typeof c.text!=='string'||!c.text.trim()||c.text.length>360||typeof c.anchor!=='string'||c.anchor.length>250) throw Error();
        if(!values.some(v=>v.url===c.url&&v.text===c.text))values.push({url:c.url,text:c.text,anchor:c.anchor});
      }
      for(const {url,saved,position:mark} of data.entries){
        if(!books.has(url)||typeof saved!=='boolean'||!Number.isFinite(mark.ratio)||mark.ratio<0||mark.ratio>=1)throw Error();
        if(saved)writes.set('saved:'+url,'1');
        if(!mark.ratio)continue;
        const {ratio,anchor='',offset=0,time=0,chapter=''}=mark;
        if(typeof anchor!=='string'||typeof chapter!=='string'||!Number.isFinite(offset)||!Number.isFinite(time)||time<0||anchor.length>250||chapter.length>500)throw Error();
        const prior=Shelf.position(url);
        if(!prior.ratio || time>prior.time)writes.set('progress:'+url,JSON.stringify({ratio,anchor,offset,time,chapter}));
      }
      writes.set('clips',JSON.stringify(values));
      for(const [key,value] of writes){
        if(!Shelf.put(key,value)){tell('浏览器空间不足，部分数据未导入。');render();return}
      }
      render();tell('已合并阅读备份。');
    }catch{tell('文件无效，或含本站没有的文章。请使用本站导出的备份。')}
  };
});
