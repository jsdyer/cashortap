import { $, action, el, fmt, put, select } from "./ui.mjs";
import { basket, deck, difference, pair, price } from "./model.mjs";

const pct = n => n == null ? "—" : fmt(n,1) + "%";
const money = cents => "$" + fmt(cents/100,2);
const valueLabel = (val,dollars) => val == null ? "—" : dollars ? "$"+fmt(val) : pct(val);

function deltaText(delta,dollars=false) {
  if (delta == null) return "No comparison";
  if (!delta) return "No change";
  return (delta>0 ? "+" : "−") + (dollars ? "$"+fmt(Math.abs(delta)) :
    fmt(Math.abs(delta),1)+" percentage "+(Math.abs(delta)===1 ? "point" : "points"));
}

// Reuse the archive's primary source links and the column names shipped by the importer.
export function proof(container, years, key, mode, wallet=false) {
  container.replaceChildren();
  const links = $("sources").querySelectorAll("a");
  const add = (name, index, label) => {
    const a = el("a",name+" ↗",container);
    a.href = links[index].href;
    a.title = label;
    a.setAttribute("aria-label",name+" · "+label);
  };
  const fields = (mode ? [mode] : ["volume","value"]).map(m=>"MOP_PAYMENT_"+m.toUpperCase()+"_"+key);
  el("span",years.join(" / ")+" · "+fields.join(" · "),container);
  if (mode!=="value") add("Purchases CSV",1,"Bank of Canada · OBSERVATIONS");
  if (mode!=="volume") add("Dollars CSV",2,"Bank of Canada · OBSERVATIONS");
  if (wallet) add("Wallet table",0,"Cash on hand and ABM withdrawals");
}

function line(parent,label,n,max,dollars=false) {
  const row=el("div","",parent,"reading");
  el("span",label,row);
  const track=el("div","",row,"line");
  track.setAttribute("aria-hidden","true");
  el("i","",track).style.width=((n??0)/max*100)+"%";
  el("b",valueLabel(n,dollars),row);
}

export function comparison(data,years,names,update) {
  const max = Math.max(...data.rows.map(row=>row[12]??0),1);
  select("against",names,names[0],method=>update({method}));
  select("fromYear",years,years[0],from=>update({from:+from}));
  select("toYear",years,years.at(-1),year=>update({year:+year}));
  $("compareCopy").onclick = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      put("copyResult","Link copied.");
    } catch { put("copyResult",location.href); }
  };
  return ({from,year,method}) => {
    $("flip").onclick=()=>update({from:year,year:from});
    $("fromYear").value=from;
    $("toYear").value=year;
    for(const o of $("fromYear").options) o.disabled=+o.value===year;
    for(const o of $("toYear").options) o.disabled=+o.value===from;
    $("against").value=method;
    put("copyResult","");
    const i=names.indexOf(method);
    const rows=pair(data.rows,from,year,i);
    const receipts=$("receipts");
    receipts.replaceChildren();
    rows.forEach(({title,first,last,delta,dollars},index)=>{
      const card=el("div","",receipts,"receipt");
      el("h3",(index<2 ? method+" · " : "")+title,card);
      line(card,from,first,dollars?max:100,dollars);
      line(card,year,last,dollars?max:100,dollars);
      el("strong",deltaText(delta,dollars),card);
    });
    const [volume,, ,wallet]=rows;
    put("takeaway",volume.delta == null ? "A dash means no separate figure was reported." :
      method==="Cash" && volume.delta*wallet.delta<0 ?
        (volume.delta<0 ? "Cash paid for a smaller share of purchases, yet people carried more cash on average." :
          "Cash paid for a larger share of purchases, yet people carried less cash on average.") :
      "From "+from+" to "+year+", "+method.toLowerCase()+" went from "+pct(volume.first)+" to "+pct(volume.last)+" of purchases.");
    put("seriesNote",(i>=2 && i<=6 && i!==4 && Math.max(from,year)>=2025 && Math.min(from,year)<2025 ?
      "Mobile taps are reported separately in 2025. The tap categories differ across these years. " : "")+
      "The bottom two figures always describe cash. A dash means unavailable.");
    proof($("comparisonProof"),[from,year],data.fields[i+2],null,true);
  };
}

export function diary(data,years,find,setYear) {
  let entries=[], sample=false;
  let currentYear;
  select("baseline",years,years.at(-1),y=>setYear(+y));
  function render(y=currentYear) {
    currentYear=y;
    $("baseline").value=y;
    const s=basket(entries);
    $("sampleBox").hidden=!!s.count;
    $("basket").hidden=!s.count;
    $("slip").replaceChildren();
    $("personal").replaceChildren();
    put("running","");
    put("interpretation","");
    if (!s.count) return;
    if (sample) put("message","Example only. Your first payment replaces these purchases.");
    put("running",(sample?"Example · ":"")+s.cash+" of "+s.count+" paid in cash");
    entries.forEach(([name,cash,amount],i)=>{
      const label=(name || "#"+(i+1))+" · "+(cash?"Cash":"Other")+(amount===null ? "" : " "+money(amount));
      const b=action($("slip"),label+" ×",()=>{
        entries.splice(i,1);
        changed();
        const buttons=$("slip").children;
        (buttons[Math.min(i,buttons.length-1)]??$("amount")).focus({preventScroll:true});
      });
      b.className=cash?"bill":"card";
      b.setAttribute("aria-label","Remove "+label);
    });
    for (const mode of ["volume","value"]) {
      const title=mode==="volume"?"Purchases paid in cash":"Dollars paid in cash";
      const card=el("div","",$("personal"),"receipt");
      el("h3",title,card);
      const average=find(y,mode)[2];
      line(card,sample?"Sample":"You",s[mode],100);
      line(card,String(y),average,100);
      const diff=difference(average,s[mode]);
      el("strong",diff==null ? "Prices missing" : !diff ? "Same to one decimal" : deltaText(diff),card);
    }
    put("interpretation",s.missing ?
      "To compare dollars, remove and re-enter "+s.missing+(s.missing===1?" item":" items")+" without a price. Tap × to remove an entry." :
      money(s.bills)+" of "+money(s.spent)+" paid in cash. Tap × to remove an entry.");
    proof($("personalProof"),[y],"CASH");
  }
  function changed() {
    put("message","");
    if (!entries.length) sample=false;
    render();
  }
  function add(cash) {
    const cents=price($("amount").value);
    if (Number.isNaN(cents)) {
      put("message","Enter a positive price with up to two decimal places, or leave the price blank.");
      $("amount").focus();
      return;
    }
    const next=[...(sample ? [] : entries),["",cash,cents]];
    try { basket(next); } catch { put("message","The total is too large. Try a smaller amount."); return; }
    sample=false;
    entries=next;
    $("amount").value="";
    changed();
  }
  $("addCash").onclick=()=>add(true);
  $("addOther").onclick=()=>add(false);
  $("undo").onclick=()=>{ entries.pop(); changed(); };
  $("clear").onclick=()=>{
    entries=[];
    $("amount").value="";
    changed();
    $("amount").focus();
  };
  $("sample").onclick=()=>{
    entries=[...data.sample];
    sample=true;
    changed();
  };
  return render;
}

export function guessGame(data,years,initialYear,find,show) {
  let order=deck(years,initialYear===years.at(-1)?years[0]:years.at(-1));
  let current=0,points=0,answered=false;
  const marker=$("meter").querySelector("b");
  const meter=$("meter").querySelector("i");
  const sync=()=>{
    const n=$("guess").valueAsNumber;
    $("scale").value=Number.isFinite(n)?n:0;
    meter.style.width=$("scale").value+"%";
  };
  function ask() {
    put("round","Round "+(current+1)+" of "+order.length);
    put("score",points+(points===1?" point":" points"));
    put("question","How many of 100 checkouts used cash in "+order[current]+"?");
    put("answer","");
    put("play","Check guess");
    put("rule","Within "+data.tolerance+" percentage points earns a point.");
    answered=false;
    $("skip").hidden=false;
    marker.hidden=true;
    $("guess").disabled=false;
    $("scale").disabled=false;
    sync();
  }
  function submit(skip) {
    if (answered) {
      current++;
      if(current===order.length) {
        const first=order[0];
        order=deck(years,first===years[0]?years.at(-1):years[0]);
        points=current=0;
      }
      ask();
      $("question").focus({preventScroll:true});
      return;
    }
    const n=$("guess").valueAsNumber;
    if(!skip && (!Number.isInteger(n)||n<0||n>100)){
      put("answer","Enter a whole number from 0 to 100.");
      return;
    }
    const y=order[current],correct=find(y,"volume")[2];
    const diff=Math.abs(difference(n,correct));
    const point=!skip && diff<=data.tolerance;
    if(point) points++;
    answered=true;
    $("skip").hidden=true;
    $("guess").disabled=true;
    $("scale").disabled=true;
    marker.style.left=correct+"%";
    marker.hidden=false;
    const final=current===order.length-1;
    put("score",points+" / "+(current+1)+" points");
    put("rule",final?"Final score · "+points+" out of "+order.length:"Marker = survey share");
    put("play",final?"Play again":"Next year →");
    const message=skip?"Skipped. ": Math.round(correct)===n?"Right to the nearest checkout! ":
      (point?"Close! ":"")+"You guessed "+n+", off by "+fmt(diff,1)+" percentage points. ";
    put("answer",message+"Cash covered "+pct(correct)+" of purchases in "+y+".");
    proof(el("div","",$("answer"),"evidence"),[y],"CASH","volume");
    show(y);
    $("play").focus({preventScroll:true});
  }
  $("scale").oninput=()=>{ $("guess").value=$("scale").value; sync(); };
  $("guess").oninput=sync;
  $("guess").onkeydown=e=>{ if(e.key==="Enter"){ e.preventDefault();submit(false); } };
  $("play").onclick=()=>submit(false);
  $("skip").onclick=()=>submit(true);
  ask();
}
