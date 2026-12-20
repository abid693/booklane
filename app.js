'use strict';
const $=id=>document.getElementById(id);
const key=document.title+' v1';
let records=seed(), page=0, timer;
function storageError(){$('storage').textContent='Storage unavailable. Changes are temporary.'}
try{const saved=localStorage.getItem(key);if(saved)records=JSON.parse(saved)}catch{storageError()}
function escapeText(s){
 return String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
}
function commit(message){
 try{localStorage.setItem(key,JSON.stringify(records))}catch{storageError()}
 $('modal').close();$('search').value='';$('filter').value='';page=0;render();
 $('notice').textContent=message;clearTimeout(timer);timer=setTimeout(()=>$('notice').textContent='',3200);
}
function show(title,html){
 $('heading').textContent=title;$('content').innerHTML=html;
 if(!$('modal').open)$('modal').showModal();
}
function form(title,fields,submit,onSave,explanation=''){
 show(title,'<form>'+explanation+fields.map(([key,label,value='',options=''])=>'<label>'+label+'<input required maxlength="60" name="'+key+'" value="'+escapeText(value)+'" '+options+'></label>').join('')+'<p role="alert"></p><button class="wide solid">'+submit+'</button></form>');
 const f=$('content').querySelector('form');
 f.onsubmit=e=>{
  e.preventDefault();const values=Object.fromEntries(new FormData(f));
  for(const k in values)values[k]=values[k].trim();
  try{
   if(Object.values(values).includes(''))throw Error('Complete every field.');
   if(values.id){
    values.id=values.id.toUpperCase();
    if(!/^[A-Z0-9_-]{1,20}$/.test(values.id))throw Error('Use 1–20 letters, digits, hyphens or underscores for the ID.');
    if(records.some(r=>r.id===values.id))throw Error('This ID already exists.');
   }
   onSave(values);
  }catch(err){f.querySelector('p').textContent=err.message}
 };
}
function button(label,action,style=''){return '<button class="'+style+'" data-action="'+action+'">'+label+'</button>'}
function detail(k,v){return '<div class="detail"><span>'+escapeText(k)+'</span><b>'+escapeText(v)+'</b></div>'}
function removeRecord(r){
 if(confirm('Delete '+r.id+' from this browser?')){records=records.filter(x=>x!==r);commit('Record deleted.')}
}
function matching(){
 const q=$('search').value.toLowerCase().trim(),filter=$('filter').value;
 return records.filter(r=>(!filter||statusOf(r)===filter)&&searchText(r).toLowerCase().includes(q)).sort(compare);
}
function render(){
 $('metrics').innerHTML=metrics().map(([label,value])=>'<article>'+label+'<b>'+value+'</b></article>').join('');
 const all=matching(),start=page*6;
 const rows=all.slice(start,start+6);
 $('rows').innerHTML='<div class="row head">'+headers.map(h=>'<b>'+h+'</b>').join('')+'</div>';
 for(const r of rows){
  const line=document.createElement('div');line.className='row';
  const initials=r.name.trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase();
  line.innerHTML='<div class="identity"><span class="tile">'+escapeText(initials)+'</span><div><b>'+escapeText(r.name)+'</b><span class="meta">'+escapeText(subtitle(r))+'</span></div></div>'+
   cells(r).map((s,i)=>'<div class="cell" data-label="'+headers[i+1]+'">'+s+'</div>').join('')+
   '<div class="actions">'+actions(r)+'</div>';
  line.onclick=e=>{if(e.target.dataset.action)handle(r,e.target.dataset.action)};
  $('rows').append(line);
 }
 if(!rows.length)$('rows').innerHTML='<div class="empty">No matches. Try another search or add a record.</div>';
 $('count').textContent=all.length?(start+1)+'–'+(start+rows.length)+' of '+all.length+' records':'0 records';
 $('prev').disabled=page===0;$('next').disabled=start+6>=all.length;
}
function tag(s){return '<span class="tag '+(['Review','Overdue'].includes(s)?'warn':['Available','Distinction'].includes(s)?'good':'')+'">'+s+'</span>'}
function csvField(value){
 let s=String(value);if(/^[=+@\-\t\r]/.test(s))s="'"+s;
 return '"'+s.replaceAll('"','""')+'"';
}
function init(){
 $('today').textContent=new Date().toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'});
 $('filter').innerHTML='<option value="">All statuses</option>'+statuses.map(s=>'<option>'+s+'</option>').join('');
 $('sort').innerHTML=sorts.map(s=>'<option>'+s+'</option>').join('');
 $('add').onclick=()=>edit(null);$('close').onclick=()=>$('modal').close();
 $('prev').onclick=()=>{page--;render()};$('next').onclick=()=>{page++;render()};
 $('search').oninput=$('filter').onchange=$('sort').onchange=()=>{page=0;render()};
 $('reset').onclick=()=>{if(confirm('Replace all saved data with fictional examples?')){records=seed();commit('Examples restored.')}};
 $('csv').onclick=()=>{
  const text=[columns,...matching().map(exportRow)].map(row=>row.map(csvField).join(',')).join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF'+text],{type:'text/csv;charset=utf-8'}));
  a.download=document.body.className+'-records.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)
 };
 render();
}
const headers=['Book & copy ID','Reader','Due date','Status',''],statuses=['Available','On loan','Overdue'],sorts=['Book title','Due first','Author'];
const columns=['ID','Title','Author','Genre','Reader','Due','Status'];
function exportRow(r){return [r.id,r.name,r.author,r.genre,active(r)?.who||'',active(r)?.due||'',statusOf(r)]}
function searchText(r){return exportRow(r).join(' ')}
function subtitle(r){return r.author+' · '+r.id}
function compare(a,b){return [a.name.localeCompare(b.name),(active(a)?.due||'z').localeCompare(active(b)?.due||'z'),a.author.localeCompare(b.author)][$('sort').selectedIndex]}
function metrics(){return [['Total copies',records.length],['Available',records.filter(r=>!active(r)).length],['Out with readers',records.filter(active).length],['Overdue',records.filter(r=>statusOf(r)==='Overdue').length]]}
function cells(r){return [escapeText(active(r)?.who||'—'),escapeText(active(r)?.due||'—'),tag(statusOf(r))]}
function actions(r){return button('Details','view')+(active(r)?button('Return','return'):button('Lend','lend'))}
function edit(r){
 const fields=[['name','Book title',r?.name],['author','Author',r?.author],['genre','Genre',r?.genre]];
 if(!r)fields.unshift(['id','Copy ID']);
 form(r?'Edit '+r.id:'Add book',fields,'Save book',v=>{
  if(r)Object.assign(r,v);else records.unshift({...v,loans:[]});commit('Book saved.');
 });
}
function handle(r,action){
 if(action==='lend')return form('Lend '+r.id,[['who','Reader alias'],['due','Due date',dateKey(14),'type="date" min="'+dateKey()+'"']],'Confirm loan',v=>{
  lend(r,v.who,v.due);commit('Loan recorded.');
 },'<b class="wide">'+escapeText(r.name)+'</b>');
 if(action==='return'){
  if(confirm('Return '+r.name+' from '+active(r).who+'?')){checkIn(r);commit('Copy returned.')}
  return;
 }
 show('Book details','<h3>'+escapeText(r.name)+'</h3>'+escapeText(subtitle(r))+'<p>'+escapeText(r.genre)+' &nbsp; '+tag(statusOf(r))+'</p><hr><h3>Loan history</h3>'+(r.loans.map(l=>detail('Reader',l.who)+detail('Issued',l.out)+detail('Due',l.due)+detail('Returned',l.returned||'Pending')+'<hr>').join('')||'<p>No loans yet.</p>')+'<div class="actions">'+(!r.loans.length?button('Delete','delete','danger'):'')+button('Edit book','edit','solid')+'</div>');
 $('content').querySelector('[data-action=edit]').onclick=()=>edit(r);
 if(!r.loans.length)$('content').querySelector('[data-action=delete]').onclick=()=>removeRecord(r);
}
init();
