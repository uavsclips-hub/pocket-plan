"use strict";
const catalogHosts={beauty:"world.openbeautyfacts.org",food:"world.openfoodfacts.org",general:"world.openproductsfacts.org"};
// Transient provider URLs never enter the ledger or imported data.
const photoURLs=new WeakMap();
const photoCache="restock-thumbnails:"+new URL("./",location.href).href;
const photoKey=p=>new URL("./thumbnail/"+p.source+"/"+p.code,location.href).href;
function safePhoto(value) {
  return typeof value==="string"&&/^https:\/\/images\.open(beauty|food|products)facts\.org\/images\/products\/[a-zA-Z0-9_./-]+\.(jpg|jpeg|png|webp)$/i.test(value)&&!value.includes("..");
}
async function cachePhoto(p) {
  try {
    if(!("caches" in window))return false;
    const response=await fetch(photoURLs.get(p),{credentials:"omit",referrerPolicy:"no-referrer",redirect:"error",signal:AbortSignal.timeout(10000)});
    if(!response.ok||!/^image\/(jpeg|png|webp)/.test(response.headers.get("Content-Type"))) return false;
    const blob=await response.blob();
    if(blob.size>500000||!book.products.some(item=>item.source===p.source&&item.code===p.code))return false;
    const cache=await caches.open(photoCache);
    await cache.put(photoKey(p),new Response(blob));
    return true;
  } catch { return false; }
}
function photo(p) {
  const frame=document.createElement("span");
  frame.className="photo";
  frame.setAttribute("aria-hidden","true");
  const fallback=()=>{frame.textContent=Array.from(p.name.trim())[0]?.toUpperCase()||"•";};
  fallback();
  function show(src,local=false) {
    const img=new Image();
    img.alt="";img.referrerPolicy="no-referrer";
    if(!local)img.loading="lazy";
    img.onerror=()=>{if(local)URL.revokeObjectURL(src);fallback();};
    img.onload=()=>{if(local)URL.revokeObjectURL(src);};
    img.src=src;
    frame.replaceChildren(img);
  }
  if(photoURLs.has(p)) show(photoURLs.get(p));
  else if(p.code&&"caches" in window) {
    caches.open(photoCache).then(c=>c.match(photoKey(p))).then(async response=>{
      if(response&&frame.isConnected)show(URL.createObjectURL(await response.blob()),true);
    }).catch(fallback);
  }
  return frame;
}
function catalogURL(source,query) {
  if(source==="nih"){
    const url=new URL("https://api.ods.od.nih.gov/dsld/v9/browse-products/");
    url.search="?method=by_keyword&q="+encodeURIComponent(query);
    return url;
  }
  const barcode=/^\d{4,18}$/.test(query);
  const url=new URL("https://"+catalogHosts[source]+(barcode?"/api/v2/product/"+query+".json":"/cgi/search.pl"));
  if(!barcode) url.search=new URLSearchParams({search_terms:query,search_simple:"1",action:"process",json:"1",page_size:"20"});
  url.searchParams.set("fields","code,brands,product_name,product_name_en,quantity,image_front_small_url,image_small_url,image_front_thumb_url");
  url.searchParams.set("User-Agent","PocketPlan/2.0 ("+location.origin+")");
  return url;
}
function catalogRows(data,source) {
  if(source==="nih") {
    if(!Array.isArray(data.hits)) throw Error("NIH label response unavailable");
    const labels=new Map();
    for(const hit of data.hits) {
      const item=hit?._source, code=String(hit?._id??"");
      if(!validProductCode(source,code)||typeof item?.fullName!=="string"||!item.fullName.trim())continue;
      const name=[item.brandName,item.fullName,item.netContents?.[0]?.display]
        .filter(v=>typeof v==="string"&&v.trim()).map(v=>v.trim()).join(" · ").slice(0,240);
      labels.set(code,{name,code,source});
      if(labels.size===20)break;
    }
    return [...labels.values()];
  }
  const rows=data.products??(data.product?[data.product]:data.status===0?[]:null);
  if(!Array.isArray(rows)) throw Error("Catalog format unavailable");
  const matches=new Map();
  const clean=v=>typeof v==="string"?v.trim().replace(/\s+/g," "):"";
  for(const row of rows) {
    const code=String(row?.code??"");
    const title=clean(row?.product_name)||clean(row?.product_name_en);
    if(!title||!/^\d{4,18}$/.test(code)) continue;
    const name=[clean(row.brands),title,clean(row.quantity)].filter(Boolean).join(" · ").slice(0,240);
    const item={name,code,source};
    const url=[row.image_front_small_url,row.image_small_url,row.image_front_thumb_url].find(safePhoto);
    if(url) photoURLs.set(item,url);
    matches.set(code,item);
  }
  return [...matches.values()];
}
function calendarText(p,stamp,uid) {
  const day=p.due.replaceAll("-","");
  const title=p.name.replace(/\\/g,"\\\\").replace(/[\r\n]+/g," ").replace(/[,;]/g,"\\$&");
  const fold=line=>{
    let output="",size=0;
    const encoder=new TextEncoder();
    for(const char of line) {
      const n=encoder.encode(char).length;
      if(size+n>75) {output+="\r\n ";size=1;}
      output+=char;size+=n;
    }
    return output;
  };
  return ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Pocket Plan//Restock//EN",
    "BEGIN:VEVENT","UID:"+uid+"@pocketplan.local","DTSTAMP:"+stamp,
    "DTSTART:"+day+"T090000","DTEND:"+day+"T091500","SUMMARY:Restock "+title,
    "BEGIN:VALARM","ACTION:DISPLAY","DESCRIPTION:Restock reminder","TRIGGER:PT0S",
    "END:VALARM","END:VEVENT","END:VCALENDAR",""].map(fold).join("\r\n");
}
let displayedDay;
function renderProducts() {
  displayedDay=today();
  const rows=book.products.map((p,i)=>({p,i})).sort((a,b)=>a.p.due.localeCompare(b.p.due));
  const count=rows.filter(({p})=>p.due<=displayedDay).length;
  $("dueCount").textContent=rows.length?count+" due now · "+rows.length+" tracked":"Find a product to plan your next purchase.";
  $("dueLink").hidden=!count;
  $("dueLink").textContent=count+" due for restock ↓";
  $("products").replaceChildren();
  for(const {p,i} of rows) {
    const state=dueState(p.due,displayedDay);
    const item=document.createElement("li"),button=document.createElement("button");
    const info=document.createElement("span"),sub=document.createElement("small"),badge=document.createElement("b");
    info.textContent=p.name;
    sub.textContent=format(p.due,{month:"short",day:"numeric",year:"numeric"})+" · "+(p.interval===1?"Monthly":"Every other month");
    info.append(sub);
    badge.textContent=state;
    if(p.due<=displayedDay) badge.className="urgent";
    button.append(photo(p),info,badge);
    button.onclick=()=>editProduct(i);
    item.append(button); $("products").append(item);
  }
}
let editProduct;
document.addEventListener("DOMContentLoaded",()=>{
  const box=$("productBox");
  let selected,position=-1,request,nextSearch=0;
  function finder() {
    $("schedule").hidden=true;
    $("finder").hidden=false;
    $("productError").textContent="";
    $("productTitle").textContent="Find a product";
    $("query").focus();
  }
  function select(p,i=-1) {
    request?.abort();
    selected=p;position=i;
    $("finder").hidden=true;
    $("schedule").hidden=false;
    $("productTitle").textContent=i<0?"Plan a purchase":"Edit product";
    $("productName").value=p.name;
    $("productName").readOnly=p.source!=="manual";
    const label=p.source==="nih";
    $("identity").textContent=providers[p.source]+(label?" · Label ID "+p.code:p.code?" · "+p.code+" · ODbL":"");
    $("preview").replaceChildren(photo(p));
    $("photoInfo").textContent=p.code?"Photos by "+providers[p.source]+" contributors · CC BY-SA 3.0":"";
    if(label)$("photoInfo").textContent="Historical label possible. Verify the package. No photo supplied by this search.";
    $("loadPhoto").hidden=i<0||!p.code||label;
    $("amazon").href="https://www.amazon.com/s?k="+encodeURIComponent(p.name.replaceAll(" · "," "));
    $("walmart").href="https://www.walmart.com/search?q="+encodeURIComponent(p.name.replaceAll(" · "," "));
    $("due").value=p.due||today();
    $("interval").value=p.interval||1;
    $("backSearch").hidden=i>=0;
    $("productActions").hidden=i<0;
    $("productError").textContent="";
    $("productName").focus();
  }
  editProduct=i=>{box.showModal();select(book.products[i],i);};
  function clearResults() {
    request?.abort();
    request=null;
    $("results").replaceChildren();
    $("resultInfo").textContent="";
  }
  $("addProduct").onclick=()=>{
    clearResults();$("query").value="";box.showModal();finder();
  };
  $("exitProduct").onclick=()=>box.close();
  $("loadPhoto").onclick=async()=>{
    const p=selected;
    if(Date.now()<nextSearch){$("photoInfo").textContent="Please wait a few seconds and retry.";return;}
    nextSearch=Date.now()+6500;
    $("photoInfo").textContent="Checking "+providers[p.source]+"…";
    try {
      const response=await fetch(catalogURL(p.source,p.code),{credentials:"omit",referrerPolicy:"no-referrer",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(12000)});
      if(!response.ok)throw Error();
      const match=catalogRows(await response.json(),p.source).find(item=>item.code===p.code);
      if(!photoURLs.has(match)) throw Error();
      if(!box.open||p!==selected)return;
      photoURLs.set(p,photoURLs.get(match));
      $("preview").replaceChildren(photo(p));
      const cached=await cachePhoto(p);
      if(p!==selected)return;
      renderProducts();
      $("photoInfo").textContent=providers[p.source]+" contributors · CC BY-SA 3.0 · "+(cached?"Photo cached":"Offline copy unavailable");
    } catch {
      if(p===selected)$("photoInfo").textContent="Photo unavailable. Your product is unchanged.";
    }
  };
  box.onclose=clearResults;
  $("query").oninput=clearResults;
  $("provider").onchange=()=>{
    clearResults();
    const nih=$("provider").value==="nih";
    $("queryLabel").textContent=nih?"Supplement name (keyword)":"Brand and product name or barcode";
    $("catalogHint").textContent=nih?"NIH Dietary Supplement Label Database includes older labels. Search by name, not UPC. The label ID identifies a record, not a retail offer.":"Community data under ODbL. Photos by catalog contributors under CC BY-SA 3.0. Coverage varies.";
  };
  $("provider").onchange();
  $("backSearch").onclick=finder;
  $("custom").onclick=()=>select({source:"manual",name:$("query").value.trim(),code:""});
  $("searchForm").onsubmit=async event=>{
    event.preventDefault();
    const query=$("query").value.trim(),source=$("provider").value,info=$("resultInfo");
    if(query.length<2){info.textContent="Enter at least two characters.";return;}
    if(Date.now()<nextSearch){info.textContent="Please wait a few seconds between searches.";return;}
    clearResults();
    nextSearch=Date.now()+6500;
    const active=request=new AbortController();
    const timer=setTimeout(()=>active.abort(),12000);
    info.textContent="Searching "+providers[source]+"…";
    try {
      const response=await fetch(catalogURL(source,query),{
        signal:active.signal,credentials:"omit",referrerPolicy:"no-referrer",cache:"no-store",redirect:"error"
      });
      if(!response.ok) throw Error(response.status===429?"limit":"unavailable");
      const matches=catalogRows(await response.json(),source);
      if(active.signal.aborted)return;
      info.textContent=matches.length?providers[source]+" · "+matches.length+(matches.length===1?" result":" results")+" · retrieved "+new Date().toLocaleString()+". No price or stock data.":"No usable matches. Try the barcode or another catalog.";
      for(const p of matches) {
        const item=document.createElement("li"),choice=document.createElement("button");
        const label=document.createElement("span"),code=document.createElement("small");
        label.textContent=p.name;code.textContent=(p.source==="nih"?"NIH label ID ":"Barcode ")+p.code;
        label.append(code);choice.append(photo(p),label);
        choice.onclick=()=>select(p);
        item.append(choice);$("results").append(item);
      }
    } catch(err) {
      if(request===active) info.textContent=err.message==="limit"?"Catalog rate limit reached. Try again later.":"Catalog unavailable. Check your connection or try again later.";
    } finally {clearTimeout(timer);}
  };
  $("schedule").onsubmit=event=>{
    event.preventDefault();
    const p={...selected,name:$("productName").value.trim(),due:$("due").value,interval:Number($("interval").value)};
    if(!validDate(p.due)||!p.name){$("productError").textContent="Enter a product and valid date.";return;}
    if(book.products.some((other,i)=>i!==position&&sameProduct(p,other))){
      $("productError").textContent="This product is already tracked. Edit its existing schedule.";return;
    }
    const next=copy();
    next.products[position<0?next.products.length:position]=p;
    if(photoURLs.has(selected)) photoURLs.set(p,photoURLs.get(selected));
    commit(next);
    if(!box.open&&photoURLs.has(p)) cachePhoto(p);
  };
  $("deleteProduct").onclick=()=>{
    if(!confirm("Remove this product and its schedule?"))return;
    const next=copy();next.products.splice(position,1);commit(next,month,"Product removed");
    if(!box.open&&selected.code&&"caches" in window) caches.open(photoCache).then(c=>c.delete(photoKey(selected))).catch(()=>{});
  };
  $("bought").onclick=()=>{
    const next=copy(),p=next.products[position];
    p.due=nextPurchase(today(),p.interval);
    if(confirm("Move the next purchase to "+p.due+"? No expense will be added.")) commit(next,month,"Rescheduled");
  };
  $("calendar").onclick=()=>{
    const p=book.products[position];
    const stamp=new Date().toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,"");
    const data=calendarText(p,stamp,crypto.getRandomValues(new Uint32Array(4)).join("-"));
    const a=document.createElement("a");
    a.href=URL.createObjectURL(new Blob([data],{type:"text/calendar;charset=utf-8"}));
    a.download="Restock-"+p.due+".ics";box.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  };
  function refresh() {
    if(!document.hidden&&displayedDay!==today())renderProducts();
  }
  document.addEventListener("visibilitychange",refresh);
  window.addEventListener("pageshow",refresh);
  setInterval(refresh,60000);
});
