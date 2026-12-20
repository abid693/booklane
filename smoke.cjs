// Exercise application handlers in Node with a small in-memory browser substitute.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=file=>fs.readFileSync(__dirname+'/'+file,'utf8');
const store=new Map();
function run(){
 const elements={};
 function node(){return {value:'',textContent:'',selectedIndex:0,children:[],append(n){this.children.push(n)},close(){this.open=false},showModal(){this.open=true},querySelector(id){return get(id)}}}
 function get(id){return elements[id]??=node()}
 const ctx=vm.createContext({document:{title:'Test',getElementById:get,createElement:node},localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},confirm:()=>true,setTimeout:()=>0,clearTimeout:()=>{},FormData:class{constructor(data){return Object.entries(data.payload)}}});
 const evaluate=code=>vm.runInContext(code,ctx);
 evaluate(read('model.js'));evaluate(read('app.js'));
 for(const id of Object.keys(elements))assert.ok(read('index.html').includes('id="'+id+'"'),id);
 return {get,evaluate};
}
const {get,evaluate}=run();
assert.equal(get('rows').children.length,6);
get('next').onclick();assert.match(get('count').textContent,/7–10/);
get('prev').onclick();
const student=evaluate("typeof score==='function'");
const data=student?{id:'X1',name:'<Demo>',group:'2',Computing:'90',Mathematics:'95',Physics:'99',English:'0',attendance:'95'}:{id:'X1',name:'<Demo>',author:'Author',genre:'Novel'};
const submit=target=>{get("form").payload=target;get("form").onsubmit({target,preventDefault(){}})};
get('add').onclick();submit(data);assert.equal(evaluate('records.length'),11);
get('add').onclick();submit({...data,id:'x1'});assert.match(get('p').textContent,/exists/);
get('search').value='Demo';get('search').oninput();
assert.equal(evaluate('matching().length'),1);
assert.ok(get('rows').children.at(-1).innerHTML.includes('&lt;Demo&gt;'));
assert.equal(run().evaluate('records.length'),11);
evaluate("handle(records[0],'view')");
if(student){
 evaluate("handle(records[0],'edit')");const {id,...rest}=data;submit({...rest,English:'90'});
 assert.equal(evaluate('records[0].English'),90);
}else{
 evaluate("handle(records[0],'lend')");submit({who:'Reader',due:evaluate('dateKey(5)')});
 evaluate("handle(records[0],'return')");assert.ok(evaluate('records[0].loans[0].returned'));
}
assert.equal(evaluate("csvField('=1')"),'"\'=1"');
get('reset').onclick();assert.equal(evaluate('records.length'),10);
console.log('Interface handler checks passed');
