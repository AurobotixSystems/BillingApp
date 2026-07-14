/* ===================== DATA LAYER ===================== */
const DEFAULT_ITEMS = [
  ["Carrot","🥕",40],["Beans","🫘",60],["Cluster Beans","🫘",60],["Beetroot","🔴",40],
  ["Corn","🌽",30],["Sweet Potato","🍠",50],["Potato","🥔",30],["Bitter Gourd","🥒",50],
  ["Bottle Gourd","🥒",30],["Onion","🧅",35],["Tomato","🍅",40],["Garlic","🧄",200],
  ["Ginger","🫚",120],["Mint","🌿",30],["Celery","🌿",80],["Curry Leaves","🌿",20],
  ["Greens (Spinach)","🥬",30],["Cabbage","🥬",25],["Cauliflower","🥦",40],["Brinjal","🍆",35],
  ["Ladies Finger","🫛",40],["Cucumber","🥒",30],["Capsicum","🫑",60],["Green Chilli","🌶️",80],
  ["Coriander","🌿",100],["Radish","🥕",30],["Drumstick","🌿",60]
];

function loadJSON(key, fallback){
  try{ const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
  catch(e){ return fallback; }
}
function saveJSON(key, val){ localStorage.setItem(key, JSON.stringify(val)); }

function initData(){
  if(!localStorage.getItem('vs_items_initialized')){
    const items = DEFAULT_ITEMS.map((d,i)=>({
      id: 'itm_'+Date.now()+'_'+i,
      name: d[0], emoji: d[1], price: d[2], unit:'kg', photo:null
    }));
    saveJSON('vs_items', items);
    localStorage.setItem('vs_items_initialized','1');
  }
  if(!localStorage.getItem('vs_settings')){
    saveJSON('vs_settings', {shopName:'Pragadhi Vegetable and Fruit Shop', qrImage:null});
  }
  if(!localStorage.getItem('vs_transactions')){
    saveJSON('vs_transactions', []);
  }
}
initData();

let items = loadJSON('vs_items', []);
let settings = loadJSON('vs_settings', {shopName:'Pragadhi Vegetable and Fruit Shop', qrImage:null});
let transactions = loadJSON('vs_transactions', []);
let cart = {}; // itemId -> qty
let reportRange = 'today';

/* ===================== NAVIGATION ===================== */
function go(screen){
  document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
  document.getElementById('screen-'+screen).classList.add('active');
  window.scrollTo(0,0);
  if(screen==='home') renderHome();
  if(screen==='addItem') renderItemList();
  if(screen==='billNow') renderBillGrid();
  if(screen==='payNow') renderPayScreen();
  if(screen==='report') renderReport();
  if(screen==='settings') renderSettings();
}

function toast(msg){
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(()=>t.classList.remove('show'), 2200);
}

function fmtMoney(n){ return '₹'+ (Math.round(n*100)/100).toLocaleString('en-IN'); }
function fmtQty(n){
  n = Math.round(n*100)/100;
  return (n%1===0 ? n.toFixed(0) : n.toFixed(2).replace(/0$/,'')) + ' kg';
}

/* ===================== HOME ===================== */
function renderHome(){
  document.getElementById('home-shopname').textContent = settings.shopName || 'xyz';
  const revenue = transactions.reduce((s,t)=>s+t.total,0);
  const qty = transactions.reduce((s,t)=>s+t.items.reduce((a,i)=>a+i.qty,0),0);
  document.getElementById('home-stat-revenue').textContent = fmtMoney(revenue);
  document.getElementById('home-stat-items').textContent = fmtQty(qty);
  document.getElementById('home-stat-bills').textContent = transactions.length;
}

/* ===================== ADD ITEM ===================== */
let newItemPhotoData = null;
document.getElementById('new-item-photo').addEventListener('change', function(e){
  const file = e.target.files[0];
  if(!file) return;
  const reader = new FileReader();
  reader.onload = function(ev){
    newItemPhotoData = ev.target.result;
    document.getElementById('new-item-photo-preview').innerHTML = '<img src="'+ev.target.result+'">';
  };
  reader.readAsDataURL(file);
});

function saveNewItem(){
  const name = document.getElementById('new-item-name').value.trim();
  const price = parseFloat(document.getElementById('new-item-price').value);
  if(!name){ toast('Please enter item name'); return; }
  if(isNaN(price) || price<=0){ toast('Please enter a valid price'); return; }
  items.push({
    id:'itm_'+Date.now(),
    name:name, emoji:'🥦', price:price, unit:'kg',
    photo:newItemPhotoData
  });
  saveJSON('vs_items', items);
  document.getElementById('new-item-name').value='';
  document.getElementById('new-item-price').value='';
  document.getElementById('new-item-photo').value='';
  document.getElementById('new-item-photo-preview').innerHTML='📷';
  newItemPhotoData=null;
  renderItemList();
  toast('Item added ✓');
}

function renderItemList(){
  const list = document.getElementById('item-list');
  document.getElementById('item-count').textContent = items.length;
  if(items.length===0){
    list.innerHTML = '<div class="empty"><span class="em">🥕</span>No items added yet.</div>';
    return;
  }
  list.innerHTML = items.map(it=>`
    <div class="item-row">
      <div class="item-thumb">${it.photo ? '<img src="'+it.photo+'">' : it.emoji}</div>
      <div class="item-info">
        <div class="nm">${escapeHtml(it.name)}</div>
        <div class="pr">₹${it.price} / kg</div>
      </div>
      <button class="icon-btn" onclick="deleteItem('${it.id}')">🗑️</button>
    </div>
  `).join('');
}

function deleteItem(id){
  if(!confirm('Remove this item from your shop list?')) return;
  items = items.filter(i=>i.id!==id);
  saveJSON('vs_items', items);
  delete cart[id];
  renderItemList();
  toast('Item removed');
}

function escapeHtml(s){
  return s.replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

/* ===================== BILL NOW ===================== */
function renderBillGrid(){
  const grid = document.getElementById('bill-grid');
  const emptyMsg = document.getElementById('bill-empty-items');
  if(items.length===0){
    grid.innerHTML=''; emptyMsg.style.display='block';
    updateTicket(); return;
  }
  emptyMsg.style.display='none';
  grid.innerHTML = items.map(it=>{
    const qty = cart[it.id] || 0;
    const sub = qty*it.price;
    return `
      <div class="bill-card ${qty>0?'has-qty':''}" id="card-${it.id}">
        <div class="photo">${it.photo ? '<img src="'+it.photo+'">' : it.emoji}</div>
        <div class="nm">${escapeHtml(it.name)}</div>
        <div class="pr">₹${it.price}/kg</div>
        <div class="qty-row">
          <button class="qty-btn minus" onclick="changeQty('${it.id}',-0.25)">−</button>
          <div class="qty-val" id="qtyval-${it.id}">${qty>0?fmtQty(qty):'0 kg'}</div>
          <button class="qty-btn" onclick="changeQty('${it.id}',0.25)">＋</button>
        </div>
        <div class="subtotal" id="sub-${it.id}">${qty>0?fmtMoney(sub):''}</div>
      </div>
    `;
  }).join('');
  updateTicket();
}

function changeQty(id, delta){
  const it = items.find(i=>i.id===id);
  if(!it) return;
  let qty = (cart[id]||0) + delta;
  qty = Math.max(0, Math.round(qty*100)/100);
  if(qty===0) delete cart[id]; else cart[id]=qty;

  const card = document.getElementById('card-'+id);
  const qtyEl = document.getElementById('qtyval-'+id);
  const subEl = document.getElementById('sub-'+id);
  if(card){
    card.classList.toggle('has-qty', qty>0);
    qtyEl.textContent = qty>0?fmtQty(qty):'0 kg';
    subEl.textContent = qty>0?fmtMoney(qty*it.price):'';
  }
  updateTicket();
}

function getCartTotal(){
  let total=0;
  Object.keys(cart).forEach(id=>{
    const it = items.find(i=>i.id===id);
    if(it) total += it.price*cart[id];
  });
  return total;
}

function updateTicket(){
  document.getElementById('ticket-total').textContent = fmtMoney(getCartTotal());
}

function clearBill(){
  if(Object.keys(cart).length===0) return;
  if(!confirm('Clear the current bill?')) return;
  cart = {};
  renderBillGrid();
  toast('Bill cleared');
}

function confirmLeaveBill(){
  if(Object.keys(cart).length>0){
    if(!confirm('Leave without saving this bill? Unpaid items will stay in the cart.')) return;
  }
  go('home');
}

/* ===================== PAY NOW ===================== */
function renderPayScreen(){
  document.getElementById('pay-amount').textContent = fmtMoney(getCartTotal());
  const box = document.getElementById('qr-box');
  if(settings.qrImage){
    box.innerHTML = '<img src="'+settings.qrImage+'"><div style="margin-top:10px;font-size:13px;color:var(--text-soft);">Scan to pay</div>';
  } else {
    box.innerHTML = '<div style="font-size:36px;">🔳</div><div style="margin-top:8px;font-weight:700;">No QR code added yet</div><div style="font-size:13px;color:var(--text-soft);margin-top:4px;">Add your payment QR from Settings</div>';
  }
}

function completePayment(){
  if(Object.keys(cart).length===0){ toast('Bill is empty'); return; }
  const lineItems = Object.keys(cart).map(id=>{
    const it = items.find(i=>i.id===id);
    return {id, name:it.name, qty:cart[id], price:it.price, subtotal: it.price*cart[id]};
  });
  const total = lineItems.reduce((s,i)=>s+i.subtotal,0);
  const txn = {
    id:'txn_'+Date.now(),
    timestamp: new Date().toISOString(),
    items: lineItems,
    total: total
  };
  transactions.push(txn);
  saveJSON('vs_transactions', transactions);
  cart = {};
  go('home');
  toast('Payment saved ✓');
}

/* ===================== SALES REPORT ===================== */
function setReportRange(r){
  reportRange = r;
  document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('active', t.dataset.range===r));
  renderReport();
}

function filterTxns(){
  const now = new Date();
  return transactions.filter(t=>{
    const d = new Date(t.timestamp);
    if(reportRange==='today'){
      return d.toDateString()===now.toDateString();
    }
    if(reportRange==='month'){
      return d.getMonth()===now.getMonth() && d.getFullYear()===now.getFullYear();
    }
    return true;
  });
}

function renderReport(){
  const filtered = filterTxns().slice().reverse();
  const revenue = filtered.reduce((s,t)=>s+t.total,0);
  const qty = filtered.reduce((s,t)=>s+t.items.reduce((a,i)=>a+i.qty,0),0);
  document.getElementById('rep-revenue').textContent = fmtMoney(revenue);
  document.getElementById('rep-qty').textContent = fmtQty(qty);

  const list = document.getElementById('txn-list');
  if(filtered.length===0){
    list.innerHTML = '<div class="empty"><span class="em">🧾</span>No bills in this period.</div>';
    return;
  }
  list.innerHTML = filtered.map(t=>{
    const d = new Date(t.timestamp);
    const dateStr = d.toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'});
    const timeStr = d.toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'});
    const itemNames = t.items.map(i=>i.name+' ('+fmtQty(i.qty)+')').join(', ');
    return `
      <div class="txn-item">
        <div class="top"><span>${fmtMoney(t.total)}</span><span>${dateStr}, ${timeStr}</span></div>
        <div class="meta">${escapeHtml(itemNames)}</div>
      </div>
    `;
  }).join('');
}

function downloadCSV(){
  if(transactions.length===0){ toast('No sales yet to export'); return; }
  let rows = [['Transaction ID','Date','Time','Item','Quantity (kg)','Price per kg','Item Subtotal','Bill Total']];
  transactions.forEach(t=>{
    const d = new Date(t.timestamp);
    const dateStr = d.toLocaleDateString('en-IN');
    const timeStr = d.toLocaleTimeString('en-IN');
    t.items.forEach(i=>{
      rows.push([t.id, dateStr, timeStr, i.name, i.qty, i.price, i.subtotal.toFixed(2), t.total.toFixed(2)]);
    });
  });
  const csv = rows.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\n');
  const blob = new Blob([csv], {type:'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'sales-report-'+new Date().toISOString().slice(0,10)+'.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  toast('Report downloaded ✓');
}

/* ===================== SETTINGS ===================== */
function renderSettings(){
  document.getElementById('settings-shopname').value = settings.shopName || '';
  const preview = document.getElementById('settings-qr-preview');
  preview.innerHTML = settings.qrImage ? '<img src="'+settings.qrImage+'">' : '🔳';
}

function saveShopName(){
  const name = document.getElementById('settings-shopname').value.trim();
  if(!name){ toast('Please enter a shop name'); return; }
  settings.shopName = name;
  saveJSON('vs_settings', settings);
  toast('Shop name saved ✓');
}

let pendingQR = null;
document.getElementById('settings-qr-input').addEventListener('change', function(e){
  const file = e.target.files[0];
  if(!file) return;
  const reader = new FileReader();
  reader.onload = function(ev){
    pendingQR = ev.target.result;
    document.getElementById('settings-qr-preview').innerHTML = '<img src="'+ev.target.result+'">';
  };
  reader.readAsDataURL(file);
});

function saveQR(){
  if(!pendingQR){ toast('Please choose a QR image first'); return; }
  settings.qrImage = pendingQR;
  saveJSON('vs_settings', settings);
  pendingQR = null;
  toast('QR code saved ✓');
}

function resetAllData(){
  if(!confirm('This will delete ALL items, bills and settings. This cannot be undone. Continue?')) return;
  if(!confirm('Are you absolutely sure? This is permanent.')) return;
  localStorage.clear();
  location.reload();
}

/* ===================== INIT ===================== */
renderHome();
