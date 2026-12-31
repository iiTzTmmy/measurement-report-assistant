'use strict';
const $=id=>document.getElementById(id), V=k=>$(k).value.trim(), media={}, names={}, fields=[], slots=[];
const labels=['','','','样品照片','尺寸图纸','设备照片 · 中','设备照片 · 左','设备照片 · 右','测量界面与光谱','工装照片','结果 A 截图','结果 B 截图','视频封面','测试视频 · MP4'];
const tabs=[
 ['报告信息','可导入完整 11 页镜片样例，或手动填写。图片支持选择、拖放和聚焦后粘贴。',[['title','报告标题',24,1],['author','姓名及职务',18],['date','报告日期',22],['number','报告编号',20,1],['need','测量需求',90,3],['spec','尺寸标准',54,3],3,4]],
 ['设备与工装','选择本地图片，生成时按原比例放入图框。',[['device','控制器与探头',28,1],6,5,7,8,9,['setup','工装说明',100,4]]],
 ...['A','B'].map((k,i)=>['测量结果 '+k,'可同时添加截图和 Excel 数据。每页重复表头，最多 14 行数据、16 列，导出为图片。',[['name'+k,'测量项目',15,1],['data'+k,'测量数据 · 请在首行标明单位',100000,9],10+i]]),
 ['视频与结论','视频和封面均可选。请根据实测结果自行填写结论。',[13,12,['summary','测试结论',320,8]]]
];
let active=0;
function show(n){
 active=n;tabs.forEach((_,i)=>{$('tab'+i).hidden=i!==n;$('nav'+i).classList.toggle('active',i===n)});
 $('next').hidden=n===4;$('nav'+n).scrollIntoView({block:'nearest',inline:'nearest'});window.scrollTo(0,0)
}
function attach(k,file,name){
 const img=$('preview'+k);if(img.src)URL.revokeObjectURL(img.src);img.removeAttribute('src');
 img.hidden=!file||k===13;if(!img.hidden)img.src=URL.createObjectURL(file);
 $('hint'+k).textContent=file?name:'＋ 选择文件';$('clear'+k).hidden=!file;
 media[k]=file;names[k]=name;$('file'+k).value='';
}
tabs.forEach(([title,tip,items],i)=>{
 $('menu').insertAdjacentHTML('beforeend','<button id=nav'+i+'>0'+(i+1)+'　'+title+'</button>');
 $('nav'+i).onclick=()=>show(i);
 const box=document.createElement('div');box.id='tab'+i;
 box.innerHTML='<h2>'+title+'</h2><p>'+tip+'</p><section></section>';$('pages').append(box);
 for(const item of items){
 const node=document.createElement('div');box.lastChild.append(node);
 if(typeof item==='number'){
 const k=item;slots.push(k);node.className='asset';
 node.innerHTML='<label>'+labels[k]+'<input id=file'+k+' type=file hidden accept="'+(k===13?'video/mp4':'image/png,image/jpeg,image/webp,image/bmp')+'"><br><img hidden id=preview'+k+'><span id=hint'+k+'>＋ 选择文件</span></label><button hidden id=clear'+k+'>移除</button>';
 $('file'+k).onchange=e=>{const f=e.target.files[0];if(f){attach(k,f,f.name);plan()}};$('clear'+k).onclick=()=>(attach(k,null,''),plan());
 }else{
 const [k,label,max,rows]=item;fields.push(k);if(rows===1||rows>=8)node.className='full';
 node.innerHTML='<label>'+label+(rows>1?'<textarea wrap=off rows='+rows+' id='+k+' maxlength='+max+'></textarea>':'<input id='+k+' maxlength='+max+'>')+'</label>';
 if(rows>1&&!k.startsWith('data'))$(k).wrap='soft';
 }
 }
});
$('menu').insertAdjacentHTML('beforeend','<small>镜片测厚模板<br>保留产品介绍与公司封底<br><br>草稿包含所选素材，请妥善保管。关闭前请先保存。</small>');
$('title').value='镜片测厚应用测试报告';$('date').value=new Date().toLocaleDateString('zh-CN',{dateStyle:'long'});$('nameA').value='中心厚度';$('nameB').value='边缘厚度';
show(0);$('next').onclick=()=>show(active+1);
function download(blob,ext){
 const el=document.createElement('a');el.href=URL.createObjectURL(blob);el.download=V('title').replace(/[\\/:*?"<>|]/g,'_')+'_'+Date.now()+ext;el.click();setTimeout(()=>URL.revokeObjectURL(el.href),60000)
}
function job(fn){return async e=>{
 const el=e.target;el.disabled=true;$('statusText').textContent='正在处理…';
 try{$('statusText').textContent=await fn(e)}catch(err){$('statusText').textContent='操作失败';alert(err.message)}finally{el.disabled=false}
}}
$('saveDraft').onclick=job(async()=>{
 const z=new JSZip();z.file('draft.json',JSON.stringify({options:toggles(),text:Object.fromEntries(fields.map(k=>[k,$(k).value])),names}));
 for(const k of slots)if(media[k])z.file('asset'+k,media[k]);
 download(await z.generateAsync({type:'blob'}),'.mreport');return '已生成网页草稿'
});
$('openDraft').onchange=job(async e=>{
 const file=e.target.files[0];e.target.value='';const z=await JSZip.loadAsync(file);
 if(!z.file('draft.json'))throw Error('请选择网页版保存的草稿。');
 const d=JSON.parse(await z.file('draft.json').async('string')),assets={};
 for(const k of slots)if(z.file('asset'+k))assets[k]=await z.file('asset'+k).async('blob');
 restore(d,assets);return '已打开草稿'
});
function table(text){
 const rows=text.split(/\r?\n/).map(s=>s.split('\t')),cols=Math.max(...rows.map(r=>r.length));
 if(rows.length>15||cols>16)throw Error('每页最多 15 行、16 列，请拆分数据或使用截图。');
 const c=document.createElement('canvas');c.width=1800;c.height=950;const g=c.getContext('2d');
 const h=Math.min(106,930/rows.length);g.textAlign='center';g.textBaseline='middle';
 for(let size=36;size>=18;size-=2){
 g.font=size+'px Microsoft YaHei, sans-serif';
 const widths=Array.from({length:cols},(_,j)=>Math.max(...rows.map(r=>g.measureText(r[j]||'').width))+24);
 const extra=(1790-widths.reduce((a,b)=>a+b))/cols;if(extra<0)continue;
 rows.forEach((row,i)=>{let x=5;const y=(950-h*rows.length)/2+i*h;
 widths.forEach((n,j)=>{const w=n+extra;g.fillStyle=i?(i%2?'#e7f3f8':'#f6f9fc'):'#163e68';g.fillRect(x,y,w-2,h-2);
 g.fillStyle=i?'#142f4a':'white';g.fillText(row[j]||'',x+w/2,y+h/2);x+=w})});return c
 }throw Error('表格太宽，请缩短表头或使用截图。')
}
async function picture(k,text){
 if(text)return table(text);
 const src=await createImageBitmap(media[k]),c=document.createElement('canvas'),s=Math.min(1,3500/Math.max(src.width,src.height));
 c.width=Math.max(1,Math.round(src.width*s));c.height=Math.max(1,Math.round(src.height*s));c.getContext('2d').drawImage(src,0,0,c.width,c.height);src.close();return c
}

const all=(el,tag)=>Array.from(el.getElementsByTagName(tag)),one=(el,tag)=>all(el,tag)[0];
function put(doc,i,val,sz){
 const par=all(doc,'a:p')[i],ns=par.namespaceURI,make=t=>doc.createElementNS(ns,'a:'+t);
 const fmt=one(par,'a:rPr')?.cloneNode(true)||make('rPr');
 if(sz)fmt.setAttribute('sz',sz);
 const pp=one(par,'a:pPr');par.replaceChildren();if(pp)par.append(pp);
 val.split('\n').forEach((line,j)=>{if(j)par.append(make('br'));const run=make('r'),t=make('t');t.textContent=line;run.append(fmt.cloneNode(true),t);par.append(run)})
}
async function build(){
 if(!V('title'))throw Error('请填写报告标题。');
 if(media[12]&&!media[13])throw Error('请添加 MP4 或移除视频封面。');
 if(media[13]&&!/\.mp4$/i.test(names[13]))throw Error('请选择 MP4 视频。');
 if(V('summary').split('\n').reduce((n,l)=>n+Math.max(1,Math.ceil(l.length/43)),0)>11)throw Error('请将结论精简至 11 行以内。');
 for(const [j,key] of ['A','B'].entries())if((V('data'+key)||media[10+j])&&!V('name'+key))throw Error('请填写测量项目 '+key);
 const zip=await JSZip.loadAsync(templateBase64,{base64:true});
 const read=async n=>new DOMParser().parseFromString(await zip.file(n).async('string'),'application/xml');
 const write=(n,d)=>zip.file(n,new XMLSerializer().serializeToString(d));
 const P='ppt/presentation.xml',R='ppt/_rels/presentation.xml.rels',C='[Content_Types].xml',deck=await read(P),links=await read(R),types=await read(C),ids=all(deck,'p:sldId');
 let sec=0,sub=0,extra=11;
 const use=[false,true,V('need')||V('spec')||media[3]||media[4],V('device')||media[5]||media[6]||media[7],media[8],media[9]||V('setup'),media[10]||V('dataA'),media[11]||V('dataB'),media[13],V('summary')||$('keepSummary').checked];
 for(let i=1;i<=9;i++){
 const N='ppt/slides/slide'+i+'.xml',L='ppt/slides/_rels/slide'+i+'.xml.rels';
 if(!use[i]){
 const id=ids[i-1];all(links,'Relationship').find(e=>e.getAttribute('Id')===id.getAttribute('r:id')).remove();id.remove();
 for(const n of [N,L,'ppt/notesSlides/notesSlide'+i+'.xml','ppt/notesSlides/_rels/notesSlide'+i+'.xml.rels']){
 zip.remove(n);all(types,'Override').filter(e=>e.getAttribute('PartName')==='/'+n).forEach(e=>e.remove())}continue}
 const result=i===6?'A':i===7?'B':null;
 const parts=result?chunks(result):[''];
 if(result&&media[i+4])parts.unshift('');
 let anchor=ids[i-1];
 for(const [pageIndex,part] of parts.entries()){
 let dest=N,relDest=L;
 const d=await read(N),rels=await read(L),set=(j,s,z)=>put(d,j,s,z);
 if(pageIndex){
 const num=++extra,rid='rIdResult'+num;
 dest='ppt/slides/slide'+num+'.xml';relDest='ppt/slides/_rels/slide'+num+'.xml.rels';
 const copy=anchor.cloneNode(true);copy.setAttribute('id',String(1000+num));copy.setAttributeNS(anchor.lookupNamespaceURI('r'),'r:id',rid);
 anchor.after(copy);anchor=copy;
 const link=all(links,'Relationship').find(el=>el.getAttribute('Target')==='slides/slide'+i+'.xml').cloneNode(true);
 link.setAttribute('Id',rid);link.setAttribute('Target','slides/slide'+num+'.xml');links.documentElement.append(link);
 const type=all(types,'Override').find(el=>el.getAttribute('PartName')==='/'+N).cloneNode(true);
 type.setAttribute('PartName','/'+dest);types.documentElement.append(type);
 all(rels,'Relationship').filter(el=>el.getAttribute('Type').endsWith('/notesSlide')).forEach(el=>el.remove());
 }
 if(i===1){set(2,V('title'),Math.min(6000,Math.floor(86000/V('title').length)));set(4,V('author'),1500);set(5,V('date'),1400);set(7,V('number')?'报告编号：'+V('number'):'',1400)}
 if(i===2){set(0,++sec+'. 测量需求与样品');set(1,V('need').replace(/\n/g,' '),1450);set(2,V('spec').replace(/\n/g,' '),1450)}
 if(i===3){set(0,++sec+'. 控制器与探头选择');set(1,V('device'),Math.min(1600,Math.floor(27800/Math.max(1,V('device').length))))}
 if(i>=4&&i<=8){
 if(!sub)sec++;set(0,sec+'. 测试配置与测量结果');
 const title=['测量界面与原始光谱','工装搭建',V('nameA')+'测试结果',V('nameB')+'测试结果','测试视频'][i-4]+(parts.length>1?(part?' · 数据':' · 截图'):'');
 set(1,sec+'.'+(++sub)+'  '+title,Math.min(2000,Math.floor(35000/(title.length+4))));
 if(i===5){if(media[9]&&$('annotate').checked){
 ['probe','sample','platform'].forEach((k,j)=>set(4+j,V(k)||['探头工装','待测样品','平台'][j],1450))
 }else{all(d,'p:cxnSp').forEach(e=>e.remove());all(d,'p:sp').slice(3).forEach(e=>e.remove())}set(2,V('setup').replace(/\n/g,' '),1550)}
 }
 if(i===9){set(0,++sec+'. 测试结论');set(1,V('summary')||' ',1600)}
 if(i>1)for(const pic of all(d,'p:pic')){
 const rid=one(pic,'a:blip').getAttribute('r:embed'),link=all(rels,'Relationship').find(e=>e.getAttribute('Id')===rid);
 let path='ppt/'+link.getAttribute('Target').slice(3);const k=Number(path.match(/\d+/)[0]);
 if(pageIndex){path='ppt/media/result'+extra+'.png';link.setAttribute('Target','../'+path.slice(4))}
 const text=result?part:k===12&&!media[k]?'▶  点击播放测试视频':'';
 if(!media[k]&&!text){pic.remove();link.remove();continue}
 const canvas=await picture(k,text),xf=one(pic,'a:xfrm'),ext=one(xf,'a:ext'),off=one(xf,'a:off');
 const s=Math.min(ext.getAttribute('cx')/canvas.width,ext.getAttribute('cy')/canvas.height);
 for(const axis of ['x','y']){
 const len=Math.max(1,Math.round((axis==='x'?canvas.width:canvas.height)*s));
 off.setAttribute(axis,Math.round(+off.getAttribute(axis)+(ext.getAttribute('c'+axis)-len)/2));ext.setAttribute('c'+axis,len)}
 one(pic,'p:cNvPr').setAttribute('descr',labels[k]);
 zip.file(path,await new Promise(resolve=>canvas.toBlob(resolve,k===3?'image/jpeg':'image/png',.94)))
 }
 write(dest,d);write(relDest,rels)
 }
 }
 if(media[13])zip.file('ppt/media/media1.mp4',media[13]);
 write(P,deck);write(R,links);write(C,types);
 const app=await read('docProps/app.xml');one(app,'Slides').textContent=all(deck,'p:sldId').length;write('docProps/app.xml',app);
 const core=await read('docProps/core.xml');
 for(const e of core.documentElement.children)e.textContent=({creator:V('author'),lastModifiedBy:V('author'),title:V('title'),created:new Date().toISOString(),modified:new Date().toISOString(),revision:'1'})[e.localName]||'';
 write('docProps/core.xml',core);
 return zip.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.presentationml.presentation'})
}
$('generate').onclick=job(async()=>{download(await build(),'.pptx');return '已生成报告，请查看下载记录'});


const options=['annotate','keepSummary'];
function toggles(){
 return Object.fromEntries(options.map(k=>[k,$(k).checked]));
}
function plan(){
 const pages=['报告封面'];
 if(V('need')||V('spec')||media[3]||media[4])pages.push('测量需求与样品');
 if(V('device')||media[5]||media[6]||media[7])pages.push('控制器与探头');
 if(media[8])pages.push('测量界面与光谱');
 if(media[9]||V('setup'))pages.push('工装搭建');
 for(const [j,k] of ['A','B'].entries()){
 const name=V('name'+k)||'结果 '+k;
 if(media[j+10])pages.push(name+' · 截图');
 chunks(k).forEach((_,i)=>pages.push(name+' · 数据 '+(i+1)));
 }
 if(media[13])pages.push('测试视频');
 if(V('summary')||$('keepSummary').checked)pages.push('测试结论');
 pages.push('产品介绍','公司封底');
 $('outline').replaceChildren(...pages.map(s=>{const li=document.createElement('li');li.textContent=s;return li}));
 $('total').textContent='报告目录 · '+pages.length+' 页';
 $('callouts').hidden=!$('annotate').checked;
}
function chunks(k){
 const t=V('data'+k);if(!t)return [];
 const [head,...rows]=t.split(/\r?\n/),parts=[];
 for(let j=0;j<Math.max(1,rows.length);j+=14)parts.push([head,...rows.slice(j,j+14)].join('\n'));
 return parts;
}
function restore(d,assets){
 if(!d.text||!d.names)throw Error('草稿格式不完整');
 for(const k of fields)$(k).value=d.text[k]??$(k).defaultValue;
 for(const k of options)$(k).checked=!!d.options?.[k];
 for(const k of slots)attach(k,assets[k],d.names[k]||'');
 show(0);plan()
}
async function importLens(file){
 const z=await JSZip.loadAsync(file);
 const doc=async path=>{
 const part=z.file(path);if(!part)throw Error('仅支持与镜片样例相同布局的完整 11 页 PPTX。');
 const d=new DOMParser().parseFromString(await part.async('string'),'application/xml');
 if(one(d,'parsererror'))throw Error('无法读取演示文稿。');return d
 };
 const deck=await doc('ppt/presentation.xml');
 if(all(deck,'p:sldId').length!==11)throw Error('请选用完整 11 页镜片模板。编辑已生成的报告请打开网页草稿。');
 const lines={},assets={},names={};
 for(let i=1;i<=9;i++){
 const d=await doc('ppt/slides/slide'+i+'.xml');
 lines[i]=all(d,'a:p').map(p=>all(p,'a:t').map(e=>e.textContent).join('').trim());
 if(i===1)continue;
 const rels=all(await doc('ppt/slides/_rels/slide'+i+'.xml.rels'),'Relationship');
 const slotsByPage={2:[3,4],3:[5,6,7],4:[8],5:[9],6:[10],7:[11],8:[12]};
 const photos=all(d,'p:pic');
 if(photos.length!==(slotsByPage[i]?.length||0))throw Error('第 '+i+' 页图片布局与样例不同，请手动添加素材。');
 async function readMedia(k,rel){
 const path=rel?.getAttribute('Target')||'';
 if(!/^\.\.\/media\/[^/]+\.(png|jpe?g|bmp|webp|mp4)$/i.test(path))throw Error('第 '+i+' 页的媒体格式不支持。');
 const part=z.file('ppt/'+path.slice(3));if(!part)throw Error('缺少内嵌素材');
 names[k]=path.split('/').pop();assets[k]=await part.async('blob')
 }
 for(const [idx,pic] of photos.entries()){
 const rid=one(pic,'a:blip')?.getAttribute('r:embed');
 await readMedia(slotsByPage[i][idx],rels.find(x=>x.getAttribute('Id')===rid))
 }
 if(i===8)await readMedia(13,rels.find(x=>x.getAttribute('Type').endsWith('/video')))
 }
 if(!lines[1][2]||!lines[2][0].includes('需求')||!lines[5][1]?.includes('工装')||!lines[9][0].includes('结论'))throw Error('页面顺序或标题与镜片样例不匹配。');
 const item=i=>lines[i][1].replace(/^[\d.\s]+/,'').replace(/测试结果[：:\s]*$/,'').trim();
 const text={title:lines[1][2].replace('镜片片测厚','镜片测厚'),author:lines[1][4],date:lines[1][5],number:lines[1][7].replace(/^报告编号[：:]\s*/,''),
 need:lines[2][1],spec:lines[2][2]?.replace('标准标准尺寸','标准尺寸'),device:lines[3][1],setup:lines[5][2],
 probe:lines[5][4],sample:lines[5][5],platform:lines[5][6],nameA:item(6),nameB:item(7),summary:lines[9].slice(1).join('\n').trim()};
 restore({text,names,options:{annotate:true,keepSummary:true}},assets)
}
function configure(){
 $('tab1').insertAdjacentHTML('beforeend','<label class="option"><input type="checkbox" id="annotate">保留原图的三处工装标注与箭头</label><div id="callouts" hidden><small>箭头沿用样例位置。更换工装照片后，请核对指向。</small><section></section></div>');
 for(const [key,val] of [['probe','探头工装'],['sample','待测样品'],['platform','平台']]){
 fields.push(key);$('callouts').querySelector('section').insertAdjacentHTML('beforeend','<label>'+val+'<input id="'+key+'" maxlength="4" value="'+val+'"></label>')
 }
 $('tab4').insertAdjacentHTML('beforeend','<label class="option"><input type="checkbox" id="keepSummary">保留空白结论页，方便在 PPT 中补写</label>');
 $('menu').insertAdjacentHTML('beforeend','<details open><summary id="total"></summary><ol id="outline"></ol></details>');
 document.addEventListener('input',plan);document.addEventListener('change',plan);
 $('importLens').onchange=job(async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return '';
 if(!confirm('导入将替换当前表单和素材。请确认已保存需要保留的草稿。'))return '已取消';
 await importLens(f);return '已导入，请核对报告内容'
 });
 for(const k of slots.filter(n=>n!==13)){
 const area=$('file'+k).closest('.asset');
 area.tabIndex=0;
 area.addEventListener('paste',e=>{const file=e.clipboardData.files[0];if(file?.type.startsWith('image/')){e.preventDefault();attach(k,file,file.name);plan()}});
 area.ondragover=e=>e.preventDefault();
 area.ondrop=e=>{e.preventDefault();const f=e.dataTransfer.files[0];if(f?.type.startsWith('image/')){attach(k,f,f.name);plan()}};
 }
 plan()
}
configure();

