function saveFile(name,data){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:name.endsWith('.csv')?'text/csv;charset=utf-8':'application/json'}));a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}

const $=id=>document.getElementById(id);
let S={items:[],sales:[],pays:[],days:[],custs:[],opening:[],rate:15000};
const save=()=>{if(window.cloudSave)window.cloudSave()};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const sym=c=>c==='USD'?'$':'ل.س';
const fmt=(n,c)=>(+n).toLocaleString('en-US',{maximumFractionDigits:c==='USD'?2:0})+' '+sym(c);
const esc=s=>String(s??'').replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
let sel=null,type='r',cur='USD',paidEdited=false;
function toast(m){const t=$('toast');t.textContent=m;t.style.display='block';setTimeout(()=>t.style.display='none',2200)}
$('nvLogout').onclick=()=>$('logout').click();
$('bellB').onclick=e=>{e.stopPropagation();$('bellBox').hidden=!$('bellBox').hidden};
document.addEventListener('click',e=>{const g=e.target.closest('#bellBox [data-go]');if(g){$('bellBox').hidden=true;const n=document.querySelector('#nav [data-t="'+g.dataset.go+'"]');n&&n.click();return}if(!e.target.closest('.bellW'))$('bellBox').hidden=true});
$('refB').onclick=()=>{const b=$('refB');b.classList.remove('spin');void b.offsetWidth;b.classList.add('spin');render();toast('تم التحديث')};
['who','ownTab'].forEach(i=>new MutationObserver(nvSync).observe($(i),{childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:['hidden']}));nvSync();
$('rate').value=S.rate;$('rate').onchange=()=>{S.rate=+$('rate').value||S.rate;save();calc(true)};
// tabs
$('nav').onclick=e=>{const b=e.target.closest('button[data-t]');if(!b)return;
 document.querySelectorAll('#nav button[data-t]').forEach(x=>x.classList.toggle('on',x===b));
 ['own','sup','ov','sale','stock','debt','cust','rep','log','sub'].forEach(t=>$('t-'+t).hidden=t!==b.dataset.t);hdTitle(b);render();if(b.dataset.og){const g=document.querySelector('#ownSeg [data-v="'+b.dataset.og+'"]');g&&g.click()}};
// segmented
function seg(id,fn){$(id).onclick=e=>{const b=e.target.closest('button');if(!b)return;$(id).querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));fn(b.dataset.v)}}
seg('typeSeg',v=>{type=v;calc(true)});seg('curSeg',v=>{cur=v;calc(true)});
// combo search
function showDD(){const k=$('q').value.trim().toLowerCase();
 window._lk=k;const tf=$('tf').value,l=S.items.filter(i=>(i.name.toLowerCase().includes(k)||(i.im||'').toLowerCase().includes(k))&&(!tf||i.t===tf));
 $('dd').innerHTML=l.length?l.map(i=>`<div data-id="${i.id}"><span>${esc(i.name)}</span><small>متوفر: ${i.q}</small></div>`).join(''):'<div style="cursor:default">لا توجد نتائج – اضغط + لإضافة صنف</div>';
 $('dd').style.display='block'}
$('q').oninput=()=>{sel=null;showDD()};$('q').onfocus=showDD;
$('dd').onclick=e=>{const d=e.target.closest('[data-id]');if(!d)return;sel=S.items.find(i=>i.id===d.dataset.id);if(window._lk&&(sel.im||'').toLowerCase().split(/[\s,;،]+/).includes(window._lk))$('imei').value=window._lk.toUpperCase();$('q').value=sel.name;$('dd').style.display='none';calc(true)};
document.addEventListener('click',e=>{if(!e.target.closest('.combo'))$('dd').style.display='none'});
// pricing
function calc(reset){
 if(reset&&sel){const b=type==='w'?sel.w:sel.r,ic=sel.c||'USD';let v=ic===cur?b:(cur==='SYP'?b*S.rate:b/S.rate);$('price').value=cur==='USD'?+(+v).toFixed(2):Math.round(v)}
 $('uc').textContent='('+sym(cur)+')';$('priceSym').textContent=sym(cur);$('paidSym').textContent=sym(cur);$('stk').textContent=sel?'المتوفر في المخزون: '+((S.items.find(i=>i.id===sel.id)||sel).q):'';
 const t=rd((+$('price').value||0)*(Math.floor(+$('qty').value)||0),cur);$('total').textContent=fmt(t,cur);
 if(reset||!paidEdited)$('paid').value=t||'';
 const r=rd(t-(+$('paid').value||0),cur);$('rem').textContent=r>0?'المتبقي دين على الزبون: '+fmt(r,cur):'';$('dueBox').hidden=!(r>0);
}
$('price').oninput=()=>{paidEdited=false;calc()};$('qty').oninput=()=>{paidEdited=false;calc()};
$('qMinus').onclick=()=>{$('qty').value=Math.max(1,(Math.floor(+$('qty').value)||1)-1);paidEdited=false;calc()};$('qPlus').onclick=()=>{$('qty').value=(Math.floor(+$('qty').value)||0)+1;paidEdited=false;calc()};
$('paid').oninput=()=>{paidEdited=true;calc()};
// new item modal
const open=id=>$(id).classList.add('on'),closeAll=()=>document.querySelectorAll('.modal').forEach(m=>m.classList.remove('on'));
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=closeAll);
$('addItem').onclick=$('addItem2').onclick=()=>{$('nn').value=$('q').value;open('mItem')};
let ncur='USD';seg('nCurSeg',v=>ncur=v);
$('nSave').onclick=()=>{const n=$('nn').value.trim();if(!n)return toast('أدخل اسم الصنف');
 const it={id:uid(),name:n,t:$('nt').value.trim(),c:ncur,k:rd($('nk').value,ncur),r:+$('nr').value||0,w:+$('nw').value||0,q:+$('nq').value||0,im:$('nim').value.trim()};
 S.items.push(it);save();closeAll();['nn','nt','nk','nr','nw','nim'].forEach(i=>$(i).value='');$('nq').value=1;
 sel=it;$('q').value=n;calc(true);render();toast('تمت إضافة الصنف')};
// save sale
$('save').onclick=()=>{
 if(!sel)return toast('اختر الصنف أولاً');
 const it=S.items.find(i=>i.id===sel.id)||sel;
 const qty=Math.floor(+$('qty').value),price=rd($('price').value,cur),total=rd(price*qty,cur),cust=normName($('cust').value);
 let paid=rd($('paid').value,cur);
 if(!(qty>0)||!(price>=0))return toast('تحقق من الكمية والسعر');
 if(qty>it.q)return toast('الكمية المتوفرة من هذا الصنف '+it.q+' فقط');
 if(paid>total)paid=total;
 if(paid<total&&!cust)return toast('اكتب اسم الزبون لتسجيل الدين');
 const ic=it.c||'USD',k=+it.k||0,uc=rd(ic===cur?k:(cur==='SYP'?k*S.rate:k/S.rate),cur);
 it.q-=qty;
 S.sales.push({id:uid(),d:Date.now(),iid:it.id,item:it.name,t:it.t||'',qty,type,cur,price,total,paid,cust,rate:S.rate,uc,note:$('note').value.trim(),imei:$('imei').value.trim(),...(paid<total&&$('due').value?{dueDate:$('due').value}:{})});
 if(cust)ensureCust(cust);
 save();toast('تم حفظ العملية');
 sel=null;['q','cust','note','price','paid','imei','due'].forEach(i=>$(i).value='');$('qty').value=1;paidEdited=false;calc();render()};
let warned=false;function confirmStock(){if(warned){warned=false;return true}warned=true;toast('الكمية أكبر من المخزون – اضغط حفظ مرة أخرى للمتابعة');return false}
// debts
function debts(){const m={};
 S.sales.forEach(s=>{const r=rd(s.total-s.paid,s.cur);if(r>0&&s.cust){(m[s.cust]=m[s.cust]||{USD:0,SYP:0})[s.cur]+=r}});
 S.pays.forEach(p=>{(m[p.cust]=m[p.cust]||{USD:0,SYP:0})[p.cur]-=p.amt});
 (S.opening||[]).forEach(o=>{(m[o.c]=m[o.c]||{USD:0,SYP:0})[o.cur]+=o.amt});
 Object.keys(m).forEach(k=>{m[k].USD=rd(m[k].USD,'USD');m[k].SYP=rd(m[k].SYP,'SYP')});return m}
let payFor=null;
$('debtB').onclick=e=>{const b=e.target.closest('[data-c]');if(!b)return;payFor={c:b.dataset.c,cur:b.dataset.u};
 $('payWho').textContent=payFor.c+' – '+(payFor.cur==='USD'?'دولار':'ليرة سورية');$('payAmt').value='';open('mPay')};
$('paySave').onclick=()=>{const cu=payFor.cur,a=rd($('payAmt').value,cu),bal=rd((((debts()[payFor.c]||{})[cu])||0),cu);
 if(!(a>0))return toast('أدخل المبلغ');
 if(a>bal)return toast('المبلغ أكبر من الرصيد المتبقي ('+fmt(bal,cu)+')');
 S.pays.push({id:uid(),d:Date.now(),cust:payFor.c,cur:cu,amt:a});save();closeAll();render();toast('تم تسجيل الدفعة')};
// render
function renderSaleLog(){
 const L=S.sales.slice().reverse().slice(0,30);
 $('saleLog').innerHTML=L.length?L.map((s,i)=>{const r=s.total-s.paid;return `<div class="sl"><div class="sh"><b>${esc(s.item)} ×${s.qty}</b><span class="tag">${s.type==='w'?'جملة':'مفرق'}</span></div><div class="dt">${new Date(s.d).toLocaleString('ar-SY',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})}</div><dl><div><dt>العملة</dt><dd>${s.cur==='USD'?'دولار':'ليرة سورية'}</dd></div><div><dt>سعر الوحدة</dt><dd>${fmt(s.price,s.cur)}</dd></div><div><dt>الإجمالي</dt><dd>${fmt(s.total,s.cur)}</dd></div><div><dt>المدفوع</dt><dd>${fmt(s.paid,s.cur)}</dd></div><div><dt>المتبقي (دين)</dt><dd class="${r>0?'low':''}">${r>0?fmt(r,s.cur):'لا يوجد'}</dd></div><div><dt>الزبون</dt><dd>${esc(s.cust)||'—'}</dd></div>${s.note?`<div class="full"><dt>ملاحظات</dt><dd>${esc(s.note)}</dd></div>`:''}</dl></div>`}).join(''):'<div class="empty">لم تُسجَّل أي عملية بيع بعد.</div>';
}
let eId=null,dId=null;
const pcs=(D,c)=>rd(D.filter(s=>s.cur===c).reduce((a,s)=>a+s.paid,0)+S.pays.filter(p=>!p.adj&&p.cur===c&&p.d>=(S.dayStart||0)).reduce((a,p)=>a+p.amt,0),c);
function dayList(){return S.sales.filter(s=>s.d>=(S.dayStart||0))}
function saleRow(s){const r=remOf(s),d=new Date(s.d),on=cx===s.id;return `<tr><td><b>${esc(s.item)}</b>${s.imei?'<small class="mut" dir="ltr">IMEI: '+esc(s.imei)+'</small>':''}${s.t?'<small><span class="tag">'+esc(s.t)+'</span></small>':''}${s.note?'<small class="mut">📝 '+esc(s.note)+'</small>':''}</td><td><span class="tag">${s.type==='w'?'جملة':'مفرق'}</span></td><td>${s.qty}</td><td>${fmt(s.price,s.cur)}</td><td><b>${fmt(s.total,s.cur)}</b></td><td>${fmt(s.paid,s.cur)}${r>0?'<small class="low">متبقي '+fmt(r,s.cur)+'</small>':''}${later(s,r)}</td><td${s.cust?` data-cn="${esc(s.cust)}" style="cursor:pointer;color:var(--pri)"`:''}>${esc(s.cust)||'—'}</td><td class="mut">${d.toLocaleDateString('en-GB',{day:'2-digit',month:'2-digit',year:'2-digit'})}<br>${d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}</td><td class="acts"><button class="btn s wa" data-wa="${s.id}" title="إرسال الفاتورة عبر واتساب">${WA_IC}</button> <button class="btn s g" data-e="${s.id}" title="تعديل">✏️</button> <button class="btn s d${on?' on':''}" data-x="${s.id}" title="حذف">${on?'تأكيد؟':'🗑'}</button></td></tr>`}
function saleTable(){const D=dayList(),all=D.slice().reverse().slice(0,50),q=($('saleQ').value||'').trim().toLowerCase();
 const L=q?all.filter(s=>[s.item,s.cust,s.imei,s.note,s.t].some(v=>String(v||'').toLowerCase().includes(q))):all;
 $('dayFrom').textContent=S.dayStart?'بدأ اليوم: '+new Date(S.dayStart).toLocaleString('en-GB',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'';
 $('dayTxt').innerHTML='اليوم الحالي: <b>'+D.length+'</b> عمليات • المقبوض: '+fmt(cashDay('USD'),'USD')+' • '+fmt(cashDay('SYP'),'SYP');
 const tu=D.filter(s=>s.cur==='USD').reduce((a,s)=>a+s.total,0),ts=D.filter(s=>s.cur==='SYP').reduce((a,s)=>a+s.total,0);
 $('saleStat').textContent='المبيعات: '+D.length+' | الإجمالي: '+fmt(tu,'USD')+(ts?' + '+fmt(ts,'SYP'):'');
 $('saleT').innerHTML=L.map(saleRow).join('');
 $('saleEmpty').innerHTML=L.length?'':(D.length?'<div class="saleEmpty"><div class="mut">لا توجد نتائج مطابقة.</div></div>':'<div class="saleEmpty"><div class="big">🛒</div><b>لا توجد مبيعات مسجلة لليوم بعد.</b><div class="mut">ستظهر العمليات هنا فور حفظ أول عملية بيع.</div><button type="button" class="btn s g" data-golog="1" style="margin-top:12px;width:auto">السجل الكامل في تبويب «السجل»</button></div>')}
$('saleQ').oninput=saleTable;
document.addEventListener('click',e=>{if(e.target.closest('[data-golog]')){const b=document.querySelector('#nav [data-t="log"]');b&&b.click()}});
function saleTableOld2(){const L=S.sales.slice().reverse().slice(0,50);
 $('saleT').innerHTML=L.map(s=>{const r=s.total-s.paid,d=new Date(s.d);return `<tr><td class="mut">${d.toLocaleDateString('en-GB')}<br>${d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}</td><td>${esc(s.item)}${s.t?'<br><span class="tag">'+esc(s.t)+'</span>':''}</td><td><span class="tag">${s.type==='w'?'جملة':'مفرق'}</span></td><td>${s.qty}</td><td>${fmt(s.price,s.cur)}</td><td><b>${fmt(s.total,s.cur)}</b></td><td>${fmt(s.paid,s.cur)}</td><td class="${r>0?'low':''}">${r>0?fmt(r,s.cur):'—'}${later(s,r)}</td><td${s.cust?` data-cn="${esc(s.cust)}" style="cursor:pointer;color:var(--pri)"`:''}>${esc(s.cust)||'—'}</td><td class="mut">${esc(s.note)||'—'}</td><td><div class="row" style="gap:6px;flex-wrap:nowrap"><button class="btn s g" data-e="${s.id}">تعديل</button><button class="btn s d" data-d="${s.id}">إلغاء</button></div></td></tr>`}).join('')||'<tr><td colspan="11" class="empty">لا توجد مبيعات بعد. ستظهر هنا بعد أول عملية.</td></tr>'}
$('saleT').onclick=e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.e){const s=S.sales.find(x=>x.id===b.dataset.e);if(!s)return;eId=s.id;
  $('eWho').textContent=s.item+' – '+(s.cur==='USD'?'دولار':'ليرة سورية');
  $('eq').value=s.qty;$('ep').value=s.price;$('epd').value=s.paid;$('ec').value=s.cust||'';$('en').value=s.note||'';open('mEdit')}
 else if(b.dataset.d){const s=S.sales.find(x=>x.id===b.dataset.d);if(!s)return;dId=s.id;
  $('dTxt').textContent='سيتم حذف عملية بيع «'+s.item+'» بمبلغ '+fmt(s.total,s.cur)+'، وإعادة الكمية إلى المخزون، وإلغاء أي دين متعلق بها.';open('mDel')}};
$('eSave').onclick=()=>{const s=S.sales.find(x=>x.id===eId);if(!s)return;
 const q=+$('eq').value,p=+$('ep').value,t=q*p,pd=Math.min(+$('epd').value||0,t),c=$('ec').value.trim();
 if(!(q>0)||!(p>=0))return toast('تحقق من الكمية والسعر');
 if(pd<t&&!c)return toast('اكتب اسم الزبون لتسجيل الدين');
 const it=S.items.find(i=>i.name===s.item);if(it)it.q-=q-s.qty;
 Object.assign(s,{qty:q,price:p,total:t,paid:pd,cust:c,note:$('en').value.trim()});
 save();closeAll();render();toast('تم تعديل العملية')};
$('dSave').onclick=()=>{const s=S.sales.find(x=>x.id===dId);if(!s)return;
 const it=S.items.find(i=>i.name===s.item);if(it)it.q+=s.qty;
 S.sales=S.sales.filter(x=>x.id!==dId);save();closeAll();render();toast('تم إلغاء العملية')};
function saleTableOld(){return;const L=S.sales.slice(-30).reverse(),n=S.sales.length;
 $('saleB').innerHTML=L.map((s,i)=>{const r=s.total-s.paid,d=new Date(s.d);return `<tr><td>${n-i}</td><td class="mut">${d.toLocaleDateString('en-GB')}<br>${d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}</td><td>${esc(s.item)}${s.t?'<br><span class="tag">'+esc(s.t)+'</span>':''}</td><td><span class="tag">${s.type==='w'?'جملة':'مفرق'}</span></td><td>${s.qty}</td><td>${fmt(s.price,s.cur)}</td><td><b>${fmt(s.total,s.cur)}</b></td><td>${fmt(s.paid,s.cur)}</td><td class="${r>0?'low':''}">${r>0?fmt(r,s.cur):'—'}${later(s,r)}</td><td${s.cust?` data-cn="${esc(s.cust)}" style="cursor:pointer;color:var(--pri)"`:''}>${esc(s.cust)||'—'}</td><td class="mut">${esc(s.note)||'—'}</td></tr>`}).join('')||'<tr><td colspan="11" class="empty">لا توجد مبيعات بعد. ستظهر هنا بعد أول عملية.</td></tr>'}
const HD_DATE=()=>new Date().toLocaleDateString('ar-u-nu-latn',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
function hdTitle(b){const ic=b.querySelector('.ic'),sp=b.querySelectorAll('span');if(!$('hdT'))return;$('hdT').textContent=sp[sp.length-1].textContent;if(ic)$('hdIc').textContent=ic.textContent}
function hdSync(){if(!$('hdD'))return;$('hdD').textContent=HD_DATE();
 const th=lowThr(),lw=S.items.filter(i=>i.q<=th).length,du=(typeof dueList==='function'?dueList().filter(x=>x.n<=0).length:0),rd=(S.repairs||[]).filter(r=>r.st==='ready').length,tot=lw+du+rd;
 $('bellN').hidden=!tot;$('bellN').textContent=tot>9?'9+':tot;
 const row=(n,txt,go)=>n?`<button data-go="${go}"><span>${txt}</span><b>${n}</b></button>`:'';
 $('bellBox').innerHTML=tot?row(lw,'⚠️ أصناف منخفضة','stock')+row(du,'⏰ ديون مستحقة','debt')+row(rd,'🔧 أجهزة جاهزة للتسليم','rep'):'<div class="none">لا توجد تنبيهات 🎉</div>'}
function repDot(){const d=$('repDot');if(d)d.hidden=!(S.repairs||[]).some(r=>r.st==='ready')}
function nvSync(){const o=!$('ownTab').hidden;$('nvName').textContent=$('who').textContent||'—';$('nvRole').textContent=o?'المالك 👑':'موظف';$('nvSt').textContent=o?'متصل • المسؤول':'متصل • مستخدم';document.querySelectorAll('.admOnly').forEach(e=>e.hidden=!o);if($('hdUN')){$('hdUN').textContent=$('who').textContent||'—';$('hdUR').textContent=o?'(المالك)':'(موظف)'}}
function render(){RM=remMap();DM=dueMap();dueAlerts();saleTable();repTable();lowAlerts();subUI();repDot();hdSync();dash();custTable();typesUI();audit();custInfo();
 $('custs').innerHTML=[...new Set([...S.sales.map(s=>s.cust),...(S.custs||[]).map(c=>c.name)].filter(Boolean))].map(c=>`<option value="${esc(c)}">`).join('');
 $('stockB').innerHTML=S.items.length?S.items.map(i=>`<tr><td>${esc(i.name)}${i.im?'<br><span class="mut" dir="ltr">IMEI: '+esc(i.im)+'</span>':''}</td><td>${i.t?'<span class="tag">'+esc(i.t)+'</span>':'—'}</td><td>${fmt(i.r,i.c||'USD')}</td><td>${fmt(i.w,i.c||'USD')}</td><td>${i.k?fmt(i.k,i.c||'USD'):'—'}</td><td><input type="number" value="${i.q}" data-q="${i.id}" style="width:74px;padding:6px" class="${i.q<=lowThr()?'low':''}"></td><td><div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn s g" data-ie="${i.id}">تعديل</button><button class="btn s d" data-di="${i.id}">حذف</button></div></td></tr>`).join(''):'<tr><td colspan="7" class="empty">لا توجد أصناف بعد. أضف أول صنف.</td></tr>';
 const m=debts(),rows=[];
 Object.keys(m).forEach(c=>['USD','SYP'].forEach(u=>{if(m[c][u]>0.001&&dueOK(c,u))rows.push(`<tr><td data-cn="${esc(c)}" style="cursor:pointer;color:var(--pri)">${esc(c)}</td><td class="low">${fmt(m[c][u],u)}</td>${dueCell(c,u)}<td><div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn s wa" data-wr="${esc(c)}" data-wu="${u}" title="تذكير بالسداد عبر واتساب">${WA_IC} تذكير</button><button class="btn s wa" data-wac="${esc(c)}" title="إرسال كشف الحساب عبر واتساب">${WA_IC} كشف</button><button class="btn s g" data-c="${esc(c)}" data-u="${u}">تسديد</button><button class="btn s g" data-ec="${esc(c)}" data-eu="${u}">تعديل</button><button class="btn s d" data-dc="${esc(c)}" data-du="${u}">حذف</button></div></td></tr>`)}));
 $('debtB').innerHTML=rows.join('')||'<tr><td colspan="4" class="empty">لا توجد ديون مستحقة.</td></tr>';
 if($('saleB'))$('saleB').innerHTML=S.sales.slice().reverse().map(s=>{const d=new Date(s.d),r=s.total-s.paid;return `<tr><td class="mut">${d.toLocaleDateString('en-GB')}<br>${d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}</td><td>${esc(s.item)}${s.t?'<br><span class="tag">'+esc(s.t)+'</span>':''}</td><td><span class="tag">${s.type==='w'?'جملة':'مفرق'}</span></td><td>${s.qty}</td><td>${fmt(s.price,s.cur)}</td><td><b>${fmt(s.total,s.cur)}</b></td><td>${fmt(s.paid,s.cur)}</td><td class="${r>0?'low':''}">${r>0?fmt(r,s.cur):'—'}${later(s,r)}</td><td${s.cust?` data-cn="${esc(s.cust)}" style="cursor:pointer;color:var(--pri)"`:''}>${esc(s.cust)||'—'}</td><td class="mut">${esc(s.note)||'—'}</td></tr>`}).join('')||'<tr><td colspan="10" class="empty">لا توجد مبيعات مسجلة بعد.</td></tr>';
 const k=$('logq').value.trim().toLowerCase(),today=new Date().toDateString();
 const L=S.sales.slice().reverse().filter(s=>(s.item+' '+s.cust+' '+(s.imei||'')).toLowerCase().includes(k));
 $('logB').innerHTML=L.map(logRow).join('')||'<tr><td colspan="11" class="empty">لا توجد عمليات.</td></tr>';
 const td=dayList(),sm=c=>cashDay(c);
 debtLog();
 daysTable();
 $('sum').innerHTML=`<div>مقبوض اليوم (دولار)<b>${fmt(sm('USD'),'USD')}</b></div><div>مقبوض اليوم (ليرة)<b>${fmt(sm('SYP'),'SYP')}</b></div>`}
function debtLog(){const k=$('dlq').value.trim().toLowerCase(),cnt={},R=[];
 S.pays.filter(p=>!p.adj).slice().sort((a,b)=>a.d-b.d).forEach(p=>{const key=p.cust+'|'+p.cur;cnt[key]=(cnt[key]||0)+1;R.push({id:p.id,d:p.d,c:p.cust,cur:p.cur,amt:p.amt,n:cnt[key]})});
 const L=R.filter(r=>r.c.toLowerCase().includes(k)).reverse();
 $('dlogB').innerHTML=L.map(r=>{const d=new Date(r.d);return `<tr><td class="mut">${d.toLocaleDateString('en-GB')}<br>${d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}</td><td data-cn="${esc(r.c)}" style="cursor:pointer;color:var(--pri)">${esc(r.c)}</td><td>تسديد دين</td><td><b>${fmt(r.amt,r.cur)}</b></td><td>الدفعة ${r.n}</td><td><div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn s g" data-pe="${r.id}">تعديل</button><button class="btn s d" data-pd="${r.id}">حذف</button></div></td></tr>`}).join('')||'<tr><td colspan="6" class="empty">لا توجد دفعات مسددة بعد.</td></tr>'}
function debtLogOld(){const k=$('dlq').value.trim().toLowerCase(),R=[];
 S.sales.forEach(s=>{if(s.cust&&s.total>s.paid)R.push({d:s.d,c:s.cust,i:esc(s.item)+' ×'+s.qty+'<br><span class="low">متبقي '+fmt(s.total-s.paid,s.cur)+'</span>',cur:s.cur,paid:s.paid,pay:null})});
 S.pays.forEach(p=>R.push({d:p.d,c:p.cust,i:p.adj?(p.amt>0?'شطب / تخفيض الدين':'زيادة الدين'):'تسديد دفعة',cur:p.cur,paid:null,pay:p.amt}));
 const L=R.filter(r=>r.c.toLowerCase().includes(k)).sort((a,b)=>b.d-a.d);
 $('dlogB').innerHTML=L.map(r=>{const d=new Date(r.d);return `<tr><td class="mut">${d.toLocaleDateString('en-GB')}<br>${d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}</td><td>${esc(r.c)}</td><td>${r.i}</td><td>${r.paid!==null?fmt(r.paid,r.cur):'—'}</td><td>${r.pay!==null?'<b>'+fmt(Math.abs(r.pay),r.cur)+'</b>':'—'}</td></tr>`}).join('')||'<tr><td colspan="5" class="empty">لا توجد سجلات ديون بعد.</td></tr>'}
$('dlq').oninput=debtLog;
let pid=null;
$('dlogB').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 const id=b.dataset.pe||b.dataset.pd,p=S.pays.find(x=>x.id===id);if(!p)return;pid=id;
 if(b.dataset.pe){$('peWho').textContent=p.cur==='USD'?'دفعة بالدولار':'دفعة بالليرة السورية';$('pcn').value=p.cust;$('pca').value=p.amt;open('mPE')}
 else{$('pdTxt').textContent='سيتم حذف دفعة «'+p.cust+'» بمبلغ '+fmt(p.amt,p.cur)+' وسيعود هذا المبلغ إلى دين الزبون.';open('mPD')}});
$('peSave').onclick=()=>{const p=S.pays.find(x=>x.id===pid),n=$('pcn').value.trim(),a=+$('pca').value;if(!p)return;
 if(!n)return toast('اكتب اسم الزبون');if(!(a>0))return toast('أدخل مبلغاً صحيحاً');
 const free=rd((((debts()[p.cust]||{})[p.cur])||0)+p.amt,p.cur);if(n===p.cust&&a>free)return toast('المبلغ أكبر من الرصيد المتبقي ('+fmt(free,p.cur)+')');
 p.cust=normName(n);p.amt=rd(a,p.cur);save();closeAll();render();toast('تم تعديل الدفعة')};
$('pdOk').onclick=()=>{S.pays=S.pays.filter(x=>x.id!==pid);save();closeAll();render();toast('تم حذف الدفعة')};
// closed days: open / download / delete
const fdt=t=>new Date(t).toLocaleString('en-GB',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
const daySales=d=>d.sales||S.sales.filter(s=>s.d>=d.s&&s.d<=d.e);
function daysTable(){const A=(S.days||[]).map((d,i)=>({d,i})).reverse();
 $('daysB').innerHTML=A.map(({d,i})=>{const T=dayTot(d);return `<tr><td class="mut">${fdt(d.e)}</td><td>${T.n}</td><td>${fmt(T.USD,'USD')}</td><td>${fmt(T.SYP,'SYP')}</td><td><div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn s g" data-vo="${i}">فتح</button><button class="btn s g" data-vl="${i}">تحميل</button><button class="btn s d" data-vd="${i}">حذف</button></div></td></tr>`}).join('')||'<tr><td colspan="5" class="empty">لا توجد أيام مغلقة بعد.</td></tr>'}
const dRow=(s,act)=>{const r=remOf(s);return `<tr><td style="white-space:nowrap">${act?`<button class="btn s g" data-de="${s.id}">تعديل</button> <button class="btn s d" data-dx="${s.id}">حذف</button>`:''}</td><td class="mut">${new Date(s.d).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}</td><td>${esc(s.item)}${s.imei?'<br><span class="mut" dir="ltr">IMEI: '+esc(s.imei)+'</span>':''}${s.t?'<br><span class="tag">'+esc(s.t)+'</span>':''}</td><td>${s.type==='w'?'جملة':'مفرق'}</td><td>${s.qty}</td><td>${fmt(s.price,s.cur)}</td><td><b>${fmt(s.total,s.cur)}</b></td><td>${fmt(s.paid,s.cur)}</td><td class="${r>0?'low':''}">${r>0?fmt(r,s.cur):'—'}${later(s,r)}</td><td${s.cust?` data-cn="${esc(s.cust)}" style="cursor:pointer;color:var(--pri)"`:''}>${esc(s.cust)||'—'}</td><td class="mut">${esc(s.note)||'—'}</td></tr>`};
async function dlDay(d){if(!d)return;
 const dl={save:async o=>saveFile(o.filename,o.data)};
 if(!dl)return toast('التحميل غير متاح في هذا العرض');
 const q=v=>{v=String(v??'');if(/^[=+\-@]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'};
 const R=[['التاريخ','الصنف','النوع','الكمية','العملة','سعر الوحدة','الإجمالي','المدفوع','المتبقي','الزبون','ملاحظات']];
 daySales(d).forEach(s=>R.push([fdt(s.d),s.item,s.type==='w'?'جملة':'مفرق',s.qty,s.cur==='USD'?'دولار':'ليرة سورية',s.price,s.total,s.paid,s.total-s.paid,s.cust||'',s.note||'']));
 const data='\ufeff'+R.map(r=>r.map(q).join(',')).join('\r\n');
 try{await dl.save({filename:'sales-'+new Date(d.e).toISOString().slice(0,10)+'.csv',data});toast('تم تجهيز الملف')}catch(err){if(!err||err.code!=='declined')toast('تعذّر التحميل')}}
let vi=null;
$('daysB').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 const g=k=>b.dataset[k]!==undefined?S.days[+b.dataset[k]]:null;
 if(b.dataset.vo!==undefined){const d=g('vo');if(!d)return;vi=+b.dataset.vo;openDay(d)}
 else if(b.dataset.vl!==undefined)dlDay(g('vl'));
 else if(b.dataset.vd!==undefined){const d=g('vd');if(!d)return;vi=+b.dataset.vd;
  $('dxTxt').textContent=d.sales?'سيُحذف يوم '+fdt(d.e)+' وتفاصيل مبيعاته من الأرشيف نهائياً. المخزون والديون المرحّلة والدفعات لا تتأثر.':'سيُحذف ملخص يوم '+fdt(d.e)+' من الأيام المغلقة.';open('mDX')}});
$('dvDl').onclick=()=>dlDay(S.days[vi]);
$('dxOk').onclick=()=>{if(S.days&&S.days[vi])S.days.splice(vi,1);save();closeAll();render();toast('تم حذف اليوم المغلق')};
// items: edit / delete
let iId=null,icur='USD';seg('iCurSeg',v=>icur=v);
$('stockB').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.ie){const i=S.items.find(x=>x.id===b.dataset.ie);if(!i)return;iId=i.id;icur=i.c||'USD';
  $('iname').value=i.name;$('iim').value=i.im||'';$('itype').value=i.t||'';$('ik').value=i.k||'';$('ir').value=i.r;$('iw').value=i.w;$('iq').value=i.q;
  $('iCurSeg').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x.dataset.v===icur));open('mIE')}
 else if(b.dataset.di){const i=S.items.find(x=>x.id===b.dataset.di);if(!i)return;iId=i.id;
  $('idTxt').textContent='سيُحذف الصنف «'+i.name+'» من المخزون. تبقى مبيعاته السابقة في السجل.';open('mID')}});
$('iSave').onclick=()=>{const i=S.items.find(x=>x.id===iId),n=$('iname').value.trim();if(!i)return;if(!n)return toast('أدخل اسم الصنف');
 if(n!==i.name){S.sales.forEach(s=>{if(s.iid===i.id||s.item===i.name)s.item=n});(S.days||[]).forEach(d=>(d.sales||[]).forEach(s=>{if(s.iid===i.id||s.item===i.name)s.item=n}))}
 Object.assign(i,{name:n,im:$('iim').value.trim(),t:$('itype').value.trim(),c:icur,k:rd($('ik').value,icur),r:+$('ir').value||0,w:+$('iw').value||0,q:+$('iq').value||0});
 save();closeAll();render();toast('تم تعديل الصنف')};
$('iDel').onclick=()=>{S.items=S.items.filter(x=>x.id!==iId);if(sel&&sel.id===iId){sel=null;$('q').value=''}save();closeAll();render();toast('تم حذف الصنف')};
// debts: edit / delete
let dbt=null;
$('debtB').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.ec!==undefined){dbt={c:b.dataset.ec,cur:b.dataset.eu};$('dn').value=dbt.c;$('da').value=+(+debts()[dbt.c][dbt.cur]).toFixed(2);
  $('deDue').value=DM[dbt.c+'|'+dbt.cur]||'';$('deWho').textContent=dbt.cur==='USD'?'دين بالدولار':'دين بالليرة السورية';open('mDE')}
 else if(b.dataset.dc!==undefined){dbt={c:b.dataset.dc,cur:b.dataset.du};
  $('ddTxt').textContent='سيُشطب دين «'+dbt.c+'» البالغ '+fmt(debts()[dbt.c][dbt.cur],dbt.cur)+' ولن يظهر في الديون. تبقى عمليات البيع في السجل.';open('mDD')}});
$('deSave').onclick=()=>{const nn=normName($('dn').value),a=rd($('da').value,dbt.cur);if(!nn)return toast('اكتب اسم الزبون');if(!(a>=0))return toast('أدخل مبلغاً صحيحاً');
 if(nn!==dbt.c){(S.opening||[]).forEach(x=>{if(x.c===dbt.c)x.c=nn});S.sales.forEach(s=>{if(s.cust===dbt.c)s.cust=nn});S.pays.forEach(p=>{if(p.cust===dbt.c)p.cust=nn})}
 const cu=((debts()[nn]||{})[dbt.cur])||0,diff=rd(cu-a,dbt.cur);
 if(Math.abs(diff)>0.001)S.pays.push({id:uid(),d:Date.now(),cust:nn,cur:dbt.cur,amt:diff,adj:1});
 if(!setDue(nn,dbt.cur,$('deDue').value)&&$('deDue').value)setTimeout(()=>toast('لا توجد فاتورة مفتوحة لهذا الدين لتُحفَظ عليها التاريخ'),2400);save();closeAll();render();toast('تم تعديل الدين')};
$('ddSave').onclick=()=>{const b=((debts()[dbt.c]||{})[dbt.cur])||0;
 if(b>0)S.pays.push({id:uid(),d:Date.now(),cust:dbt.c,cur:dbt.cur,amt:b,adj:1});save();closeAll();render();toast('تم حذف الدين')};
// new day
$('newDay').onclick=()=>{const D=dayList();
 $('dayTxt2').innerHTML='عدد العمليات: <b>'+D.length+'</b><br>المقبوض بالدولار: <b>'+fmt(cashDay('USD'),'USD')+'</b><br>المقبوض بالليرة: <b>'+fmt(cashDay('SYP'),'SYP')+'</b><br>الديون المرحّلة (تبقى كما هي): <b>'+Object.keys(debts()).reduce((n,c)=>n+(debts()[c].USD>0.001)+(debts()[c].SYP>0.001),0)+'</b>';open('mDay')};
$('dayOk').onclick=()=>{(S.days||[]).forEach(d=>{if(!d.sales)d.sales=daySales(d)});
 const D=dayList(),dl=debts(),dd=[],ds=S.dayStart||0;
 Object.keys(dl).forEach(c=>['USD','SYP'].forEach(u=>{if(dl[c][u]>0.001)dd.push({c,cur:u,amt:dl[c][u]})}));
 if(S.sales.length||S.pays.length)(S.days=S.days||[]).push({id:uid(),s:D.length?D[0].d:Date.now(),e:Date.now(),n:D.length,usd:cashDay('USD'),syp:cashDay('SYP'),v2:1,sales:D.slice(),pays:S.pays.filter(p=>p.d>=ds),debts:dd});
 // ترحيل الديون: ما بقي على الزبائن من مبيعات اليوم يصبح رصيداً مرحّلاً، وتبقى الدفعات كما هي
 const op=S.opening=S.opening||[];S.custs=S.custs||[];
 S.sales.forEach(s=>{
  if(s.cust){const r=S.custs.find(c=>c.name===s.cust);if(!r)S.custs.push({id:uid(),name:s.cust,phone:'',d:s.d});else if(r.hid&&s.d>r.hid){delete r.hid;r.d=s.d}else if(!r.hid&&(r.d||0)<s.d)r.d=s.d}
  const r=rd(s.total-s.paid,s.cur);if(r>0&&s.cust){let o=op.find(x=>x.c===s.cust&&x.cur===s.cur);if(!o){o={id:uid(),c:s.cust,cur:s.cur,amt:0,t:Date.now()};op.push(o)}o.amt=rd(o.amt+r,s.cur)}});
 S.sales=[];S.dayStart=Date.now();save();closeAll();render();toast('بدأ يوم جديد – الديون والدفعات محفوظة')};
const _dayOkOld=()=>{const D=dayList();
 if(D.length)(S.days=S.days||[]).push({s:D[0].d,e:Date.now(),n:D.length,usd:cashDay('USD'),syp:cashDay('SYP')});
 S.dayStart=Date.now();save();closeAll();render();toast('بدأ يوم جديد')};
$('stockB').onchange=e=>{const id=e.target.dataset.q;if(!id)return;const i=S.items.find(x=>x.id===id);const v=Math.floor(+e.target.value);if(!(v>=0)){toast('أدخل كمية صحيحة (0 أو أكثر)');render();return}i.q=v;save();render()};
$('logq').oninput=render;
let cx=null,ed=null,edDay=null;
function logRow(s){const r=remOf(s),d=new Date(s.d),on=cx===s.id;return `<tr><td style="white-space:nowrap"><button class="btn s wa" data-wa="${s.id}" title="إرسال الفاتورة عبر واتساب">${WA_IC}</button> <button class="btn s g" data-e="${s.id}">تعديل</button> <button class="btn s d${on?' on':''}" data-x="${s.id}">${on?'تأكيد الحذف':'حذف'}</button></td><td class="mut">${d.toLocaleDateString('en-GB')}<br>${d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}</td><td>${esc(s.item)}${s.imei?'<br><span class="mut" dir="ltr">IMEI: '+esc(s.imei)+'</span>':''}${s.t?'<br><span class="tag">'+esc(s.t)+'</span>':''}</td><td><span class="tag">${s.type==='w'?'جملة':'مفرق'}</span></td><td>${s.qty}</td><td>${fmt(s.price,s.cur)}</td><td><b>${fmt(s.total,s.cur)}</b></td><td>${fmt(s.paid,s.cur)}</td><td class="${r>0?'low':''}">${r>0?fmt(r,s.cur):'—'}${later(s,r)}</td><td${s.cust?` data-cn="${esc(s.cust)}" style="cursor:pointer;color:var(--pri)"`:''}>${esc(s.cust)||'—'}</td><td class="mut">${esc(s.note)||'—'}</td></tr>`}
$('logB').onclick=e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.wa){waSale(b.dataset.wa);return}
 if(b.dataset.e){ed=S.sales.find(x=>x.id===b.dataset.e);edDay=null;if(!ed)return;$('eItem').textContent=ed.item;fillItemSel(ed);$('eType').value=ed.type;$('eCur').value=ed.cur;$('eQty').value=ed.qty;$('ePrice').value=ed.price;$('ePaid').value=ed.paid;$('eCust').value=ed.cust||'';$('eNote').value=ed.note||'';$('eImei').value=ed.imei||'';$('eDue').value=ed.dueDate||'';open('mEdit');return}
 const id=b.dataset.x;if(!id)return;
 if(cx!==id){cx=id;render();setTimeout(()=>{if(cx===id){cx=null;render()}},4000);return}
 const i=S.sales.findIndex(x=>x.id===id);if(i<0)return;const s=S.sales[i],it=S.items.find(x=>x.id===s.iid)||S.items.find(x=>x.name===s.item);
 S.sales.splice(i,1);if(s.cust&&((debts()[s.cust]||{})[s.cur]||0)<-0.001){S.sales.splice(i,0,s);cx=null;render();return toast('تعذّر الإلغاء: الزبون سدّد دفعات على هذه العملية. عدّل دفعاته أو احذفها أولاً')}if(it)it.q+=s.qty;cx=null;save();render();toast(it?'تم إلغاء العملية وإرجاع الكمية للمخزون':'تم إلغاء العملية (الصنف محذوف فلم تُرجَع الكمية)')};
$('eSave').onclick=()=>{const cu=$('eCur').value,q=Math.floor(+$('eQty').value),p=rd($('ePrice').value,cu),tt=rd(p*q,cu),c=normName($('eCust').value);let pd=rd($('ePaid').value,cu);
 if(!ed)return;
 if(!(q>0)||!(p>=0))return toast('تحقق من الكمية والسعر');
 if(pd>tt)pd=tt;if(pd<tt&&!c)return toast('اكتب اسم الزبون لتسجيل الدين');
 const it=itemOf(ed),sid=$('eItemSel').value,nit=sid?(S.items.find(x=>x.id===sid)||it):it;
 if(nit&&(nit===it?q-ed.qty:q)>nit.q)return toast('الكمية المتوفرة من هذا الصنف '+nit.q+' فقط');
 const bk={...ed};
 Object.assign(ed,{cur:cu,qty:q,price:p,total:tt,paid:pd,cust:c});if(edDay){carry(bk,-1);carry(ed,1)}
 const neg=[bk.cust,c].filter(Boolean).some(n=>{const b=debts()[n];return b&&(b.USD<-0.001||b.SYP<-0.001)});
 if(neg){if(edDay){carry(ed,-1);carry(bk,1)}Object.assign(ed,bk);return toast('تعذّر التعديل: سيصبح رصيد الزبون سالباً لأنه سدّد دفعات على هذه العملية')}
 if(nit!==it){if(it)it.q+=bk.qty;if(nit)nit.q-=q}else if(it)it.q+=bk.qty-q;
 let uc=bk.uc;if(nit&&nit!==it){const ic=nit.c||'USD',k=+nit.k||0;uc=rd(ic===cu?k:(cu==='SYP'?k*S.rate:k/S.rate),cu)}else if(bk.cur!==cu&&uc!=null){const r0=bk.rate||S.rate;uc=rd(cu==='SYP'?uc*r0:uc/r0,cu)}
 Object.assign(ed,{type:$('eType').value,uc,note:$('eNote').value.trim(),imei:$('eImei').value.trim(),dueDate:(pd<tt&&$('eDue').value)?$('eDue').value:undefined},nit&&nit!==it?{iid:nit.id,item:nit.name,t:nit.t||''}:{});
 if(c)ensureCust(c);
 const dd=edDay;if(dd){dd.n=dd.sales.length;const T=dayTot(dd);dd.usd=T.USD;dd.syp=T.SYP}
 save();closeAll();render();if(dd)openDay(dd);toast('تم تعديل العملية')};
$('saleT').onclick=$('logB').onclick;
// ===== ميزات: الصيانة، واتساب، IMEI، تنبيهات المخزون =====
var SHOP='المحاسب الذهبي',CC='963',WA_IC='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.04 2a9.9 9.9 0 0 0-8.5 14.9L2 22l5.25-1.38A9.9 9.9 0 1 0 12.04 2zm5.8 14.1c-.25.7-1.45 1.33-2 1.4-.52.07-1.17.1-1.9-.12a17 17 0 0 1-1.72-.64c-3.03-1.31-5-4.37-5.15-4.57-.15-.2-1.23-1.64-1.23-3.12s.78-2.2 1.05-2.5c.27-.3.6-.37.8-.37h.57c.18 0 .43-.07.67.52.25.6.85 2.07.92 2.22.07.15.12.32.02.52-.1.2-.15.32-.3.5-.15.17-.31.38-.45.51-.15.15-.3.31-.13.6.17.3.77 1.27 1.65 2.05 1.13 1 2.09 1.31 2.38 1.46.3.15.47.12.65-.07.17-.2.75-.87.95-1.17.2-.3.4-.25.67-.15.27.1 1.72.8 2.02.95.3.15.5.22.57.35.07.12.07.72-.18 1.42z"/></svg>';
function lowThr(){return S.low==null?3:+S.low}
var RST={chk:'قيد الفحص',part:'بانتظار قطع',ready:'جاهز للتسليم',done:'تم التسليم',fail:'لم يُصلح'},RNEXT={chk:'part',part:'ready',ready:'done'};
// --- واتساب ---
function waPhone(p){let d=String(p||'').replace(/[^\d]/g,'');if(d.startsWith('00'))d=d.slice(2);else if(d.startsWith('0'))d=CC+d.slice(1);return d}
function waOpen(ph,text){const n=waPhone(ph),a=document.createElement('a');a.href='https://wa.me/'+n+'?text='+encodeURIComponent(text);a.target='_blank';a.rel='noopener';document.body.appendChild(a);a.click();a.remove();if(!n)toast('لا يوجد رقم لهذا الزبون — اختر جهة الاتصال داخل واتساب')}
function custPhone(n){const c=(S.custs||[]).find(x=>x.name===n);return c&&c.phone||''}
function balTxt(n){const b=debts()[n]||{},t=['USD','SYP'].filter(u=>b[u]>0.001).map(u=>fmt(b[u],u));return t.length?t.join(' و '):'لا يوجد رصيد متبقٍ'}
function waMsg(n,lines){return 'مرحباً '+n+'، من محل '+SHOP+'.. تفاصيل حركتك المالية:\n'+lines.join('\n')+'\nشكراً لتعاملك معنا.'}
function waSale(id){const s=S.sales.find(x=>x.id===id);if(!s)return;const r=remOf(s),L=['• '+s.item+' ×'+s.qty,'• الإجمالي: '+fmt(s.total,s.cur),'• المدفوع: '+fmt(s.paid,s.cur),'• المتبقي من هذه الفاتورة: '+(r>0?fmt(r,s.cur):'لا يوجد')];
 if(s.imei)L.splice(1,0,'• IMEI: '+s.imei);if(s.cust)L.push('• إجمالي رصيدك المتبقي: '+balTxt(s.cust));
 waOpen(custPhone(s.cust),waMsg(s.cust||'عزيزي الزبون',L))}
function waCust(n){waOpen(custPhone(n),waMsg(n,['• إجمالي رصيدك المتبقي: '+balTxt(n)]))}
function waRepair(id){const r=(S.repairs||[]).find(x=>x.id===id);if(!r)return;const rem=Math.max(0,rd(r.est-r.paid,r.cur));
 waOpen(r.phone,waMsg(r.cust,['• الجهاز: '+r.dev+' (وصل صيانة رقم '+r.no+')','• حالة الجهاز: '+RST[r.st],'• التكلفة: '+fmt(r.est,r.cur)+' — المدفوع: '+fmt(r.paid,r.cur)+' — المتبقي: '+fmt(rem,r.cur)]))}
$('debtB').addEventListener('click',e=>{const b=e.target.closest('[data-wac]');if(b)waCust(b.dataset.wac)});
$('cvWa').onclick=()=>{if(cvName)waCust(cvName)};
// --- تنبيهات المخزون ---
function lowAlerts(){const th=lowThr(),L=S.items.filter(i=>i.q<=th).sort((a,b)=>a.q-b.q);
 const h=L.length?`<div class="card" style="border-color:var(--bad)"><h2 style="color:var(--bad)">⚠️ تنبيه: مخزون على وشك النفاد</h2><div class="mut" style="margin-bottom:8px">أصناف كميتها ${th} أو أقل — فكّر بطلب بضاعة جديدة.</div><div style="display:flex;flex-wrap:wrap;gap:8px">${L.map(i=>`<span class="tag lowchip">${esc(i.name)} — ${i.q>0?'باقي '+i.q:'نفد'}</span>`).join('')}</div></div>`:'';
 ['lowU','lowS'].forEach(id=>{if($(id))$(id).innerHTML=h})}
// --- صيانة الأجهزة ---
let rEid=null,rcur='USD',rdel=null;seg('rCurSeg',v=>rcur=v);
function rToday(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function rReset(){rEid=null;['rN','rP','rD','rI','rF','rE','rA'].forEach(i=>$(i).value='');$('rDt').value=rToday();$('rS').value='chk';rcur='USD';
 $('rCurSeg').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x.dataset.v==='USD'));$('rSave').textContent='استلام الجهاز وحفظ';$('rCancel').hidden=true;$('rTitle').textContent='استلام جهاز للصيانة'}
rReset();
$('rN').oninput=()=>{const p=custPhone(normName($('rN').value));if(p&&!$('rP').value)$('rP').value=p};
$('rCancel').onclick=rReset;
$('rSave').onclick=()=>{const n=normName($('rN').value),dev=$('rD').value.trim(),f=$('rF').value.trim();
 if(!n)return toast('اكتب اسم الزبون');if(!dev)return toast('اكتب نوع وموديل الجهاز');if(!f)return toast('اكتب وصف العطل');
 const est=rd($('rE').value,rcur),adv=rd($('rA').value,rcur),dt=new Date($('rDt').value+'T12:00:00').getTime()||Date.now(),st=$('rS').value;
 S.repairs=S.repairs||[];let r=rEid&&S.repairs.find(x=>x.id===rEid);
 const o={cust:n,phone:$('rP').value.trim(),dev,imei:$('rI').value.trim(),fault:f,est,paid:adv,cur:rcur,d:dt,st};
 if(r){if(st==='done'&&r.st!=='done')o.dd=Date.now();Object.assign(r,o)}else{r={id:uid(),no:Math.max(0,...S.repairs.map(x=>x.no||0))+1,...o};if(st==='done')r.dd=Date.now();S.repairs.push(r)}
 ensureCust(n);const c=S.custs.find(x=>x.name===n);if(c&&!c.phone&&o.phone)c.phone=o.phone;
 save();const was=!!rEid;rReset();render();toast(was?'تم تحديث بيانات الجهاز':'تم استلام الجهاز — وصل رقم '+r.no)};
function repTable(){if(!$('repB'))return;S.repairs=S.repairs||[];const k=$('rq').value.trim().toLowerCase(),R=S.repairs.slice().sort((a,b)=>b.d-a.d||(b.no||0)-(a.no||0));
 const fo=$('rf'),fv=fo.value;fo.innerHTML='<option value="">كل الحالات ('+R.length+')</option>'+Object.keys(RST).map(s=>'<option value="'+s+'">'+RST[s]+' ('+R.filter(r=>r.st===s).length+')</option>').join('');fo.value=fv;
 const L=R.filter(r=>(!fv||r.st===fv)&&(r.cust+' '+r.dev+' '+(r.phone||'')+' '+(r.imei||'')+' '+(r.no||'')).toLowerCase().includes(k));
 const open=R.filter(r=>r.st==='chk'||r.st==='part'||r.st==='ready'),due={USD:0,SYP:0};open.forEach(r=>{due[r.cur]+=Math.max(0,rd(r.est-r.paid,r.cur))});
 $('repK').innerHTML=`<div>أجهزة قيد المتابعة<b>${open.length}</b></div><div>جاهزة للتسليم<b>${R.filter(r=>r.st==='ready').length}</b></div><div>المتبقي على الصيانة ($)<b>${fmt(due.USD,'USD')}</b></div><div>المتبقي على الصيانة (ل.س)<b>${fmt(due.SYP,'SYP')}</b></div>`;
 $('repB').innerHTML=L.map(r=>{const rem=Math.max(0,rd(r.est-r.paid,r.cur)),nx=RNEXT[r.st],on=rdel===r.id;
  return `<tr><td><div class="row" style="gap:6px;flex-wrap:wrap">${nx?`<button class="btn s" data-rn="${r.id}" title="تحديث الحالة بضغطة واحدة">${RST[nx]} ◂</button>`:''}<button class="btn s g" data-rp="${r.id}">🖨 وصل</button><button class="btn s wa" data-rw="${r.id}" title="إرسال حالة الجهاز عبر واتساب">${WA_IC}</button><button class="btn s g" data-re="${r.id}">تعديل</button><button class="btn s d${on?' on':''}" data-rx="${r.id}">${on?'تأكيد الحذف':'حذف'}</button></div></td><td>${r.no||'—'}</td><td class="mut">${new Date(r.d).toLocaleDateString('en-GB')}</td><td><b>${esc(r.cust)}</b>${r.phone?'<br><span class="mut" dir="ltr">'+esc(r.phone)+'</span>':''}</td><td>${esc(r.dev)}${r.imei?'<br><span class="mut" dir="ltr">IMEI: '+esc(r.imei)+'</span>':''}</td><td><span class="rs rs-${r.st}">${RST[r.st]}</span></td><td class="mut">${esc(r.fault)}</td><td>${fmt(r.est,r.cur)}</td><td>${fmt(r.paid,r.cur)}</td><td class="${rem>0&&r.st!=='fail'?'low':''}">${rem>0?fmt(rem,r.cur):'—'}</td></tr>`}).join('')||'<tr><td colspan="10" class="empty">'+(R.length?'لا توجد نتائج مطابقة.':'لم تُسجَّل أجهزة صيانة بعد.')+'</td></tr>'}
$('rq').oninput=repTable;$('rf').onchange=repTable;
$('repB').onclick=e=>{const b=e.target.closest('button');if(!b)return;const g=k=>(S.repairs||[]).find(x=>x.id===b.dataset[k]);
 if(b.dataset.rn){const r=g('rn');if(!r||!RNEXT[r.st])return;r.st=RNEXT[r.st];if(r.st==='done')r.dd=Date.now();save();render();toast('الحالة الآن: '+RST[r.st]);return}
 if(b.dataset.rp){const r=g('rp');if(r)repReceipt(r);return}
 if(b.dataset.rw){waRepair(b.dataset.rw);return}
 if(b.dataset.re){const r=g('re');if(!r)return;rEid=r.id;$('rN').value=r.cust;$('rP').value=r.phone||'';$('rD').value=r.dev;$('rI').value=r.imei||'';$('rF').value=r.fault;$('rE').value=r.est||'';$('rA').value=r.paid||'';
  $('rDt').value=new Date(r.d).getFullYear()+'-'+String(new Date(r.d).getMonth()+1).padStart(2,'0')+'-'+String(new Date(r.d).getDate()).padStart(2,'0');$('rS').value=r.st;rcur=r.cur;
  $('rCurSeg').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x.dataset.v===rcur));$('rSave').textContent='حفظ التعديل';$('rCancel').hidden=false;$('rTitle').textContent='تعديل جهاز — وصل رقم '+r.no;$('rTitle').scrollIntoView({behavior:'smooth'});return}
 if(b.dataset.rx){const id=b.dataset.rx;if(rdel!==id){rdel=id;repTable();setTimeout(()=>{if(rdel===id){rdel=null;repTable()}},4000);return}
  S.repairs=S.repairs.filter(x=>x.id!==id);rdel=null;if(rEid===id)rReset();save();render();toast('تم حذف الجهاز من سجل الصيانة')}};
function printHTML(h){const f=document.createElement('iframe');f.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0';document.body.appendChild(f);
 const d=f.contentWindow.document;d.open();d.write(h);d.close();setTimeout(()=>{try{f.contentWindow.focus();f.contentWindow.print()}catch(e){toast('تعذّرت الطباعة')}},300);setTimeout(()=>f.remove(),60000)}
function repReceipt(r){const rem=Math.max(0,rd(r.est-r.paid,r.cur)),row=(a,b)=>'<tr><td>'+a+'</td><td class="b">'+b+'</td></tr>';
 printHTML('<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>وصل صيانة '+r.no+'</title><style>@page{size:80mm auto;margin:4mm}body{font-family:Tahoma,Arial,sans-serif;width:72mm;margin:0 auto;font-size:12px;color:#000}h1{font-size:17px;text-align:center;margin:0}h2{font-size:13px;text-align:center;margin:6px 0 8px;border-top:1px dashed #000;border-bottom:1px dashed #000;padding:5px 0}table{width:100%;border-collapse:collapse}td{padding:3px 0;vertical-align:top}td:first-child{width:34%;color:#333}.b{font-weight:700}.sg{margin-top:22px;display:flex;justify-content:space-between;font-size:11px}.c{text-align:center;margin-top:12px;font-size:11px}</style></head><body><h1>'+esc(SHOP)+'</h1><h2>وصل استلام صيانة رقم '+r.no+'</h2><table>'
 +row('التاريخ',new Date(r.d).toLocaleDateString('en-GB'))+row('الزبون',esc(r.cust))+(r.phone?row('الهاتف','<span dir="ltr">'+esc(r.phone)+'</span>'):'')+row('الجهاز',esc(r.dev))+(r.imei?row('IMEI','<span dir="ltr">'+esc(r.imei)+'</span>'):'')+row('العطل',esc(r.fault))
 +row('التكلفة المتوقعة',fmt(r.est,r.cur))+row('المدفوع مقدماً',fmt(r.paid,r.cur))+row('المتبقي',fmt(rem,r.cur))+row('الحالة',RST[r.st])
 +'</table><div class="sg"><span>توقيع المستلم: ........</span><span>توقيع الزبون: ........</span></div><div class="c">يُرجى إبراز هذا الوصل عند استلام الجهاز</div></body></html>')}
// --- IMEI: مسح بقارئ الباركود (Enter) يختار أول نتيجة ---
$('q').addEventListener('keydown',e=>{if(e.key!=='Enter')return;e.preventDefault();const d=$('dd').querySelector('[data-id]');if(d)d.click()});
// ===== متابعة الديون: تواريخ السداد والتذكير =====
var DM={};
function dstr(n){const d=new Date();d.setDate(d.getDate()+n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function dueDays(s){return Math.round((new Date(s+'T00:00:00')-new Date(new Date().toDateString()))/864e5)}
function fd(s){return String(s).split('-').reverse().join('/')}
function dueMap(){const M={},rm=remMap(),seen=new Map();(S.days||[]).forEach(d=>(d.sales||[]).forEach(s=>seen.set(s.id,s)));S.sales.forEach(s=>seen.set(s.id,s));
 seen.forEach(s=>{if(!s.cust||!s.dueDate||!((rm.get(s.id)||0)>0))return;const k=s.cust+'|'+s.cur;if(!M[k]||s.dueDate<M[k])M[k]=s.dueDate});return M}
function setDue(c,u,val){const rm=remMap(),seen=new Map();(S.days||[]).forEach(d=>(d.sales||[]).forEach(s=>seen.set(s.id,s)));S.sales.forEach(s=>seen.set(s.id,s));let n=0;
 seen.forEach(s=>{if(s.cust!==c||(u&&s.cur!==u)||!((rm.get(s.id)||0)>0))return;if(val)s.dueDate=val;else delete s.dueDate;n++});return n}
function dueTxt(d){const n=dueDays(d);return n<0?'متأخر '+(-n)+' يوم — '+fd(d):n===0?'يستحق اليوم — '+fd(d):'بعد '+n+' يوم — '+fd(d)}
function dueCell(c,u){const d=DM[c+'|'+u];if(!d)return '<td class="mut">—</td>';const n=dueDays(d);
 const b=n<0?'<span class="rs rs-fail">متأخر '+(-n)+' يوم</span>':n===0?'<span class="rs rs-fail">يستحق اليوم</span>':n<=7?'<span class="rs rs-part">بعد '+n+' يوم</span>':'<span class="rs rs-ready">بعد '+n+' يوم</span>';
 return '<td><div class="mut">'+fd(d)+'</div>'+b+'</td>'}
function dueOK(c,u){const f=$('dfil').value;if(!f)return true;const d=DM[c+'|'+u];if(!d)return false;const n=dueDays(d);return f==='late'?n<=0:(n>0&&n<=7)}
function dueList(){const dl=debts(),L=[];Object.keys(dl).forEach(c=>['USD','SYP'].forEach(u=>{const a=dl[c][u],d=DM[c+'|'+u];if(a>0.001&&d)L.push({c,u,a,d,n:dueDays(d)})}));return L.sort((x,y)=>x.d<y.d?-1:x.d>y.d?1:0)}
var REM_DEF='السلام عليكم أخي {name}، نود تذكيركم بالرصيد المستحق وقدره {amount} لمحل {shop}. تفضل بزيارتنا في وقتك المناسب، وشكراً لتعاونك معنا.',remC='',remU='';
function remText(c,u,tpl){const a=((debts()[c]||{})[u])||0;return (tpl||S.remTpl||REM_DEF).replace(/\{name\}/g,c).replace(/\{amount\}/g,fmt(a,u)).replace(/\{shop\}/g,SHOP)}
function dueTot(l){const t={USD:0,SYP:0};l.forEach(x=>t[x.u]+=x.a);return ['USD','SYP'].filter(u=>t[u]>0.001).map(u=>fmt(t[u],u)).join(' و ')||'—'}
function dueAlerts(){const L=dueList(),red=L.filter(x=>x.n<=0),org=L.filter(x=>x.n>0&&x.n<=7);window._dg={R:red,O:org};
 const tile=(k,cl,t,l)=>`<button type="button" class="dtile ${cl}" data-dg="${k}"><div style="font-weight:700">${t}</div><div class="mut" style="margin-top:4px">${new Set(l.map(x=>x.c)).size} زبون</div><b style="display:block;font-size:18px;margin-top:4px">${dueTot(l)}</b><div class="mut" style="margin-top:4px">اضغط لعرض الجدول ◂</div></button>`;
 const h=(red.length||org.length)?`<div class="card"><h2>ديون تستحق السداد قريباً ⚠️</h2><div style="display:flex;gap:10px;flex-wrap:wrap">${red.length?tile('R','dueR','🔴 مستحقة اليوم أو متأخرة',red):''}${org.length?tile('O','dueO','🟠 تستحق خلال 7 أيام',org):''}</div></div>`:'';
 ['dueU','dueD'].forEach(id=>{if($(id))$(id).innerHTML=h});
 if($('tplT')&&document.activeElement!==$('tplT'))$('tplT').value=S.remTpl||REM_DEF}
function openDue(k){const l=(window._dg||{})[k]||[];$('dueTitle').textContent=(k==='R'?'🔴 ديون مستحقة اليوم أو متأخرة':'🟠 ديون تستحق خلال 7 أيام')+' ('+new Set(l.map(x=>x.c)).size+' زبون)';
 $('dueB').innerHTML=l.map(x=>{const p=custPhone(x.c);return `<tr><td><b>${esc(x.c)}</b></td><td dir="ltr" style="text-align:end">${p?esc(p):'<span class="mut">—</span>'}</td><td class="low">${fmt(x.a,x.u)}</td><td>${dueTxt(x.d)}</td><td><button class="btn s wa" data-wr="${esc(x.c)}" data-wu="${x.u}" title="تذكير عبر واتساب">${WA_IC} تذكير</button></td></tr>`}).join('')||'<tr><td colspan="5" class="empty">لا توجد ديون.</td></tr>';open('mDue')}
function waRemind(c,u){remC=c;remU=u;$('rmWho').textContent=c+' — '+fmt(((debts()[c]||{})[u])||0,u);$('rmP').value=custPhone(c);$('rmT').value=remText(c,u);closeAll();open('mRem')}
$('rmSend').onclick=()=>{const p=$('rmP').value.trim(),t=$('rmT').value.trim();if(!t)return toast('اكتب نص الرسالة');
 if(p&&remC&&!custPhone(remC)){ensureCust(remC);const cr=S.custs.find(x=>x.name===remC);if(cr){cr.phone=p;save()}}
 waOpen(p,t);closeAll()};
$('rmReset').onclick=()=>{$('rmT').value=remText(remC,remU,REM_DEF)};
$('rmSave').onclick=()=>{const a=fmt(((debts()[remC]||{})[remU])||0,remU);let t=$('rmT').value.trim();if(!t)return toast('اكتب نص الرسالة أولاً');
 t=t.split(remC).join('{name}').split(a).join('{amount}').split(SHOP).join('{shop}');S.remTpl=t;save();render();toast('تم حفظ الصيغة كافتراضية لكل الزبائن')};
$('tplSave').onclick=()=>{const t=$('tplT').value.trim();if(!t)return toast('اكتب نص الصيغة');S.remTpl=t===REM_DEF?undefined:t;save();toast('تم حفظ صيغة التذكير')};
$('tplReset').onclick=()=>{delete S.remTpl;save();$('tplT').value=REM_DEF;toast('تمت استعادة الصيغة الأصلية')};
document.addEventListener('click',e=>{
 const r=e.target.closest('[data-wr]');if(r){waRemind(r.dataset.wr,r.dataset.wu);return}
 const g=e.target.closest('[data-dg]');if(g){openDue(g.dataset.dg);return}
 const b=e.target.closest('[data-due]');if(b){const i=b.closest('.duebox').querySelector('input[type=date]');i.value=b.dataset.due===''?'':dstr(+b.dataset.due)}});
$('dfil').onchange=render;
var ceDue0='';
// ===== إدارة الاشتراك =====
var SUB_WA='12513843973',PLN={t:'تجريبية Trial',trial:'تجريبية Trial',m:'شهري',y:'سنوي'},PLD={t:7,trial:7,m:30,y:365},subPlanSel='m',subOpen=false;
function subCtx(){if(window.SUBCTX)return window.SUBCTX();let u='';try{u=sessionStorage.getItem('shopsess')||''}catch(e){}return {sub:S.sub||null,uid:u,name:u,owner:false}}
function subStat(sb){if(!sb)return {k:'none',t:'لا يوجد اشتراك',left:0,cl:'rs-fail'};const left=Math.ceil((sb.end-Date.now())/864e5);
 if(sb.on===false)return {k:'off',t:'موقوف',left:Math.max(0,left),cl:'rs-fail'};if(left<=0)return {k:'exp',t:'منتهي',left:0,cl:'rs-fail'};
 if(left<=7)return {k:'soon',t:'شارف على الانتهاء',left,cl:'rs-part'};return {k:'ok',t:'نشط',left,cl:'rs-ready'}}
function daysTxt(n){return n===1?'يوم واحد':n===2?'يومان':n<=10?n+' أيام':n+' يوماً'}
function subRenew(){const c=subCtx(),pl=subPlanSel,nm=c.name||c.uid||'مشترك';
 try{const p=window.SUBREQ&&window.SUBREQ(pl);if(p&&p.then)p.then(()=>toast('تم إرسال طلب التجديد إلى المالك'),()=>{})}catch(e){}
 waOpen(SUB_WA,'السلام عليكم، أنا المشترك '+nm+'، رقم الحساب '+(c.uid||'—')+'، أريد تجديد/ترقية اشتراكي في تطبيق '+SHOP+' إلى الخطة '+(pl==='y'?'السنوية':'الشهرية')+'.')}
function subUI(){const c=subCtx(),sb=c.sub,st=subStat(sb),trial=!!sb&&(sb.plan==='t'||sb.plan==='trial');
 const bar=$('subWarn');if(bar){const show=!c.owner&&sb&&st.k!=='exp'&&st.k!=='off'&&(trial||st.left<=3);
  bar.hidden=!show;if(show){bar.className=st.left<=3?'red':'';bar.textContent=(trial?'أنت في الفترة التجريبية — ':'')+'بقي '+daysTxt(st.left)+' على انتهاء اشتراكك.. اضغط هنا للتجديد وضمان استمرار الخدمة'}}
 const bx=$('subBox');if(!bx)return;
 if(c.owner){bx.innerHTML='<div class="card"><h2>اشتراكي 💎</h2><div>أنت مالك التطبيق 👑 — صلاحياتك دائمة ولا تحتاج إلى اشتراك.</div></div>';return}
 const P=window.subPrice||S.sp||{},pr=k=>P[k]!=null?'<div style="margin-top:6px;font-weight:700">'+fmt(P[k],P.pc||'USD')+'</div>':'',tot=PLD[sb&&sb.plan]||30,pct=sb?Math.max(0,Math.min(100,st.left/tot*100)):0;
 bx.innerHTML=`<div class="card"><h2>اشتراكي 💎</h2><div class="sum" style="margin-bottom:10px"><div>الخطة الحالية<b>${sb?(PLN[sb.plan]||'—'):'—'}</b></div><div>حالة الاشتراك<b><span class="rs ${st.cl}" style="font-size:15px">${st.t}</span></b></div><div>تاريخ الانتهاء<b dir="ltr" style="text-align:end">${sb?new Date(sb.end).toLocaleDateString('en-GB'):'—'}</b></div><div>الأيام المتبقية<b class="${st.left<=3?'low':''}">${sb?(st.left>0?st.left+' يوم':'0 يوم'):'—'}</b></div></div>${sb?'<div class="pbar"><i style="width:'+pct+'%"></i></div>':''}
 <button class="btn gold" id="subRenewBtn" type="button">تجديد / ترقية الاشتراك 🚀</button></div>
 <div class="card" id="planBox" ${subOpen?'':'hidden'}><h2>اختر الخطة</h2><div style="display:flex;gap:10px;flex-wrap:wrap"><button type="button" class="plan${subPlanSel==='m'?' on':''}" data-pl="m"><b>الخطة الشهرية</b><span class="mut">30 يوماً — دعم فني وتحديثات</span>${pr('pm')}</button><button type="button" class="plan${subPlanSel==='y'?' on':''}" data-pl="y"><b>الخطة السنوية</b><span class="mut">365 يوماً — توفير أكبر</span>${pr('py')}</button></div>
 <button class="btn wa" id="subWaBtn" type="button">${WA_IC} تواصل للتجديد الفوري عبر واتساب</button><div class="mut" style="margin-top:8px">سيُرسَل طلب التجديد إلى المالك ويُفتح واتساب برسالة جاهزة على الرقم <span dir="ltr">+${SUB_WA}</span>.</div></div>`}
document.addEventListener('click',e=>{
 if(e.target.closest('#subRenewBtn')){subOpen=!subOpen;subUI();return}
 const p=e.target.closest('[data-pl]');if(p){subPlanSel=p.dataset.pl;subUI();return}
 if(e.target.closest('#subWaBtn')||e.target.closest('#lockWaBtn')){subRenew();return}
 if(e.target.closest('#subWarn')){subOpen=true;const b=document.querySelector('#nav button[data-t="sub"]');if(b)b.click()}});
calc();render();
// ===== dashboard =====
function tbl(rows,h){return rows.length?`<div class="wrap"><table><thead><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`:'<div class="empty">لا توجد بيانات بعد.</div>'}
function dash(){if(!$('kpi'))return;
 const rate=S.rate||1,usd=(v,c,r)=>c==='USD'?v:v/(r||rate),seen=new Map();
 [...(S.days||[]).flatMap(daySales),...S.sales].forEach(s=>seen.set(s.id,s));const A=[...seen.values()];
 const D=dayList(),dl=debts(),deb={USD:0,SYP:0},thr=lowThr(),low=S.items.filter(i=>i.q<=thr),inv={USD:0,SYP:0};
 Object.values(dl).forEach(v=>{deb.USD+=Math.max(0,v.USD);deb.SYP+=Math.max(0,v.SYP)});
 S.items.forEach(i=>inv[i.c||'USD']+=i.r*i.q);
 const sd=c=>D.filter(s=>s.cur===c).reduce((a,s)=>a+s.total,0);
 const K=[['مقبوض اليوم ($)',fmt(cashDay('USD'),'USD'),'💵','g'],['مقبوض اليوم (ل.س)',fmt(cashDay('SYP'),'SYP'),'💰','g'],['بيع اليوم ($)',fmt(sd('USD'),'USD'),'🛒','b'],['بيع اليوم (ل.س)',fmt(sd('SYP'),'SYP'),'🧾','b'],['عمليات اليوم',D.length,'📋','b'],['أصناف منخفضة',low.length,'⚠️','o'],['الديون ($)',fmt(deb.USD,'USD'),'💳','r'],['الديون (ل.س)',fmt(deb.SYP,'SYP'),'💸','r'],['ربح اليوم ($)',fmt(prof(D,'USD'),'USD'),'📈','y','sm'],['ربح اليوم (ل.س)',fmt(prof(D,'SYP'),'SYP'),'📈','y','sm'],['قيمة المخزون ($)',fmt(inv.USD,'USD'),'📦','y','sm'],['قيمة المخزون (ل.س)',fmt(inv.SYP,'SYP'),'📦','y','sm']];
 $('kpi').innerHTML=K.map(k=>`<div class="kc t-${k[3]}${k[4]?' '+k[4]:''}"><span class="kl">${k[0]}</span><span class="ki">${k[2]}</span><b>${k[1]}</b></div>`).join('');
 if($('kpiU'))$('kpiU').innerHTML=$('kpi').innerHTML;
 const days=[...Array(7)].map((_,i)=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-6+i);return d}),vals=days.map(d=>A.filter(s=>new Date(s.d).toDateString()===d.toDateString()).reduce((a,s)=>a+usd(s.total,s.cur,s.rate),0)),mx=Math.max(1,...vals);
 $('chart').innerHTML=`<svg viewBox="0 0 350 140" style="width:100%;max-width:560px" role="img" aria-label="مبيعات آخر 7 أيام">${vals.map((v,i)=>{const h=Math.round(v/mx*90);return `<rect x="${i*50+8}" y="${100-h}" width="34" height="${h}" rx="4" fill="var(--pri)"/><text x="${i*50+25}" y="${94-h}" text-anchor="middle" font-size="10" fill="var(--ink)">${v?Math.round(v):''}</text><text x="${i*50+25}" y="120" text-anchor="middle" font-size="10" fill="var(--mut)">${days[i].getDate()}/${days[i].getMonth()+1}</text>`}).join('')}</svg><div class="mut">بالدولار (تقريبي؛ الليرة محوّلة بسعر الصرف)</div>`;
 if($('chartU'))$('chartU').innerHTML=$('chart').innerHTML;
 const m={};A.forEach(s=>{const o=m[s.item]=m[s.item]||{q:0,v:0};o.q+=s.qty;o.v+=usd(s.total,s.cur,s.rate)});
 $('topItems').innerHTML=tbl(Object.entries(m).sort((a,b)=>b[1].v-a[1].v).slice(0,5).map(([n,o])=>`<tr><td>${esc(n)}</td><td>${o.q}</td><td>${fmt(o.v,'USD')}</td></tr>`),['الصنف','الكمية','الإيراد ($)']);
 $('lowStock').innerHTML=tbl(low.map(i=>`<tr><td>${esc(i.name)}</td><td class="low">${i.q}</td></tr>`),['الصنف','الكمية']);
 const dr=[];Object.entries(dl).forEach(([c,v])=>['USD','SYP'].forEach(u=>{if(v[u]>0.001)dr.push([c,u,v[u],usd(v[u],u)])}));dr.sort((a,b)=>b[3]-a[3]);
 $('topDebt').innerHTML=tbl(dr.slice(0,5).map(r=>`<tr><td>${esc(r[0])}</td><td class="low">${fmt(r[2],r[1])}</td></tr>`),['الزبون','المتبقي']);
 const sb=window.SUB||null,left=sb?Math.ceil((sb.end-Date.now())/864e5):0;
 $('subInfo').innerHTML=sb?`الخطة: <b>${sb.plan==='y'?'سنوية':'شهرية'}</b> · ينتهي: ${new Date(sb.end).toLocaleDateString('en-GB')} · <b class="${left<=7?'low':''}">${left>0?'متبقي '+left+' يوماً':'منتهٍ'}</b>`:'لا يوجد اشتراك مسجّل.';
 $('subBar').innerHTML=sb&&left<=7?`<div class="card" style="border-color:var(--bad)">${!sb?'لم يُسجَّل اشتراك بعد.':left>0?'ينتهي الاشتراك خلال '+left+' أيام.':'انتهى الاشتراك.'} يمكنك التسجيل أو التجديد من قسم «الاشتراك» أدناه.</div>`:'';
 if(document.activeElement!==$('lowIn'))$('lowIn').value=thr}
let sp='m',pend=null;seg('subSeg',v=>sp=v);
$('subGo').onclick=()=>{const e=new Date(Math.max(Date.now(),(S.sub&&S.sub.end)||0));if(sp==='y')e.setFullYear(e.getFullYear()+1);else e.setMonth(e.getMonth()+1);S.sub={plan:sp,start:S.sub?S.sub.start:Date.now(),end:e.getTime()};save();dash();toast('تم تسجيل الاشتراك')};
$('lowIn').onchange=()=>{S.low=Math.max(0,+$('lowIn').value||0);save();dash()};
$('bkOut').onclick=async()=>{const dl={save:async o=>saveFile(o.filename,o.data)};
 if(!dl)return toast('التحميل غير متاح هنا');
 try{await dl.save({filename:'yousef-shop-backup-'+new Date().toISOString().slice(0,10)+'.json',data:JSON.stringify(S)});bkStamp(1);toast('تم تجهيز النسخة الاحتياطية')}catch(e){if(!e||e.code!=='declined')toast('تعذّر التحميل')}};
function bkStamp(set){try{if(set)localStorage.setItem('lastbk',String(Date.now()));const v=+localStorage.getItem('lastbk');if(v){const d=new Date(v),n=new Date();$('bkLast').textContent='آخر نسخة تم تصديرها: '+(d.toDateString()===n.toDateString()?'اليوم ':d.toLocaleDateString('en-GB')+' ')+d.toLocaleTimeString('ar',{hour:'2-digit',minute:'2-digit'})}}catch(e){}}
function swSync(){['enfBtn','maintBtn'].forEach(i=>{const b=$(i);if(!b)return;b.classList.toggle('on',/^مفعّل/.test(b.textContent))})}
['enfBtn','maintBtn'].filter(i=>$(i)).forEach(i=>new MutationObserver(swSync).observe($(i),{childList:true,characterData:true,subtree:true}));bkStamp();
function bkReset(){pend=null;$('bkIn').textContent='استيراد نسخة احتياطية 📥';$('bkIn').onclick=()=>$('bkFile').click();$('bkFile').value=''}
bkReset();
$('bkFile').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();
 r.onload=()=>{try{const o=JSON.parse(r.result);if(!Array.isArray(o.items)||!Array.isArray(o.sales))throw 0;pend=o;
  $('bkMsg').textContent='ملف صالح ('+o.items.length+' صنف، '+o.sales.length+' عملية). اضغط «تأكيد الاستيراد» لاستبدال البيانات الحالية.';
  $('bkIn').textContent='تأكيد الاستيراد';$('bkIn').onclick=()=>{S=Object.assign({items:[],sales:[],pays:[],rate:15000},pend);save();$('rate').value=S.rate;bkReset();$('bkMsg').textContent='';render();toast('تم استيراد النسخة')}}
 catch(x){$('bkMsg').textContent='الملف غير صالح'}};r.readAsText(f)};

// ===== customers =====
function custList(){const m={},hid={};
 (S.custs||[]).forEach(c=>{if(c.hid)hid[c.name]=c.hid;m[c.name]={name:c.name,phone:c.phone||'',d:c.hid?0:(c.d||0)}});
 const add=(n,t)=>{if(!n||(hid[n]&&t<=hid[n]))return;const o=m[n]=m[n]||{name:n,phone:'',d:0};o.d=Math.max(o.d,t)};
 S.sales.forEach(s=>add(s.cust,s.d));S.pays.forEach(p=>add(p.cust,p.d));(S.opening||[]).forEach(o=>add(o.c,o.t||1));
 return Object.values(m).filter(c=>!hid[c.name]||c.d>hid[c.name])}
function custListOld(){const m={};
 (S.custs||[]).forEach(c=>m[c.name]={name:c.name,phone:c.phone||'',d:c.d||0});
 S.sales.forEach(s=>{if(!s.cust)return;const o=m[s.cust]=m[s.cust]||{name:s.cust,phone:'',d:0};o.d=Math.max(o.d,s.d)});
 S.pays.forEach(p=>{const o=m[p.cust]=m[p.cust]||{name:p.cust,phone:'',d:0};o.d=Math.max(o.d,p.d)});
 return Object.values(m)}
function custTable(){const k=$('cq').value.trim().toLowerCase(),dl=debts();
 const L=custList().filter(c=>c.name.toLowerCase().includes(k)||c.phone.includes(k)).sort((a,b)=>b.d-a.d);
 $('custB').innerHTML=L.map(c=>{const b=dl[c.name]||{USD:0,SYP:0},t=['USD','SYP'].filter(u=>b[u]>0.001).map(u=>fmt(b[u],u)),n=esc(c.name);
  return `<tr data-cn="${n}" style="cursor:pointer"><td><b>${n}</b>${c.phone?'<br><span class="mut" dir="ltr">'+esc(c.phone)+'</span>':''}</td><td class="mut">${c.d?new Date(c.d).toLocaleDateString('en-GB'):'—'}</td><td class="${t.length?'low':''}">${t.length?t.join('<br>'):'لا يوجد'}</td><td><div class="row" style="gap:6px;flex-wrap:nowrap"><button class="btn s wa" data-cw="${n}" title="إرسال كشف الحساب عبر واتساب">${WA_IC}</button><button class="btn s g" data-ce="${n}">تعديل</button><button class="btn s d" data-cd="${n}">حذف</button></div></td></tr>`}).join('')||'<tr><td colspan="4" class="empty">لا يوجد زبائن بعد. اضغط «إضافة جديدة».</td></tr>'}
function custTableOld(){const k=$('cq').value.trim().toLowerCase(),dl=debts();
 const L=custList().filter(c=>c.name.toLowerCase().includes(k)||c.phone.includes(k)).sort((a,b)=>b.d-a.d);
 $('custB').innerHTML=L.map(c=>{const b=dl[c.name]||{USD:0,SYP:0},t=['USD','SYP'].filter(u=>b[u]>0.001).map(u=>fmt(b[u],u));
  return `<tr data-cn="${esc(c.name)}" style="cursor:pointer"><td><b>${esc(c.name)}</b>${c.phone?'<br><span class="mut" dir="ltr">'+esc(c.phone)+'</span>':''}</td><td class="mut">${c.d?new Date(c.d).toLocaleDateString('en-GB'):'—'}</td><td class="${t.length?'low':''}">${t.length?t.join('<br>'):'لا يوجد'}</td></tr>`}).join('')||'<tr><td colspan="3" class="empty">لا يوجد زبائن بعد. اضغط «إضافة جديدة».</td></tr>'}
let cvName=null;
function openCust(n){cvName=n;const b=debts()[n]||{USD:0,SYP:0},c=custList().find(x=>x.name===n)||{phone:''};
 $('cvName').textContent=n;
 $('cvInfo').innerHTML=(c.phone?'الهاتف: <span dir="ltr">'+esc(c.phone)+'</span> · ':'')+'الرصيد المتبقي: <b class="low">'+(['USD','SYP'].filter(u=>b[u]>0.001).map(u=>fmt(b[u],u)).join(' و ')||'لا يوجد')+'</b>';
 const E=[];S.sales.filter(s=>s.cust===n).forEach(s=>E.push({d:s.d,t:'بيع: '+s.item+' ×'+s.qty,amt:s.total,cur:s.cur,rem:s.total-s.paid}));
 S.pays.filter(p=>p.cust===n).forEach(p=>E.push({d:p.d,t:p.adj?(p.amt>0?'تخفيض / شطب الدين':'زيادة الدين'):'تسديد دفعة',amt:Math.abs(p.amt),cur:p.cur,rem:-p.amt}));
 (S.opening||[]).filter(o=>o.c===n).forEach(o=>E.push({d:0,sd:o.t,t:'رصيد مرحّل من الأيام السابقة',amt:o.amt,cur:o.cur,rem:o.amt}));
 E.sort((a,b)=>a.d-b.d);const run={USD:0,SYP:0};
 $('cvB').innerHTML=E.map(e=>{run[e.cur]+=e.rem;const d=new Date(e.sd||e.d);return `<tr><td class="mut">${d.toLocaleDateString('en-GB')}<br>${d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}</td><td>${esc(e.t)}</td><td>${fmt(e.amt,e.cur)}</td><td class="${run[e.cur]>0.001?'low':''}">${run[e.cur]>0.001?fmt(run[e.cur],e.cur):'—'}</td></tr>`}).reverse().join('')||'<tr><td colspan="4" class="empty">لا توجد عمليات لهذا الزبون بعد.</td></tr>';
 $('cvAct').innerHTML=['USD','SYP'].filter(u=>b[u]>0.001).map(u=>`<button class="btn" data-pu="${u}">تسديد دفعة (${u==='USD'?'دولار':'ليرة'})</button>`).join('');
 open('mCV')}
$('custB').onclick=e=>{const r=e.target.closest('tr[data-cn]');if(r)openCust(r.dataset.cn)};
$('cq').oninput=custTable;
$('cAdd').onclick=()=>{$('cnN').value=$('cq').value;$('cnP').value='';open('mCN')};
$('cnSave').onclick=()=>{const n=normName($('cnN').value);if(!n)return toast('اكتب اسم الزبون');if(custList().some(c=>c.name===n))return toast('الزبون موجود مسبقاً');
 (S.custs=S.custs||[]).push({id:uid(),name:n,phone:$('cnP').value.trim(),d:Date.now()});save();closeAll();render();toast('تمت إضافة الزبون')};
$('cvAct').onclick=e=>{const b=e.target.closest('button');if(!b)return;closeAll();payFor={c:cvName,cur:b.dataset.pu};
 $('payWho').textContent=cvName+' – '+(payFor.cur==='USD'?'دولار':'ليرة سورية');$('payAmt').value='';open('mPay')};
// ===== accounting core: rounding, linking, audit =====
function rd(v,c){v=+v||0;const f=c==='SYP'?1:100;return Math.round((v+(v<0?-1:1)*1e-9)*f)/f+0}
function normName(n){return String(n||'').replace(/\s+/g,' ').trim()}
function ensureCust(n){S.custs=S.custs||[];const r=S.custs.find(c=>c.name===n);if(!r)S.custs.push({id:uid(),name:n,phone:'',d:Date.now()});else if(r.hid){delete r.hid;r.d=Date.now()}}
function prof(L,c){return rd(L.filter(s=>s.cur===c&&s.uc>0).reduce((a,s)=>a+(s.total-rd(s.uc*s.qty,c)),0),c)}
function audit(){if(!$('audit'))return;const I=[],ok=m=>I.push(['✓',m,'']),bad=m=>I.push(['✗',m,'low']),wn=m=>I.push(['!',m,'low']);
 const ids=new Set(S.items.map(i=>i.id)),neg=S.items.filter(i=>i.q<0);
 neg.length?bad('أصناف كميتها سالبة: '+neg.map(i=>i.name).join('، ')):ok('لا توجد أصناف بكمية سالبة');
 const orph=S.sales.filter(s=>s.iid&&!ids.has(s.iid)),old=S.sales.filter(s=>!s.iid);
 orph.length?bad(orph.length+' عملية بيع مرتبطة بصنف محذوف'):ok('كل عمليات البيع مرتبطة بأصناف موجودة في المخزون');
 if(old.length)wn(old.length+' عملية قديمة تُربط بالصنف عبر الاسم فقط');
 const bt=S.sales.filter(s=>Math.abs(rd(s.price*s.qty,s.cur)-s.total)>0.001||s.paid>s.total+0.001||s.paid<0);
 bt.length?bad(bt.length+' عملية إجمالياتها غير متسقة'):ok('إجمالي كل عملية = السعر × الكمية، والمدفوع لا يتجاوز الإجمالي');
 const nc=S.sales.filter(s=>s.paid<s.total-0.001&&!s.cust);
 nc.length?bad(nc.length+' عملية بدين بلا اسم زبون'):ok('كل ديون المبيعات منسوبة لزبائن');
 ['USD','SYP'].forEach(u=>{let a=0,b=0;Object.values(debts()).forEach(v=>a+=v[u]);
  S.sales.filter(s=>s.cur===u&&s.cust).forEach(s=>b+=s.total-s.paid);(S.opening||[]).filter(o=>o.cur===u).forEach(o=>b+=o.amt);S.pays.filter(p=>p.cur===u).forEach(p=>b-=p.amt);
  Math.abs(rd(a,u)-rd(b,u))>0.01?bad('أرصدة الزبائن لا تطابق المبيعات والدفعات ('+(u==='USD'?'دولار':'ليرة')+')'):ok('مطابقة أرصدة الزبائن مع المبيعات والدفعات ('+(u==='USD'?'دولار':'ليرة')+')')});
 const cr=Object.entries(debts()).filter(([c,v])=>v.USD<-0.001||v.SYP<-0.001);
 cr.length?wn('زبائن برصيد دائن (دفعوا أكثر من اللازم): '+cr.map(x=>x[0]).join('، ')):ok('لا توجد أرصدة دائنة غير مبرَّرة');
 const dd=(S.days||[]).filter(d=>d.sales&&d.n!==d.sales.length);
 dd.length?bad(dd.length+' يوم مغلق عدد عملياته لا يطابق تفاصيله'):ok('الأيام المغلقة متطابقة مع تفاصيلها');
 const nk=S.items.filter(i=>!(+i.k>0)).length;if(nk)wn(nk+' صنف بلا سعر تكلفة (لا تدخل أرباحه في الحساب)');
 $('audit').innerHTML=I.map(x=>`<div class="${x[2]}" style="padding:5px 0"><b style="display:inline-block;width:20px">${x[0]}</b>${esc(x[1])}</div>`).join('')}
// ===== types / closed-day details / customer edit-delete =====
function typesUI(){const DEF=['موبايل','إكسسوار','شاحن','سماعات','كفر وحماية','قطع غيار'],U=[...new Set(S.items.map(i=>i.t).filter(Boolean))];
 $('typesDL').innerHTML=[...new Set([...DEF,...U])].map(x=>`<option value="${esc(x)}">`).join('');
 const sv=$('tf').value;$('tf').innerHTML='<option value="">كل الأنواع</option>'+U.map(x=>`<option value="${esc(x)}"${x===sv?' selected':''}>${esc(x)}</option>`).join('')}
$('tf').onchange=showDD;
function openDay(d){RM=remMap();const L=daySales(d),P=dayPays(d),K={USD:{t:0,p:0,r:0,y:0},SYP:{t:0,p:0,r:0,y:0}};
 L.forEach(s=>{const k=K[s.cur];k.t+=s.total;k.p+=s.paid;k.r+=s.total-s.paid});
 P.filter(p=>!p.adj).forEach(p=>{K[p.cur].y+=p.amt});
 $('dvTitle').textContent='تفاصيل يوم أُغلق في '+fdt(d.e);
 const cd=(l,v)=>`<div>${l}<b>${v}</b></div>`;
 $('dvK').innerHTML=cd('عدد العمليات',L.length)+cd('جملة / مفرق',L.filter(s=>s.type==='w').length+' / '+L.filter(s=>s.type!=='w').length)
  +['USD','SYP'].map(u=>{const k=K[u],n=u==='USD'?'$':'ل.س';return cd('إجمالي المبيعات ('+n+')',fmt(k.t,u))+cd('المقبوض عند البيع ('+n+')',fmt(k.p,u))+cd('ديون جديدة ('+n+')',fmt(k.r,u))+cd('دفعات مسددة ('+n+')',fmt(k.y,u))+cd('الربح ('+n+')',fmt(prof(L,u),u))}).join('');
 $('dvB').innerHTML=L.map(s=>dRow(s,!!d.sales)).join('')||'<tr><td colspan="11" class="empty">لا توجد مبيعات في هذا اليوم.</td></tr>';
 $('dvP').innerHTML=P.map(p=>`<tr><td class="mut">${new Date(p.d).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}</td><td>${esc(p.cust)}</td><td>${fmt(Math.abs(p.amt),p.cur)}</td><td>${p.adj?(p.amt>0?'تخفيض / شطب دين':'زيادة دين'):'تسديد دفعة'}</td></tr>`).join('')||'<tr><td colspan="4" class="empty">لا توجد دفعات في هذا اليوم.</td></tr>';
 $('dvD').innerHTML=(d.debts||[]).map(x=>`<tr><td>${esc(x.c)}</td><td class="low">${fmt(x.amt,x.cur)}</td></tr>`).join('')||'<tr><td colspan="2" class="empty">لا توجد ديون قائمة عند الإغلاق.</td></tr>';
 open('mDV')}
function editCust(n){cvName=n;const c=custList().find(x=>x.name===n)||{phone:''};$('ceN').value=n;$('ceP').value=c.phone||'';$('ceDue').value=ceDue0=['USD','SYP'].map(u=>DM[n+'|'+u]).filter(Boolean).sort()[0]||'';closeAll();open('mCE')}
function delCust(n,b){const bal=debts()[n]||{USD:0,SYP:0};
 if(bal.USD>0.001||bal.SYP>0.001)return toast('لا يمكن حذف زبون عليه رصيد متبقٍ. سدّد رصيده أولاً');
 if(!b.dataset.c){b.dataset.c='1';b.textContent='تأكيد الحذف';setTimeout(()=>{if(b.isConnected){delete b.dataset.c;b.textContent='حذف'}},4000);return}
 const has=S.sales.some(s=>s.cust===n)||S.pays.some(p=>p.cust===n),r=(S.custs||[]).find(c=>c.name===n);
 if(has){if(r)r.hid=Date.now();else(S.custs=S.custs||[]).push({id:uid(),name:n,phone:'',d:0,hid:Date.now()})}
 else S.custs=(S.custs||[]).filter(c=>c.name!==n);
 save();closeAll();render();toast('تم حذف الزبون')}
$('custB').onclick=e=>{const b=e.target.closest('button');
 if(b){if(b.dataset.cw)waCust(b.dataset.cw);else if(b.dataset.ce)editCust(b.dataset.ce);else if(b.dataset.cd)delCust(b.dataset.cd,b);return}
 const r=e.target.closest('tr[data-cn]');if(r)openCust(r.dataset.cn)};
$('cvEd').onclick=()=>editCust(cvName);
$('cvDl').onclick=e=>delCust(cvName,e.currentTarget);
$('ceSave').onclick=()=>{const o=cvName,n=normName($('ceN').value),ph=$('ceP').value.trim();if(!n)return toast('اكتب اسم الزبون');
 if(n!==o&&custList().some(c=>c.name===n))return toast('الاسم مستخدم لزبون آخر');
 if(n!==o){S.sales.forEach(s=>{if(s.cust===o)s.cust=n});S.pays.forEach(p=>{if(p.cust===o)p.cust=n});(S.opening||[]).forEach(x=>{if(x.c===o)x.c=n});
  (S.days||[]).forEach(d=>{(d.sales||[]).forEach(s=>{if(s.cust===o)s.cust=n});(d.pays||[]).forEach(p=>{if(p.cust===o)p.cust=n});(d.debts||[]).forEach(x=>{if(x.c===o)x.c=n})})}
 let r=(S.custs=S.custs||[]).find(c=>c.name===o);if(!r){r={id:uid(),name:o,phone:'',d:0};S.custs.push(r)}
 r.name=n;r.phone=ph;{const nd=$('ceDue').value;if(nd!==ceDue0){setDue(n,null,nd);if(nd)r.dueDate=nd;else delete r.dueDate}}save();closeAll();render();toast('تم تعديل بيانات الزبون')};
$('cnSave').onclick=()=>{const n=normName($('cnN').value);if(!n)return toast('اكتب اسم الزبون');
 const r=(S.custs||[]).find(c=>c.name===n);
 if(r&&r.hid){delete r.hid;r.phone=$('cnP').value.trim();r.d=Date.now()}
 else{if(custList().some(c=>c.name===n))return toast('الزبون موجود مسبقاً');(S.custs=S.custs||[]).push({id:uid(),name:n,phone:$('cnP').value.trim(),d:Date.now()})}
 save();closeAll();render();toast('تمت إضافة الزبون')};
// ===== links between tabs =====
function custInfo(){const n=normName($('cust').value),el=$('custBal');if(!n){el.textContent='';return}
 const b=debts()[n]||{USD:0,SYP:0},tt=['USD','SYP'].filter(u=>b[u]>0.001).map(u=>fmt(b[u],u));
 el.innerHTML=custList().some(c=>c.name===n)?('زبون مسجّل \u2014 رصيده السابق: <b class="'+(tt.length?'low':'')+'">'+(tt.length?tt.join(' و '):'لا يوجد')+'</b>'):'زبون جديد \u2014 يُسجَّل تلقائياً عند الحفظ'}
$('cust').oninput=custInfo;
$('cvSale').onclick=()=>{const n=cvName;closeAll();document.querySelector('#nav button[data-t="sale"]').click();$('cust').value=n;custInfo();$('q').focus()};
document.addEventListener('click',e=>{const c=e.target.closest('[data-cn]');if(!c||c.closest('#custB'))return;closeAll();openCust(c.dataset.cn)});
// ===== linkage: cash, payments allocation, closed-day edit/cancel =====
var RM;
function itemOf(s){return S.items.find(x=>x.id===s.iid)||S.items.find(x=>x.name===s.item)}
function cashDay(c){return pcs(dayList(),c)} // المبيعات المقبوضة + دفعات الديون المسدَّدة منذ بداية اليوم (محسوبة داخل pcs)
function dayPays(d){return d.v2?(d.pays||[]).map(p=>S.pays.find(x=>x.id===p.id)).filter(Boolean):(d.pays||[]).map(p=>S.pays.find(x=>x.id===p.id)||p)}
function dayTot(d){const L=daySales(d),T={n:L.length,USD:0,SYP:0};L.forEach(s=>{T[s.cur]+=s.paid});dayPays(d).filter(p=>!p.adj).forEach(p=>{T[p.cur]+=p.amt});T.USD=rd(T.USD,'USD');T.SYP=rd(T.SYP,'SYP');return T}
function remMap(){const A=new Map(),by={},net={},M=new Map();
 (S.days||[]).forEach(d=>(d.sales||[]).forEach(s=>A.set(s.id,s)));S.sales.forEach(s=>A.set(s.id,s));
 [...A.values()].sort((a,b)=>a.d-b.d).forEach(s=>{if(!s.cust)return;const r=rd(s.total-s.paid,s.cur);if(r>0)(by[s.cust+'|'+s.cur]=by[s.cust+'|'+s.cur]||[]).push([s,r])});
 S.pays.forEach(p=>{const k=p.cust+'|'+p.cur;net[k]=(net[k]||0)+p.amt});
 Object.keys(by).forEach(k=>{let n=Math.max(0,net[k]||0);by[k].forEach(([s,r])=>{const x=Math.min(r,n);n-=x;M.set(s.id,rd(r-x,s.cur))})});
 return M}
function remOf(s){return rd(s.total-s.paid,s.cur)}
function later(){return ''}
function carry(s,g){const r=rd(s.total-s.paid,s.cur);if(!(r>0)||!s.cust)return;const op=S.opening=S.opening||[];
 let o=op.find(x=>x.c===s.cust&&x.cur===s.cur);if(!o){o={id:uid(),c:s.cust,cur:s.cur,amt:0,t:Date.now()};op.push(o)}
 o.amt=rd(o.amt+g*r,s.cur);if(Math.abs(o.amt)<0.0001)S.opening=op.filter(x=>x!==o)}
function cancelDaySale(d,s,b){
 if(!b.dataset.c){b.dataset.c='1';b.textContent='تأكيد الحذف';setTimeout(()=>{if(b.isConnected){delete b.dataset.c;b.textContent='حذف'}},4000);return}
 const i=d.sales.indexOf(s);d.sales.splice(i,1);carry(s,-1);
 if(s.cust&&((debts()[s.cust]||{})[s.cur]||0)<-0.001){carry(s,1);d.sales.splice(i,0,s);return toast('تعذّر الإلغاء: الزبون سدّد دفعات على هذه العملية. عدّل دفعاته أو احذفها أولاً')}
 const it=itemOf(s);if(it)it.q+=s.qty;
 d.n=d.sales.length;const T=dayTot(d);d.usd=T.USD;d.syp=T.SYP;
 save();render();openDay(d);toast(it?'تم إلغاء العملية وإرجاع الكمية للمخزون':'تم إلغاء العملية (الصنف محذوف فلم تُرجَع الكمية)')}
$('dvB').onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=S.days[vi];if(!d||!d.sales)return;
 if(b.dataset.de){const s=d.sales.find(x=>x.id===b.dataset.de);if(!s)return;ed=s;edDay=d;
  $('eItem').textContent=s.item;fillItemSel(s);$('eType').value=s.type;$('eCur').value=s.cur;$('eQty').value=s.qty;$('ePrice').value=s.price;$('ePaid').value=s.paid;$('eCust').value=s.cust||'';$('eNote').value=s.note||'';closeAll();open('mEdit')}
 else if(b.dataset.dx){const s=d.sales.find(x=>x.id===b.dataset.dx);if(s)cancelDaySale(d,s,b)}};
function fillItemSel(s){const cur=itemOf(s);
 $('eItemSel').innerHTML=(cur?'':'<option value="">'+esc(s.item)+' (محذوف)</option>')+S.items.map(i=>`<option value="${esc(i.id)}"${cur&&cur.id===i.id?' selected':''}>${esc(i.name)}${i.t?' · '+esc(i.t):''} (متوفر ${i.q})</option>`).join('')}
