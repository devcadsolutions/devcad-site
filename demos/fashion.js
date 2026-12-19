(() => {
'use strict';
const products=JSON.parse(document.querySelector('#fashion-products').textContent);
const bag=[];
const currency=new Intl.NumberFormat('en-PH',{style:'currency',currency:'PHP',maximumFractionDigits:0});
const bagDialog=document.querySelector('#demo-bag');
const quick=document.querySelector('#quick-dialog');
let quickId=null;
function status(message){document.querySelector('#shop-status').textContent=message;}
function renderBag(){
 const container=document.querySelector('#bag-items');container.replaceChildren();
 if(!bag.length){const p=document.createElement('p');p.className='empty-bag';p.textContent='Your demo bag is empty. Explore the collection and choose a size to try it.';container.append(p);}
 bag.forEach((item,index)=>{
  const p=products.find(p=>p.id===item.id);const row=document.createElement('div');row.className='cart-item';
  const copy=document.createElement('div');const name=document.createElement('strong');name.textContent=p.name;const detail=document.createElement('small');detail.textContent=`Size ${item.size} / Quantity ${item.quantity} / ${currency.format(p.price*item.quantity)}`;copy.append(name,detail);
  const remove=document.createElement('button');remove.type='button';remove.textContent='Remove';remove.setAttribute('aria-label',`Remove ${p.name}, size ${item.size}`);remove.addEventListener('click',()=>{bag.splice(index,1);renderBag();status(`${p.name} removed from the demo bag.`);});
  row.append(copy,remove);container.append(row);
 });
 document.querySelector('#bag-count').textContent=String(bag.reduce((n,item)=>n+item.quantity,0));
 document.querySelector('#bag-total').textContent=currency.format(bag.reduce((n,item)=>n+products.find(p=>p.id===item.id).price*item.quantity,0));
}
document.querySelector('#open-bag').addEventListener('click',()=>{renderBag();bagDialog.showModal();});
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>document.getElementById(b.dataset.close).close()));
document.querySelectorAll('[data-add]').forEach(button=>button.addEventListener('click',()=>{
 const p=products.find(p=>p.id===button.dataset.add);const size=document.getElementById('size-'+p.id);
 if(!size.value){size.setCustomValidity('Choose a size to add this sample item.');size.reportValidity();size.focus();status(`Choose a size for ${p.name}.`);return;}
 size.setCustomValidity('');const existing=bag.find(item=>item.id===p.id&&item.size===size.value);
 if(existing)existing.quantity++;else bag.push({id:p.id,size:size.value,quantity:1});
 renderBag();status(`${p.name}, size ${size.value}, added. Quantity of this item and size in the demo bag: ${existing?existing.quantity:1}.`);
 const label=button.childNodes[0];label.textContent='Added to demo bag ';clearTimeout(button._resetLabel);button._resetLabel=setTimeout(()=>{label.textContent='Add to demo bag ';},1500);
}));
document.querySelectorAll('.product select').forEach(s=>s.addEventListener('change',()=>s.setCustomValidity('')));
document.querySelectorAll('[data-filter]').forEach(button=>button.addEventListener('click',()=>{
 document.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
 let count=0;document.querySelectorAll('.product').forEach(p=>{p.hidden=button.dataset.filter!=='All'&&p.dataset.category!==button.dataset.filter;if(!p.hidden)count++;});
 status(`${count} sample products shown.`);
}));
document.querySelectorAll('[data-quick]').forEach(button=>button.addEventListener('click',()=>{
 const p=products.find(p=>p.id===button.dataset.quick);quickId=p.id;document.querySelector('#quick-title').textContent=p.name;document.querySelector('#quick-description').textContent=p.description+' Sample price: '+currency.format(p.price)+'.';const image=document.querySelector('#quick-image');image.src=`../assets/fashion/${p.image}.jpg`;image.alt=p.alt;quick.showModal();
}));
document.querySelector('#quick-choose-size').addEventListener('click',()=>{quick.close();const card=document.getElementById('product-'+quickId);card.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'center'});card.querySelector('select').focus({preventScroll:true});});
renderBag();
})();
