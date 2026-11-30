const $=id=>document.getElementById(id),SR=window.SpeechRecognition||window.webkitSpeechRecognition;
let demo=!SR,lang='ta-IN',last='',tapWait=null,busy=false,DEMO=[];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const KEY='vaaimozhi.records',load=()=>{
  try{
    return JSON.parse(localStorage.getItem(KEY)||'[]')
  }
  catch(e){
    return[]
  }
},store=a=>{
  try{
    localStorage.setItem(KEY,JSON.stringify(a))
  }
  catch(e){
  }
};
const script=()=>['ஆமா','ஆமா','குமார்','மீனா','மாசம் எட்டாயிரம் வாரம் ஒரு நாள் லீவு விடுறதுக்கு பதினைந்து நாள் முன்னாடி சொல்லணும் advance ஐந்தாயிரம் எடுத்தேன்','தீபாவளிக்கு போனஸ்','ஆமா','ஆமா','என் அட்வான்ஸ் எவ்வளவு மீதி?','இந்த மாசம் ஆயிரம் பிடிச்சாங்க','ஆமா','என் அட்வான்ஸ் எவ்வளவு மீதி?'];
/* ---- numbers ---- */
const TH={
  'இரண்டாயிரம்':2,'ரெண்டாயிரம்':2,'மூவாயிரம்':3,'மூணாயிரம்':3,'நாலாயிரம்':4,'நான்காயிரம்':4,'ஐயாயிரம்':5,'ஐந்தாயிரம்':5,'அஞ்சாயிரம்':5,'ஆறாயிரம்':6,'ஏழாயிரம்':7,'எட்டாயிரம்':8,'ஒன்பதாயிரம்':9,'பத்தாயிரம்':10
};
const SM={
  'ஒன்று':1,'ஒண்ணு':1,'இரண்டு':2,'ரெண்டு':2,'மூன்று':3,'மூணு':3,'நான்கு':4,'நாலு':4,'ஐந்து':5,'அஞ்சு':5,'ஆறு':6,'ஏழு':7,'எட்டு':8,'ஒன்பது':9,'ஒம்பது':9,'பத்து':10,'பதினைந்து':15,'பதினஞ்சு':15,'இருபது':20,'முப்பது':30,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,fifteen:15
};
function nums(t){
  t=t.toLowerCase();
  t=t.replace(/(ஒன்றரை|ஒண்ணரை)\s*(ஆயிரம்|thousand)/g,' 1500 ').replace(/(ரெண்டரை|இரண்டரை)\s*(ஆயிரம்|thousand)/g,' 2500 ').replace(/(மூணரை|மூன்றரை)\s*(ஆயிரம்|thousand)/g,' 3500 ');
  for(const[k,v]of Object.entries(TH))t=t.split(k).join(' '+v*1000+' ');
  for(const[k,v]of Object.entries(SM).sort((a,b)=>b[0].length-a[0].length))t=/^[a-z]/.test(k)?t.replace(new RegExp('\\b'+k+'\\b','g'),' '+v+' '):t.split(k).join(' '+v+' ');
  return t.replace(/(\d+)\s*(ஆயிரம்|thousand)/g,(m,a)=>' '+a*1000+' ').replace(/ஐநூறு/g,' 500 ').replace(/ஆயிரம்/g,' 1000 ')
}
const numsOf=t=>[...nums(t).matchAll(/\d[\d,]*/g)].map(m=>+m[0].replace(/,/g,''));
const H=['','நூறு','இருநூறு','முந்நூறு','நானூறு','ஐநூறு','அறுநூறு','எழுநூறு','எண்ணூறு','தொள்ளாயிரம்'],T=['','ஆயிரம்','இரண்டாயிரம்','மூவாயிரம்','நான்காயிரம்','ஐந்தாயிரம்','ஆறாயிரம்','ஏழாயிரம்','எட்டாயிரம்','ஒன்பதாயிரம்'],D=['பூஜ்யம்','ஒன்று','இரண்டு','மூன்று','நான்கு','ஐந்து','ஆறு','ஏழு','எட்டு','ஒன்பது'];
const inr=n=>'₹'+n.toLocaleString('en-IN'),dig=n=>[...String(n)].map(c=>D[c]).join(', '),words=n=>n<10000&&n%100==0?(T[n/1000|0]+' '+H[n%1000/100|0]).trim():dig(n);
const PL={
  month:'மாதம்',week:'வாரம்',day:'நாள்'
};
const period=t=>/மாத|மாச|month/i.test(t)?'month':/வார|week/i.test(t)?'week':/தின|நாள்|day/i.test(t)?'day':null;
/* ---- parsing ---- */
function parse(raw){
  const t=nums(raw),o={
  };
  for(const m of t.matchAll(/\d[\d,]*/g)){
    const v=+m[0].replace(/,/g,''),i=m.index,e=i+m[0].length,bf=t.slice(Math.max(0,i-16),i),af=t.slice(e,e+22);
    if(/அட்வான்ஸ்|advance|முன்பணம்/.test(bf+' '+af.slice(0,12)))o.advance_amount=v;
    else if(v<=90&&/^\s*(நாள்|நாளு|நாட்கள்|days?)/.test(af)&&!/லீவு|விடுமுறை|\boff\b|leave/.test(af))o.notice_days=v;
    else if(v>=100&&o.wage_amount==null)o.wage_amount=v
  }
  const p=/மாசம்|மாதம்|month|monthly/i.test(raw)?'month':/வாரத்துக்கு|per week|weekly/i.test(raw)?'week':/தினம்|நாளைக்கு|per day|daily/i.test(raw)?'day':null;
  if(p)o.wage_period=p;
  if(/(வாரம்|week)[\s\S]*?(லீவு|விடுமுறை|leave|\boff\b)/i.test(raw))o.weekly_off='வாரம் ஒரு நாள்';
  if(/போனஸ்|bonus|பொனஸ்/i.test(raw)){
    const oc=raw.match(/தீபாவளி|பொங்கல்|diwali|pongal/i);
    o.bonus=(oc?({diwali:'தீபாவளி',pongal:'பொங்கல்'}[oc[0].toLowerCase()]||oc[0])+' ':'')+'போனஸ்'
  }
  return o
}
const merge=(r,p)=>{
  for(const k in p)if(p[k]!=null)r[k]=p[k]
};
function correct(r,raw){
  const n=numsOf(raw);
  if(n.length>=2){
    const old=n[0],nw=n[n.length-1];
    for(const k of['wage_amount','advance_amount','notice_days'])if(r[k]===old||r[k]===old*1000){
      r[k]=nw;
      return
    }
  }
  merge(r,parse(raw))
}
const YES=/ஆமா|ஆம்|சரி|yes|haan|ஓகே|\bok\b/i,NO=/இல்ல|வேண்டாம்|\bno\b|தவறு/i,isNo=t=>NO.test(t),isYes=t=>!isNo(t)&&YES.test(t);
const sentence=r=>{
  const a=[];
  if(r.wage_amount)a.push(`சம்பளம் ${PL[r.wage_period]||''} ${words(r.wage_amount)} ரூபாய்`);
  if(r.weekly_off)a.push(r.weekly_off+' விடுமுறை');
  if(r.notice_days)a.push(`${r.notice_days} நாள் முன்னறிவிப்பு`);
  if(r.advance_amount)a.push(`முன்பணம் ${words(r.advance_amount)} ரூபாய்`);
  if(r.bonus)a.push(r.bonus);
  return a.join('. ')+'.'
};
const digitsLine=r=>[r.wage_amount,r.advance_amount].filter(Boolean).map(n=>dig(n)).join('. ');
/* ---- voice ---- */
const ui=(s,c)=>{
  if(s)$('step').textContent=s;
  if(c!=null)$('cap').textContent=c
};
function say(t){
  last=t;
  $('cap').textContent=t;
  $('mic').className='';
  return new Promise(res=>{if(!window.speechSynthesis)return res();speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t),d=setTimeout(res,Math.max(2500,t.length*160));u.lang='ta-IN';u.rate=.85;u.onend=u.onerror=()=>{clearTimeout(d);res()};speechSynthesis.speak(u)})
}
function listen(){
  $('mic').className='live';
  if(demo)return sleep(700).then(()=>DEMO.length?{text:DEMO.shift(),conf:.9}:{silence:true});
  return new Promise(res=>{const r=new SR();r.lang=lang;let done=0;const fin=v=>{if(!done){done=1;clearTimeout(t);res(v)}},t=setTimeout(()=>{try{r.stop()}catch(e){}setTimeout(()=>fin({silence:true}),400)},6000);
r.onresult=e=>{const a=e.results[0][0];fin({text:a.transcript,conf:a.confidence||.8})};
r.onerror=e=>{if(e.error==='language-not-supported')lang='en-IN';fin(/not-allowed/.test(e.error)?{blocked:true}:{silence:true})};
r.onend=()=>fin({silence:true});try{r.start()}catch(e){fin({silence:true})}})
}
const tap=()=>new Promise(r=>{tapWait=r;$('mic').className='pause';$('cap').textContent='தொடர மைக்கைத் தொடுங்கள்'});
async function ask(q,o={}){
  let fails=0,quiet=0;
  $('hint').hidden=true;
  await say(q);
  for(;;){
    const r=await listen();
    if(r.blocked){
      demo=true;
      DEMO=script();
      $('demo').textContent='டெமோ: ஆன்';
      await say('மைக் இல்லை, டெமோ முறைக்கு மாறுகிறேன்.');
      continue
    }
    if(r.silence){
      if(++quiet>=3){
        quiet=0;
        await tap();
        await say(q)
      }
      else await say('கேட்டுக்கிட்டு இருக்கேன், சொல்லுங்க.');
      continue
    }
    if(r.conf<.6&&!o.loose){
      if(o.ok&&o.ok(r.text)){
        await say('நான் புரிஞ்சுக்கிட்டது இது.');
        return r
      }
      $('hint').hidden=false;
      await say('சத்தம் தெளிவா கேட்கல, திரும்பச் சொல்லுங்க');
      if(++fails>=2){
        $('hint').hidden=true;
        return{
          text:'',noisy:true
        }
      }
      continue
    }
    $('hint').hidden=true;
    return r
  }
}
async function yn(q){
  for(;;){
    const r=await ask(q,{loose:1});
    if(isNo(r.text))return false;
    if(isYes(r.text))return true;
    await say('ஆமா அல்லது இல்லை என்று சொல்லுங்க.')
  }
}
/* ---- flow ---- */
function facts(r,extra){
  const f=$('facts');
  f.hidden=false;
  f.replaceChildren();
  const add=(i,t)=>{
    const d=document.createElement('div');
    d.textContent=i+' '+t;
    f.append(d)
  };
  if(r.wage_amount)add('💰',`${inr(r.wage_amount)} / ${PL[r.wage_period]||''}`);
  if(r.weekly_off)add('📅',r.weekly_off);
  if(r.notice_days)add('🔔',r.notice_days+' நாள்');
  if(r.advance_amount)add('🤝',inr(r.advance_amount));
  if(r.bonus)add('🎁',r.bonus);
  if(extra)add('🗓️',extra)
}
async function conflict(r,p){
  for(const k of['wage_amount','advance_amount','notice_days'])if(p[k]!=null&&r[k]!=null&&p[k]!==r[k]){
    let v;
    do{
      const x=await ask('நீங்க ரெண்டு பேரும் வேற வேற சொன்னீங்க. எது சரி?',{loose:1});
      v=numsOf(x.text)[0]
    }
    while(v==null);
    if(k!=='notice_days'&&v<100)v*=1000;
    p[k]=r[k]=v
  }
}
async function missing(r){
  ui('கேள்வி');
  while(r.wage_amount==null){
    const v=numsOf((await ask('சம்பளம் எவ்வளவு?',{loose:1})).text)[0];
    if(v!=null)r.wage_amount=v<100?v*1000:v
  }
  while(!r.wage_period)r.wage_period=period((await ask('சம்பளம் மாதமா, வாரமா, தினமா?',{loose:1})).text);
  while(r.notice_days==null){
    const v=numsOf((await ask('எத்தனை நாள் முன்னாடி சொல்லணும்?',{loose:1})).text)[0];
    if(v!=null)r.notice_days=v
  }
}
async function ynFill(r){
  ui('ஆமா / இல்லை');
  r.wage_period=await yn('சம்பளம் மாதமா?')?'month':await yn('சம்பளம் வாரமா?')?'week':'day';
  for(const v of[5000,6000,8000,10000,12000])if(await yn(`சம்பளம் ${words(v)} ரூபாயா?`)){
    r.wage_amount=v;
    break
  }
  if(await yn('வாரம் ஒரு நாள் விடுமுறையா?'))r.weekly_off='வாரம் ஒரு நாள்';
  for(const v of[7,15,30])if(await yn(`${v} நாள் முன்னறிவிப்பா?`)){
    r.notice_days=v;
    break
  }
}
async function guard(fn){
  if(busy)return;
  busy=true;
  $('facts').hidden=true;
  $('listenbtn').hidden=true;
  try{
    await fn()
  }
  catch(e){
    console.error(e);
    ui('','ஏதோ தவறு. மைக்கைத் தொடுங்கள்.')
  }
  busy=false;
  $('mic').className=''
}
async function flow(){
  const tr=[],r={
    parties:[],wage_amount:null,wage_period:null,weekly_off:null,notice_days:null,advance_amount:null,bonus:null,other_terms:[],missing_fields:[]
  },P=r.parties;
  ui('ஒப்புதல்');
  await say('வணக்கம், நான் வாய்மொழி. நீங்கள் இருவரும் ஒரு பேச்சை உறுதி செய்ய விரும்புகிறீர்களா? இருவரும் ஆமா சொன்னால் மட்டுமே பதிவு செய்வேன்.');
  for(const w of['முதலாமவர்','இரண்டாமவர்']){
    $('who').textContent=w;
    if(!await yn(`${w}, ஆமா?`)){
      await say('சரி, எதுவும் பதிவு செய்யவில்லை.');
      $('who').textContent='';
      return
    }
  }
  ui('பெயர்');
  for(const w of['முதலாமவர்','இரண்டாமவர்']){
    $('who').textContent=w;
    const n=(await ask('உங்கள் பெயரைச் சொல்லுங்கள்.',{loose:1})).text.trim().slice(0,30)||w;
    P.push(n);
    await say('உங்கள் பெயர் '+n)
  }
  ui('ஒப்பந்தம்');
  $('who').textContent=P[0];
  const a=await ask(`${P[0]}, பேசி முடிவு செய்ததைச் சொல்லுங்கள்: சம்பளம், விடுமுறை, முன்னறிவிப்பு.`,{ok:t=>Object.keys(parse(t)).length});
  if(a.noisy)await ynFill(r);
  else{
    tr.push(a.text);
    merge(r,parse(a.text))
  }
  $('who').textContent=P[1];
  const b=await ask(`${P[1]}, சேர்க்க ஏதாவது இருந்தால் சொல்லுங்கள்.`,{loose:1});
  tr.push(b.text);
  if(!isNo(b.text)){
    const p=parse(b.text);
    await conflict(r,p);
    merge(r,p);
    if(!Object.keys(p).length)r.other_terms.push(b.text)
  }
  let conf,ok=false;
  while(!ok){
    await missing(r);
    conf={
    };
    ui('சரிபார்ப்பு');
    facts(r);
    await say(sentence(r)+' எண்கள்: '+digitsLine(r));
    ok=true;
    for(const i of[0,1]){
      $('who').textContent=P[i];
      ui('உறுதி');
      if(await yn(`${P[i]}, இதை ஏற்கிறீர்களா? ஆமா, இல்லையா?`))conf[P[i]]=new Date().toISOString();
      else{
        const x=await ask('என்ன தவறு?',{loose:1});
        tr.push(x.text);
        correct(r,x.text);
        ok=false;
        break
      }
    }
  }
  const rec={
    id:Date.now(),ts:new Date().toISOString(),...r,confirmations:conf,transcript:tr,deductions:[]
  };
  store([rec,...load()]);
  ui('பதிவு');
  $('who').textContent='';
  facts(r,new Date().toLocaleDateString('ta-IN'));
  $('listenbtn').hidden=false;
  await say('சரி, இன்றைய தேதியுடன் பதிவு செய்துவிட்டேன்.')
}
async function query(){
  const rs=load();
  if(!rs.length)return flow();
  const r=rs[0];
  ui('கேள்வி');
  $('who').textContent='';
  const t=(await ask('என்ன தெரிஞ்சுக்கணும்?',{loose:1})).text,paid=()=>r.deductions.reduce((s,d)=>s+d.amt,0);
  if(/பிடி|deduct/i.test(t)){
    let v=numsOf(t)[0];
    if(v==null)return say('எவ்வளவு பிடித்தார்கள்?');
    if(v<100)v*=1000;
    if(await yn(`${words(v)} ரூபாய் பிடித்தார்கள். சரியா?`)){
      r.deductions.push({amt:v,ts:new Date().toISOString()});
      rs[0]=r;
      store(rs);
      await say(`பதிவு செய்தேன். முன்பணத்தில் மீதி ${words(r.advance_amount-paid())} ரூபாய்.`)
    }
  }
  else if(/அட்வான்ஸ்|advance|மீதி|balance/i.test(t))await say(r.advance_amount?`முன்பணம் ${words(r.advance_amount)} ரூபாயில் மீதி ${words(r.advance_amount-paid())} ரூபாய்.`:'முன்பணம் எதுவும் பதிவில் இல்லை.');
  else if(/நோட்டீஸ்|notice|முன்னறிவிப்பு/i.test(t))await say(`${r.notice_days} நாள் முன்னறிவிப்பு.`);
  else if(/கடைசி|last|சொல்லு/i.test(t)){
    facts(r);
    await say(sentence(r))
  }
  else await say('புரியல. அட்வான்ஸ், நோட்டீஸ், கடைசி பேச்சு — இதில் கேளுங்க.')
}
/* ---- wiring ---- */
$('mic').onclick=()=>{
  if(tapWait){
    const f=tapWait;
    tapWait=null;
    f();
    return
  }
  guard(query)
};
$('new').onclick=()=>guard(flow);
$('replay').onclick=()=>last&&say(last);
$('listenbtn').onclick=()=>{
  const r=load()[0];
  if(r)say(sentence(r))
};
$('demo').onclick=()=>{
  demo=!demo;
  if(demo)DEMO=script();
  $('demo').textContent=demo?'டெமோ: ஆன்':'டெமோ: ஆஃப்'
};
if(demo)DEMO=script();
$('demo').textContent=demo?'டெமோ: ஆன்':'டெமோ: ஆஃப்';
if(!SR)$('cap').textContent='இந்த போனில் குரல் அறிதல் இல்லை. டெமோ முறையில் இயங்கும். மைக்கைத் தொடுங்கள்.';
