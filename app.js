"use strict";
const $ = id => document.getElementById(id);
const key="pocket-plan-v1:"+location.pathname.replace(/index\.html$/,"");
const usd = new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"});
const cash = n => usd.format(n/100);
const today = () => {
  const now=new Date();
  return new Date(+now-now.getTimezoneOffset()*60000).toISOString().slice(0,10);
};
const format = (date,options) => new Date(date+"T12:00:00Z").toLocaleDateString("en-US",{...options,timeZone:"UTC"});
let month=today().slice(0,7), book=emptyBook(), raw=null, mode, index;
function warn(message) {
  $("warning").hidden=false;
  $("warning").textContent=message;
}
try {
  raw=localStorage.getItem(key);
  if (raw!==null) book=validate(JSON.parse(raw));
} catch {
  warn("Saved data could not be read. Changes are blocked to protect it. Check browser storage before continuing.");
  for (const id of ["budget","add","backup","addProduct"]) $(id).disabled=true;
}
function render() {
  renderProducts();
  const s=summary(book,month);
  $("month").textContent=format(month+"-01",{year:"numeric",month:"long"});
  $("prev").disabled=month==="0001-01";
  $("next").disabled=month==="9999-12";
  $("net").textContent=cash(s.net);
  $("earned").textContent=cash(s.income);
  $("spent").textContent=cash(s.expense);
  $("budget").textContent=s.budget?"Edit budget":"Set budget";
  $("left").textContent=s.budget?cash(Math.abs(s.left))+(s.left<0?" over":" left"):"No limit set";
  $("meter").value=s.budget?Math.min(1,s.expense/s.budget):0;
  $("meter").classList.toggle("over",s.left<0);
  $("usage").textContent=s.budget?cash(s.expense)+" spent of "+cash(s.budget):"Set a monthly spending limit.";
  $("list").replaceChildren();
  $("empty").hidden=!!s.rows.length;
  for (const {entry:e,index:i} of s.rows) {
    const li=document.createElement("li"), button=document.createElement("button");
    const info=document.createElement("span"), sub=document.createElement("small"), amount=document.createElement("b");
    info.textContent=e.note||e.category;
    sub.textContent=format(e.date,{month:"short",day:"numeric"})+" · "+e.category+" · "+e.kind;
    info.append(sub);
    amount.textContent=(e.kind==="income"?"+":"−")+cash(e.amount);
    amount.className=e.kind;
    button.append(info,amount);
    button.setAttribute("aria-label","Edit "+(e.note||e.category)+", "+sub.textContent+", "+amount.textContent);
    button.onclick=()=>openForm("entry",i);
    li.append(button);
    $("list").append(li);
  }
}
function shift(delta) {
  const d=new Date(month+"-01T12:00:00Z");
  d.setUTCMonth(d.getUTCMonth()+delta);
  month=d.toISOString().slice(0,7);
  render();
}
$("prev").onclick=()=>shift(-1);
$("next").onclick=()=>shift(1);
const kind=$("form").elements.kind;
function categories() {
  $("category").replaceChildren(...groups[kind.value].map(c=>new Option(c,c)));
}
for(const radio of kind) radio.onchange=categories;
function openForm(type,i=-1) {
  mode=type; index=i;
  const entry=book.entries[i], limit=book.budgets[month];
  const n=type==="entry"?entry?.amount:limit;
  $("form").reset();
  $("error").textContent="";
  $("title").textContent=type==="files"?"Backups":type==="budget"?$("month").textContent+" budget":entry?"Edit entry":"Add entry";
  $("details").hidden=type!=="entry";
  $("files").hidden=type!=="files";
  $("money").hidden=$("save").hidden=type==="files";
  $("remove").hidden=type==="budget"?!limit:!entry;
  kind.value=entry?.kind||"expense";
  categories();
  if(entry) $("category").value=entry.category;
  $("date").value=entry?.date||(today().startsWith(month)?today():month+"-01");
  $("note").value=entry?.note||"";
  $("amount").value=n?(n/100).toFixed(2):"";
  $("box").showModal();
}
$("close").onclick=()=>$("box").close();
$("backup").onclick=()=>openForm("files");
$("budget").onclick=()=>openForm("budget");
$("add").onclick=()=>openForm("entry");
function commit(next,destination=month,message="Saved") {
  try {
    const value=JSON.stringify(validate(next));
    if(localStorage.getItem(key)!==raw) throw Error("Data changed in another window. Reload first.");
    localStorage.setItem(key,value);
    raw=value;
  } catch(err) {
    $($("productBox").open?"productError":"error").textContent=err.name==="Error"?err.message:"Could not save. Check device space and browser storage.";
    return;
  }
  book=next; month=destination;
  $("productBox").close();
  $("box").close();
  render();
  $("status").textContent=message;
  clearTimeout(commit.timer);
  commit.timer=setTimeout(()=>$("status").textContent="",2400);
}
const copy=()=>JSON.parse(JSON.stringify(book));
$("form").onsubmit=event=>{
  event.preventDefault();
  if(mode==="files") return;
  const amount=cents($("amount").value);
  if(!amount) {
    $("error").textContent="Enter a positive USD amount with up to 9 whole digits and 2 decimals. No grouping separators.";
    $("amount").focus(); return;
  }
  const next=copy();
  if(mode==="budget") {
    next.budgets[month]=amount;
    commit(next); return;
  }
  const date=$("date").value;
  if(!validDate(date)) {
    $("error").textContent="Choose a valid date.";
    $("date").focus(); return;
  }
  next.entries[index<0?next.entries.length:index]={kind:kind.value,category:$("category").value,date,amount,note:$("note").value.trim()};
  commit(next,date.slice(0,7));
};
$("remove").onclick=()=>{
  if(!confirm(mode==="entry"?"Delete this entry?":"Remove this monthly budget?")) return;
  const next=copy();
  if(mode==="entry") next.entries.splice(index,1);
  else delete next.budgets[month];
  commit(next,month,"Deleted");
};
$("download").onclick=()=>{
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([JSON.stringify(book)],{type:"application/json"}));
  a.download="PocketPlan-"+today()+".json";
  $("files").append(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),60000);
};
$("file").onchange=async event=>{
  const file=event.target.files[0];
  if(!file) return;
  $("error").textContent="";
  try {
    if(file.size>20000000) throw Error();
    const payload=JSON.parse(await file.text());
    const next=restoreBook(payload,book);
    if(!$("box").open || mode!=="files" || event.target.files[0]!==file) return;
    if(confirm("Replace transactions and budgets with "+next.entries.length+" entries and "+Object.keys(next.budgets).length+" budgets? "+(payload.version===1?"Older backup — existing products will be kept.":"This will also replace products with "+next.products.length+" saved products."))) {
      commit(next,month,"Backup restored");
    }
  } catch { $("error").textContent="Invalid or oversized backup. Nothing was changed."; }
  event.target.value="";
};
window.addEventListener("storage",e=>{
  if(e.key===key||e.key===null) warn("Storage changed elsewhere. Reload before continuing.");
});
render();
if("serviceWorker" in navigator && ["http:","https:"].includes(location.protocol)) {
  navigator.serviceWorker.register("./sw.js").then(()=>navigator.serviceWorker.ready)
    .then(()=>$("offline").textContent="Ready offline")
    .catch(()=>$("offline").textContent="Offline setup unavailable.");
}
