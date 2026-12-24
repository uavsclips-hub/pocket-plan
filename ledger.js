"use strict";
const groups = {
  expense: ["Groceries","Housing","Transport","Dining","Health","Leisure","Bills","Other"],
  income: ["Salary","Freelance","Gift","Other"]
};
const emptyBook = () => ({version:1, entries:[], budgets:{}});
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
  if (!object(book) || book.version !== 1 || !Array.isArray(book.entries) ||
      book.entries.length > 20000 || !object(book.budgets) || Object.keys(book).length !== 3) fail();
  for (const [key,n] of Object.entries(book.budgets)) if (!validMonth(key) || !validAmount(n)) fail();
  for (const e of book.entries) {
    if (!object(e) || Object.keys(e).length !== 5 || !["income","expense"].includes(e.kind) ||
        !groups[e.kind].includes(e.category) || !validAmount(e.amount) || !validDate(e.date) ||
        typeof e.note !== "string" || e.note.length > 100) fail();
  }
  return book;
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
