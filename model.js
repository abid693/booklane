'use strict';
function dateKey(offset=0){
 const d=new Date();d.setDate(d.getDate()+offset);
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
function active(book){return book.loans.find(item=>!item.returned)}
function statusOf(book,today=dateKey()){
 const loan=active(book);
 return !loan?'Available':loan.due<today?'Overdue':'On loan';
}
function lend(book,who,due,today=dateKey()){
 if(active(book))throw Error('This copy is already on loan.');
 if(!who.trim())throw Error('Enter a reader alias.');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(due)||isNaN(Date.parse(due))||new Date(due).toISOString().slice(0,10)!==due||due<today)throw Error('Select a valid due date from today onwards.');
 book.loans.unshift({who:who.trim(),out:today,due,returned:''});
}
function checkIn(book,today=dateKey()){
 const loan=active(book);
 if(!loan)throw Error('This copy is already available.');
 loan.returned=today;
}
function seed(){
 const data=[['An Atlas of Rain','S. Nadir','Science'],['The Quiet Coast','P. Rehan','Fiction'],['Shapes in Nature','Z. Wali','Science'],['The Paper City','A. Saif','Fiction'],['Small Algorithms','K. Noor','Computing'],['Inside the Circuit','M. Umar','Computing'],['A Walk Through Time','R. Dani','History'],['Cloud Patterns','M. Iqbal','Science'],['Beyond the Pass','L. Khan','Travel'],['Letters from June','T. Ahmad','Fiction']];
 return data.map(([name,author,genre],i)=>{
 const r={name,author,genre,id:'BK-'+(201+i),loans:[]};
 if(i%3===0||i===2)lend(r,'Reader '+(11+i),dateKey(i===0?-3:5),dateKey(-9));
 if(i===6)checkIn(r,dateKey(-1));return r;
 });
}
if(typeof module!=='undefined')module.exports={seed,lend,checkIn,active,statusOf,dateKey};
