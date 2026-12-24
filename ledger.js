"use strict";
const groups = {
  expense: ["Groceries","Housing","Transport","Dining","Health","Leisure","Bills","Other"],
  income: ["Salary","Freelance","Gift","Other"]
};
const emptyBook = () => ({version:2, entries:[], budgets:{},products:[]});
const providers={beauty:"Open Beauty Facts",food:"Open Food Facts",general:"Open Products Facts",nih:"NIH DSLD",manual:"Custom product"};
function validProductCode(source,code) {
  if(source==="manual")return code==="";
  if(source==="nih")return /^[1-9]\d{0,11}$/.test(code);
  return /^\d{4,18}$/.test(code);
}
function sameProduct(a,b) {
  return !!a.code && a.code===b.code && (a.source==="nih")===(b.source==="nih");
}
function nextPurchase(day,interval) {
  const d=new Date(day+"T12:00:00Z");
  const original=d.getUTCDate();
  d.setUTCMonth(d.getUTCMonth()+interval+1,0);
  d.setUTCDate(Math.min(original,d.getUTCDate()));
  return d.toISOString().slice(0,10);
}
function dueState(due,now) {
  const days=(Date.parse(due)-Date.parse(now))/86400000;
  return days<0?"Overdue":days===0?"Due today":days<=7?"Due soon":"Upcoming";
}
const validAmount = n => Number.isSafeInteger(n) && n > 0 && n <= 99999999999;
function cents(text) {
  const match = /^([0-9]{1,9})(?:[.,]([0-9]{1,2}))?$/.exec(text.trim());
  if (!match) return null;
  const n = Number(match[1])*100 + Number((match[2] || "").padEnd(2,"0"));
  return validAmount(n) ? n : null;
}
const validMonth = m => /^(?!0000)\d{4}-(0[1-9]|1[012])$/.test(m);
function validDate(d) {
  if (typeof d !== "string" || !/^\d{4}-\d\d-\d\d$/.test(d) || !validMonth(d.slice(0,7))) return false;
  const date = new Date(d+"T00:00:00Z");
  return Number.isFinite(+date) && date.toISOString().slice(0,10) === d;
}
function validate(book) {
  const object = o => o && typeof o === "object" && !Array.isArray(o);
  const fail = () => { throw Error("Invalid Pocket Plan backup or record limit exceeded."); };
  if (!object(book) || ![1,2].includes(book.version) || !Array.isArray(book.entries) ||
      book.entries.length > 20000 || !object(book.budgets) || Object.keys(book).length !== (book.version===1?3:4)) fail();
  if(book.version===1) book={...book,version:2,products:[]};
  if(!Array.isArray(book.products)||book.products.length>1000) fail();
  for(const p of book.products) {
    if(!object(p)||Object.keys(p).length!==5||typeof p.name!=="string"||!p.name.trim()||
      p.name.length>240||!validDate(p.due)||![1,2].includes(p.interval)||
      !Object.keys(providers).includes(p.source)||typeof p.code!=="string"||
      !validProductCode(p.source,p.code)) fail();
  }
  for (const [key,n] of Object.entries(book.budgets)) if (!validMonth(key) || !validAmount(n)) fail();
  for (const e of book.entries) {
    if (!object(e) || Object.keys(e).length !== 5 || !["income","expense"].includes(e.kind) ||
        !groups[e.kind].includes(e.category) || !validAmount(e.amount) || !validDate(e.date) ||
        typeof e.note !== "string" || e.note.length > 100) fail();
  }
  return book;
}
function restoreBook(payload,current) {
  const result=validate(payload);
  if(payload.version===1) result.products=current.products;
  return result;
}
function summary(book,month) {
  let income=0, expense=0;
  const rows=[];
  book.entries.forEach((entry,index) => {
    if (!entry.date.startsWith(month+"-")) return;
    rows.push({entry,index});
    if (entry.kind === "income") income += entry.amount;
    else expense += entry.amount;
  });
  rows.sort((a,b) => b.entry.date.localeCompare(a.entry.date) || b.index-a.index);
  const budget=book.budgets[month];
  return {income,expense,net:income-expense,budget,left:budget ? budget-expense : null,rows};
}
