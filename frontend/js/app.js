const API_BASE = '/api';
const $ = id => document.getElementById(id);
let token = localStorage.getItem('sigudang_token') || '';
let me = JSON.parse(localStorage.getItem('sigudang_user') || 'null');
let page = 'dashboard', modalSubmit = null, suppliers = [], items = [];

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = v => new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(Number(v||0));
const date = v => v ? new Date(v).toLocaleString('id-ID') : '-';
const stockStatus = (stock, minimum) => Number(stock)===0 ? 'Habis' : Number(stock)<=Number(minimum) ? 'Menipis' : 'Tersedia';

function clearLocalSession() {
  token = '';
  me = null;
  localStorage.removeItem('sigudang_token');
  localStorage.removeItem('sigudang_user');
  $('appScreen')?.classList.add('hidden');
  $('authScreen')?.classList.remove('hidden');
}

async function api(path, options={}) {
  const headers = {'Content-Type':'application/json', ...(options.headers||{})};
  if(token) headers.Authorization=`Bearer ${token}`;
  const res=await fetch(`${API_BASE}${path}`,{...options,headers});
  const body=await res.json().catch(()=>({message:'Respons server tidak valid.'}));
  if(!res.ok) {
    if(res.status === 401 && token && path !== '/auth/login') {
      clearLocalSession();
    }
    throw new Error(body.message || 'Permintaan gagal.');
  }
  return body.data;
}
function notify(message, error=false) {
  const el=document.createElement('div');
  el.className=`fixed right-5 top-5 z-[80] rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-lg ${error?'bg-rose-600':'bg-zinc-900'}`;
  el.textContent=message;document.body.append(el);setTimeout(()=>el.remove(),3200);
}
const isAdmin=()=>me?.role==='Admin';
const navItems=[
 ['dashboard','▦','Dashboard'],['barang','▤','Data Barang'],['transaksi','⇄','Transaksi'],['supplier','♧','Supplier'],['laporan','▥','Laporan'],
 ['audit','◷','Audit Log'],['users','♙','Pengguna']
];
function closeSidebar(){
 $('sidebar')?.classList.remove('sidebar-open');
 $('sidebarBackdrop')?.classList.add('hidden');
 $('openSidebar')?.setAttribute('aria-expanded','false');
 document.body.classList.remove('sidebar-locked');
}
function openSidebar(){
 if(window.matchMedia('(min-width: 1024px)').matches)return;
 $('sidebar')?.classList.add('sidebar-open');
 $('sidebarBackdrop')?.classList.remove('hidden');
 $('openSidebar')?.setAttribute('aria-expanded','true');
 document.body.classList.add('sidebar-locked');
}
function renderNav(){
 const allowed=navItems.filter(([key])=>!(['audit','users','supplier'].includes(key))||isAdmin());
 $('nav').innerHTML=allowed.map(([key,icon,label])=>`<button data-page="${key}" class="nav-link flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm font-medium text-zinc-600 hover:bg-zinc-100 ${page===key?'nav-active':''}"><span class="w-5 text-center">${icon}</span>${label}</button>`).join('');
 $('nav').querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>{closeSidebar();go(b.dataset.page);});
}
$('openSidebar').onclick=openSidebar;
$('closeSidebar').onclick=closeSidebar;
$('sidebarBackdrop').onclick=closeSidebar;
window.addEventListener('resize',()=>{if(window.matchMedia('(min-width: 1024px)').matches)closeSidebar();});
function showApp(){
 $('authScreen').classList.add('hidden');$('appScreen').classList.remove('hidden');
 $('profile').innerHTML=`<div class="font-semibold">${esc(me.nama_lengkap)}</div><div class="text-xs text-zinc-500">${esc(me.role)}</div>`;
 $('topUser').textContent=me.nama_lengkap;$('topRole').textContent=me.role;
 renderNav();go('dashboard');
}
async function checkSetup(){
 try{
  const s=await api('/setup/status');
  if(s.needsAdmin){$('authForm').dataset.requiresSetupKey=s.requiresSetupKey?'1':'';$('authTitle').textContent='Buat Admin pertama';$('authDesc').textContent='Database masih kosong. Buat akun Admin untuk memulai.';$('nameWrap').classList.remove('hidden');$('authSubmit').textContent='Buat akun Admin';$('authForm').dataset.setup='1';}
 }catch(e){$('authMessage').textContent='Tidak dapat menghubungi API SIGUDANG. Periksa deployment atau koneksi server.';}
}
$('authForm').onsubmit=async e=>{
 e.preventDefault();$('authMessage').textContent='';
 const data={username:$('username').value.trim(),password:$('password').value};
 try{
  if($('authForm').dataset.setup){
   data.nama_lengkap=$('fullName').value.trim();
   const setupHeaders={};
   if($('authForm').dataset.requiresSetupKey){const setupKey=prompt('Masukkan kunci setup Admin yang diatur pada Environment Variables Vercel:');if(setupKey===null)return;setupHeaders['x-initial-admin-setup-key']=setupKey;}
   await api('/setup/admin',{method:'POST',headers:setupHeaders,body:JSON.stringify(data)});
   delete $('authForm').dataset.setup;notify('Admin pertama berhasil dibuat. Silakan login.');
   $('authTitle').textContent='Masuk ke akun';$('authDesc').textContent='Gunakan akun SIGUDANG untuk melanjutkan.';$('nameWrap').classList.add('hidden');$('authSubmit').textContent='Masuk';$('password').value='';
  }else{
   const d=await api('/auth/login',{method:'POST',body:JSON.stringify(data)});
   token=d.token;me=d.user;localStorage.setItem('sigudang_token',token);localStorage.setItem('sigudang_user',JSON.stringify(me));showApp();
  }
 }catch(err){$('authMessage').textContent=err.message;}
};
$('logout').onclick=async()=>{
  try {
    if(token) await api('/auth/logout',{method:'POST'});
  } catch(err) {
    notify(
      'Sesi di perangkat ini dikeluarkan, tetapi pencabutan di server gagal: ' + err.message,
      true
    );
  } finally {
    clearLocalSession();
  }
};
async function go(key){page=key;renderNav();const labels=Object.fromEntries(navItems.map(x=>[x[0],x[2]]));$('crumb').textContent=labels[key];$('pageTitle').textContent=labels[key];$('content').innerHTML='<div class="py-16 text-center text-sm text-zinc-500">Memuat data…</div>';
 try{
  if(key==='dashboard')await dashboard();
  if(key==='barang')await barang();
  if(key==='supplier')await supplier();
  if(key==='transaksi')await transaksi();
  if(key==='audit')await auditPage();
  if(key==='users')await users();
  if(key==='laporan')await laporan();
 }catch(e){$('content').innerHTML=`<div class="card text-rose-700">${esc(e.message)}</div>`;}
}
function heading(title,desc,action=''){return `<div class="mb-6 flex flex-wrap items-end justify-between gap-3"><div><h2 class="text-lg font-bold">${title}</h2><p class="mt-1 text-sm text-zinc-500">${desc}</p></div>${action}</div>`;}
function table(headers,rows){return `<div class="overflow-x-auto rounded-xl border border-zinc-200 bg-white"><table class="table w-full text-sm"><thead><tr>${headers.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows||`<tr><td colspan="${headers.length}" class="py-8 text-center text-zinc-400">Belum ada data.</td></tr>`}</tbody></table></div>`;}
function stat(label,value,sub=''){return `<div class="card"><div class="text-sm text-zinc-500">${label}</div><div class="mt-2 text-2xl font-extrabold tracking-tight">${value}</div><div class="mt-1 text-xs text-zinc-400">${sub}</div></div>`;}
async function dashboard(){
 const d=await api('/dashboard');
 $('content').innerHTML=heading('Ringkasan','Informasi persediaan dan aktivitas gudang.')+
 `<div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">${stat('Total barang',d.total_barang||0,'Barang aktif')}${stat('Stok menipis',d.stok_menipis||0,'Di atas 0 hingga batas minimum')}${stat('Stok habis',d.stok_habis||0,'Stok tepat 0')}${isAdmin()?stat('Omzet',money(d.omzet),'Dari barang terjual')+stat('Keuntungan kotor',money(d.keuntungan_kotor),'Belum dikurangi biaya operasional'):stat('Hak akses','Pegawai','Ringkasan operasional')+stat('Status akun','Aktif','Akses transaksi')}</div>
 <div class="mt-6 card"><h3 class="mb-4 font-bold">Peringatan stok minimum</h3>${table(['Kode','Nama barang','Stok','Minimum','Status'],(d.barang_menipis||[]).map(b=>{const habis=Number(b.stok)===0;return `<tr><td>${esc(b.id_barang)}</td><td class="font-medium">${esc(b.nama_barang)}</td><td>${b.stok} ${esc(b.satuan_unit)}</td><td>${b.stok_minimum}</td><td><span class="rounded-full ${habis?'bg-rose-50 text-rose-700':'bg-amber-50 text-amber-700'} px-2 py-1 text-xs">${habis?'Habis':'Menipis'}</span></td></tr>`}).join(''))}</div>`;
}
async function loadLookups(){[items,suppliers]=await Promise.all([api('/barang'),api('/suppliers')]);}
async function barang(showInactive=false){
 const suffix=showInactive&&isAdmin()?'?include_inactive=1':'';
 const supplierSuffix='';
 [items,suppliers]=await Promise.all([api('/barang'+suffix),api('/suppliers'+supplierSuffix)]);
 const rows=items.map(b=>`<tr><td>${esc(b.id_barang)}</td><td class="font-semibold">${esc(b.nama_barang)}</td><td>${esc(b.nama_supplier||'-')}</td><td>${money(b.harga_beli)}</td><td>${money(b.harga_jual)}</td><td>${b.stok} ${esc(b.satuan_unit)}</td><td>${b.stok_minimum}</td><td><span class="rounded-full px-2 py-1 text-xs ${stockStatus(b.stok,b.stok_minimum)==='Habis'?'bg-rose-50 text-rose-700':stockStatus(b.stok,b.stok_minimum)==='Menipis'?'bg-amber-50 text-amber-700':'bg-emerald-50 text-emerald-700'}">${stockStatus(b.stok,b.stok_minimum)}</span></td><td>${b.status_aktif?'Aktif':'Nonaktif'}</td><td>${isAdmin()?(Number(b.status_aktif)===1?`<button class="text-xs font-semibold underline" data-barang-action="edit" data-id="${esc(b.id_barang)}">Edit</button> <button class="ml-2 text-xs font-semibold text-rose-600 underline" data-barang-action="deactivate" data-id="${esc(b.id_barang)}">Nonaktifkan</button>`:`<button class="text-xs font-semibold text-emerald-700 underline" data-barang-action="activate" data-id="${esc(b.id_barang)}">Aktifkan kembali</button>`):'-'}</td></tr>`).join('');
 const action=isAdmin()?`<div class="flex flex-wrap gap-2"><button class="btn btn-light" id="toggleInactiveBarang">${showInactive?'Sembunyikan data nonaktif':'Tampilkan data nonaktif'}</button><button class="btn btn-dark" id="addItem">+ Tambah barang</button></div>`:'';
 $('content').innerHTML=heading('Data Barang',showInactive?'Daftar barang aktif dan nonaktif.':'Daftar persediaan barang aktif.',action)+table(['Kode','Nama barang','Supplier','Harga beli','Harga jual','Stok','Min.','Status stok','Status data','Aksi'],rows);
 if(isAdmin()){
  $('addItem').onclick=()=>itemForm();
  $('toggleInactiveBarang').onclick=()=>barang(!showInactive);
  $('content').querySelectorAll('[data-barang-action]').forEach(button=>{
   button.addEventListener('click',()=>{
    const id=button.dataset.id;
    const action=button.dataset.barangAction;
    if(action==='edit') window.editBarang(id);
    if(action==='deactivate') window.deleteBarang(id);
    if(action==='activate') window.restoreBarang(id);
   });
  });
 }
}
function supplierOptions(value=''){return `<option value="">Tanpa supplier</option>`+suppliers.map(s=>`<option value="${s.id_supplier}" ${String(value)===String(s.id_supplier)?'selected':''}>${esc(s.nama_supplier)}</option>`).join('');}
function itemForm(b=null){
 openModal(b?'Edit barang':'Tambah barang',[
 ['id_barang','Kode barang',b?.id_barang||'',!b,'text'],
 ['nama_barang','Nama barang',b?.nama_barang||'',true,'text'],
 ['satuan_unit','Satuan',b?.satuan_unit||'pcs',true,'text'],
 ['harga_beli','Harga beli',b?.harga_beli??0,true,'number'],
 ['harga_jual','Harga jual',b?.harga_jual??0,true,'number'],
 ['stok_minimum','Stok minimum',b?.stok_minimum??5,true,'number']
 ],async d=>{
  d.id_supplier=d.id_supplier||null;
  await api(b?`/barang/${encodeURIComponent(b.id_barang)}`:'/barang',{method:b?'PUT':'POST',body:JSON.stringify(d)});notify('Data barang tersimpan.');go('barang');
 },`<label class="block text-sm">Supplier<select class="field mt-1" name="id_supplier">${supplierOptions(b?.id_supplier)}</select></label>`);
}
window.editBarang=async id=>{const b=items.find(x=>x.id_barang===id);itemForm(b);};
window.deleteBarang=async id=>{if(confirm('Nonaktifkan barang ini?'))try{await api(`/barang/${encodeURIComponent(id)}`,{method:'DELETE'});notify('Barang dinonaktifkan.');go('barang');}catch(e){notify(e.message,true);}};
window.restoreBarang=async id=>{if(confirm('Aktifkan kembali barang ini?'))try{await api(`/barang/${encodeURIComponent(id)}/activate`,{method:'PATCH'});notify('Barang berhasil diaktifkan kembali.');go('barang');}catch(e){notify(e.message,true);}};
async function supplier(showInactive=false){
 const suffix=showInactive&&isAdmin()?'?include_inactive=1':'';
 suppliers=await api('/suppliers'+suffix);
 const rows=suppliers.map(s=>`<tr><td>${s.id_supplier}</td><td class="font-semibold">${esc(s.nama_supplier)}</td><td>${esc(s.no_telepon||'-')}</td><td>${esc(s.alamat||'-')}</td><td>${s.status_aktif?'Aktif':'Nonaktif'}</td><td>${isAdmin()?(Number(s.status_aktif)===1?`<button class="text-xs underline" onclick="editSupplier(${s.id_supplier})">Edit</button> <button class="ml-2 text-xs text-rose-600 underline" onclick="deleteSupplier(${s.id_supplier})">Nonaktifkan</button>`:`<button class="text-xs text-emerald-700 underline" onclick="restoreSupplier(${s.id_supplier})">Aktifkan kembali</button>`):'-'}</td></tr>`).join('');
 const action=isAdmin()?`<div class="flex flex-wrap gap-2"><button class="btn btn-light" id="toggleInactiveSupplier">${showInactive?'Sembunyikan data nonaktif':'Tampilkan data nonaktif'}</button><button class="btn btn-dark" id="addSupplier">+ Tambah supplier</button></div>`:'';
 $('content').innerHTML=heading('Supplier',showInactive?'Data supplier aktif dan nonaktif.':'Data pemasok barang.',action)+table(['ID','Nama supplier','Telepon','Alamat','Status','Aksi'],rows);
 if(isAdmin()){
  $('addSupplier').onclick=()=>supplierForm();
  $('toggleInactiveSupplier').onclick=()=>supplier(!showInactive);
 }
}
function supplierForm(s=null){openModal(s?'Edit supplier':'Tambah supplier',[['nama_supplier','Nama supplier',s?.nama_supplier||'',true,'text'],['no_telepon','Nomor telepon',s?.no_telepon||'',false,'text'],['alamat','Alamat',s?.alamat||'',false,'text']],async d=>{await api(s?`/suppliers/${s.id_supplier}`:'/suppliers',{method:s?'PUT':'POST',body:JSON.stringify(d)});notify('Supplier tersimpan.');go('supplier');});}
window.editSupplier=id=>{const selected=suppliers.find(s=>String(s.id_supplier)===String(id));if(!selected){notify('Supplier yang dipilih tidak ditemukan. Muat ulang halaman dan coba lagi.',true);return;}supplierForm(selected);};
window.deleteSupplier=async id=>{if(confirm('Nonaktifkan supplier ini? Barang terkait tetap aktif.'))try{await api(`/suppliers/${id}`,{method:'DELETE'});notify('Supplier dinonaktifkan.');go('supplier');}catch(e){notify(e.message,true);}};
window.restoreSupplier=async id=>{if(confirm('Aktifkan kembali supplier ini?'))try{await api(`/suppliers/${id}/activate`,{method:'PATCH'});notify('Supplier berhasil diaktifkan kembali.');go('supplier');}catch(e){notify(e.message,true);}};
async function transaksi(){
 await loadLookups();const list=await api('/transaksi');
 const rows=list.map(t=>`<tr><td>${date(t.tanggal_transaksi)}</td><td>${esc(t.nama_barang)}</td><td>${esc(t.jenis_transaksi)}</td><td>${t.jumlah} ${esc(t.satuan_unit)}</td><td>${esc(t.keterangan||'-')}</td>${isAdmin()?`<td>${money(t.nilai_transaksi||0)}</td>`:''}<td>${esc(t.dicatat_oleh)}</td></tr>`).join('');
 $('content').innerHTML=heading('Transaksi stok','Catat barang masuk, terjual, rusak, atau expired.','<button class="btn btn-dark" id="addTx">+ Transaksi baru</button>')+table(['Waktu','Barang','Jenis','Jumlah','Keterangan',...(isAdmin()?['Nilai transaksi']:[]),'Pengguna'],rows);
 $('addTx').onclick=()=>{
  const fields=`<label class="block text-sm">Barang<select class="field mt-1" name="id_barang" id="txItem" required>${items.map(b=>`<option value="${esc(b.id_barang)}" data-stock="${Number(b.stok)||0}" data-unit="${esc(b.satuan_unit)}" data-buy="${Number(b.harga_beli)||0}" data-sell="${Number(b.harga_jual)||0}">${esc(b.nama_barang)} (stok ${b.stok} ${esc(b.satuan_unit)})</option>`).join('')}</select></label>
  <label class="block text-sm">Jenis transaksi<select class="field mt-1" name="jenis_transaksi" id="txType"><option value="Masuk">Masuk</option><option value="Keluar">Keluar</option></select></label>
  <label class="block text-sm">Jumlah<input class="field mt-1" name="jumlah" id="txQty" type="number" min="1" step="1" value="1" required></label>
  <label class="block text-sm">Keterangan<select class="field mt-1" name="keterangan" id="txReason"><option>Suplai Masuk</option><option>Terjual</option><option>Rusak</option><option>Expired</option></select></label>
  <div class="rounded-xl border border-zinc-200 bg-zinc-50 p-4" id="txPreview"></div>`;
  openModal('Transaksi barang',[fields],async d=>{await api('/transaksi',{method:'POST',body:JSON.stringify(d)});notify('Transaksi berhasil.');go('transaksi');});
  const item=$('txItem'),type=$('txType'),qty=$('txQty'),reason=$('txReason');
  const syncReason=()=>{
   if(type.value==='Masuk'){reason.innerHTML='<option>Suplai Masuk</option>';reason.disabled=true;}
   else{reason.disabled=false;reason.innerHTML='<option>Terjual</option><option>Rusak</option><option>Expired</option>';}
   updatePreview();
  };
  const updatePreview=()=>{
   const opt=item.selectedOptions[0];if(!opt)return;
   const amount=Math.max(0,Number(qty.value)||0),stock=Number(opt.dataset.stock)||0,unit=opt.dataset.unit||'';
   const incoming=type.value==='Masuk',reasonValue=reason.value;
   const after=stock+(incoming?amount:-amount);
   const price= incoming||reasonValue!=='Terjual'?Number(opt.dataset.buy)||0:Number(opt.dataset.sell)||0;
   const value=price*amount;
   const valueLabel=incoming?'Total nilai barang masuk':reasonValue==='Terjual'?'Total penjualan':'Estimasi nilai barang keluar';
   const financial=isAdmin()?`<div class="mt-3 border-t border-zinc-200 pt-3"><div class="flex justify-between gap-3 text-sm text-zinc-600"><span>Harga satuan (${incoming||reasonValue!=='Terjual'?'harga beli':'harga jual'})</span><strong>${money(price)}</strong></div><div class="mt-2 flex justify-between gap-3"><span class="text-sm font-semibold">${valueLabel}</span><strong class="text-base">${money(value)}</strong></div></div>`:'';
   $('txPreview').innerHTML=`<div class="text-xs font-bold uppercase tracking-wide text-zinc-500">Ringkasan transaksi</div><div class="mt-2 grid grid-cols-2 gap-3"><div><div class="text-xs text-zinc-500">Stok sebelum</div><div class="font-semibold">${stock} ${esc(unit)}</div></div><div><div class="text-xs text-zinc-500">${incoming?'Jumlah masuk':'Jumlah keluar'}</div><div class="font-semibold">${amount} ${esc(unit)}</div></div></div><div class="mt-3 rounded-lg bg-white p-3"><div class="text-xs text-zinc-500">Perkiraan stok setelah transaksi</div><div class="text-xl font-bold ${after<0?'text-rose-600':'text-zinc-900'}">${after} ${esc(unit)}</div>${after<0?'<div class="mt-1 text-xs text-rose-600">Jumlah melebihi stok tersedia.</div>':''}</div>${financial}`;
  };
  item.onchange=updatePreview;type.onchange=syncReason;qty.oninput=updatePreview;reason.onchange=updatePreview;syncReason();
 };
}
async function auditPage(){const logs=await api('/audit-log');$('content').innerHTML=heading('Audit Log','Riwayat tambah, edit, hapus, dan transaksi.')+table(['Waktu','Pengguna','Aktivitas','Deskripsi'],logs.map(l=>`<tr><td>${date(l.tanggal_aktivitas)}</td><td>${esc(l.nama_pengguna)}</td><td><span class="rounded-full bg-zinc-100 px-2 py-1 text-xs">${esc(l.aktivitas)}</span></td><td>${esc(l.deskripsi)}</td></tr>`).join(''));}
async function users(){
 const list=await api('/users');
 const rows=list.map(u=>`<tr><td>${esc(u.nama_lengkap)}</td><td>${esc(u.username)}</td><td>${esc(u.role)}</td><td>${Number(u.status_aktif)===1?'Aktif':'Nonaktif'}</td><td>${Number(u.status_aktif)===1?`${String(u.id_user)!==String(me.id_user)?`<button class="text-xs font-semibold text-rose-600 underline" onclick="deactivateUser(${u.id_user})">Nonaktifkan</button>`:'-'}`:`<button class="text-xs font-semibold text-emerald-700 underline" onclick="restoreUser(${u.id_user})">Aktifkan kembali</button>`}</td></tr>`).join('');
 $('content').innerHTML=heading('Pengguna','Kelola akun Admin dan Pegawai. Data nonaktif tetap tersimpan dan dapat diaktifkan kembali.','<button class="btn btn-dark" id="addUser">+ Tambah pengguna</button>')+table(['Nama','Username','Role','Status','Aksi'],rows);
 $('addUser').onclick=()=>openModal('Tambah pengguna',[['nama_lengkap','Nama lengkap','',true,'text'],['username','Username','',true,'text'],['password','Password (minimal 8 karakter)','',true,'password'],`<label class="block text-sm">Role<select class="field mt-1" name="role"><option>Pegawai</option><option>Admin</option></select></label>`],async d=>{await api('/users',{method:'POST',body:JSON.stringify(d)});notify('Pengguna ditambahkan.');go('users');});
}
window.deactivateUser=async id=>{if(confirm('Nonaktifkan akun pengguna ini?'))try{await api(`/users/${id}`,{method:'DELETE'});notify('Akun pengguna dinonaktifkan.');go('users');}catch(e){notify(e.message,true);}};
window.restoreUser=async id=>{if(confirm('Aktifkan kembali akun ini?'))try{await api(`/users/${id}/activate`,{method:'PATCH'});notify('Akun pengguna berhasil diaktifkan kembali.');go('users');}catch(e){notify(e.message,true);}};
async function laporan(){
 $('content').innerHTML=heading('Laporan','Laporan transaksi dan persediaan.')+`<div class="card mb-5"><div class="grid gap-3 sm:grid-cols-3"><label class="text-sm">Dari tanggal<input id="from" type="date" class="field mt-1"></label><label class="text-sm">Sampai tanggal<input id="to" type="date" class="field mt-1"></label><button id="filterReport" class="btn btn-dark self-end">Tampilkan laporan</button></div></div><div id="reportResult"></div>`;
 $('filterReport').onclick=renderReport;await renderReport();
}
async function renderReport(){
 const from=$('from').value,to=$('to').value;
 const q=from&&to?`?dari=${from}&sampai=${to}`:'';
 const d=await api('/laporan'+q);
 const metrics=isAdmin()?`<div class="mb-4 grid gap-3 sm:grid-cols-2">${stat('Omzet',money(d.omzet),'Penjualan barang')}${stat('Keuntungan kotor',money(d.keuntungan_kotor),'Sebelum biaya operasional')}</div>`:'';
 const reportRows=(d.transaksi||[]).map(t=>({...t,...(isAdmin()?{nilai_transaksi:Number(t.jumlah)*(t.jenis_transaksi==='Keluar'&&t.keterangan==='Terjual'?Number(t.harga_jual_saat_transaksi):Number(t.harga_beli_saat_transaksi))}: {})}));
 const rows=reportRows.map(t=>`<tr><td>${date(t.tanggal_transaksi)}</td><td>${esc(t.nama_barang)}</td><td>${esc(t.jenis_transaksi)}</td><td>${t.jumlah} ${esc(t.satuan_unit||'')}</td><td>${esc(t.keterangan||'-')}</td>${isAdmin()?`<td>${money(t.nilai_transaksi)}</td>`:''}</tr>`).join('');
 $('reportResult').innerHTML=metrics+`<div class="mb-3 flex justify-end gap-2 report-actions" id="reportActions"><button class="btn btn-light" id="printReport">Cetak / Simpan PDF</button><button class="btn btn-light" id="csv">Unduh CSV (Excel)</button></div>`+table(['Tanggal','Barang','Jenis','Jumlah','Keterangan',...(isAdmin()?['Nilai transaksi']:[])],rows);
 $('csv').onclick=()=>downloadCSV(reportRows,isAdmin());$('printReport').onclick=printReport;
}
function printReport(){
 const w=window.open('','_blank');
 if(!w){notify('Izinkan pop-up untuk mencetak laporan.',true);return;}
 const report=$('reportResult').cloneNode(true);
 report.querySelector('#reportActions')?.remove();
 report.querySelectorAll('button').forEach(button=>button.remove());
 const printable=report.innerHTML;
 w.document.open();
 w.document.write(`<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Laporan SIGUDANG</title><style>
  @page{size:A4 landscape;margin:14mm}*{box-sizing:border-box}body{font-family:Arial,sans-serif;color:#18181b;margin:0;font-size:12px}h1{font-size:22px;margin:0 0 6px}.print-meta{color:#52525b;margin:0 0 18px}.print-content{width:100%}.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-bottom:16px}.card{border:1px solid #d4d4d8;border-radius:8px;padding:12px}.card .text-sm{font-size:11px;color:#52525b}.card .text-2xl{font-size:20px;font-weight:700;margin:8px 0}.card .text-xs{font-size:10px;color:#71717a}table{width:100%;border-collapse:collapse;font-size:11px;margin-top:8px}thead{display:table-header-group}tr{break-inside:avoid}th,td{border:1px solid #d4d4d8;padding:8px;text-align:left}th{background:#f4f4f5;font-weight:700}.overflow-x-auto{overflow:visible}@media print{button,.report-actions{display:none!important}}
 </style></head><body><h1>Laporan SIGUDANG</h1><p class="print-meta">Dicetak: ${new Date().toLocaleString('id-ID')}</p><main class="print-content">${printable}</main><script>window.addEventListener('load',()=>{window.focus();window.print();});<\/script></body></html>`);
 w.document.close();
}
function downloadCSV(rows,includeAmount=false){
 const cols=['tanggal_transaksi','nama_barang','jenis_transaksi','jumlah','satuan_unit','keterangan','dicatat_oleh',...(includeAmount?['nilai_transaksi']:[])];
 const csv=[cols.join(','),...rows.map(r=>cols.map(c=>`"${String(r[c]??'').replace(/"/g,'""')}"`).join(','))].join('\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));a.download='laporan-sigudang.csv';a.click();URL.revokeObjectURL(a.href);
}
function openModal(title,fields,onSubmit,extra=''){
 $('modalTitle').textContent=title;$('modalForm').innerHTML=fields.map(f=>Array.isArray(f)?`<label class="block text-sm">${esc(f[1])}<input class="field mt-1" name="${f[0]}" value="${esc(f[2])}" ${f[3]?'required':''} type="${f[4]||'text'}"></label>`:f).join('')+extra+`<div class="flex justify-end gap-2 pt-3"><button type="button" id="cancelModal" class="btn btn-light">Batal</button><button class="btn btn-dark">Simpan</button></div>`;
 $('modal').classList.remove('hidden');$('modal').classList.add('flex');$('cancelModal').onclick=closeModal;
 $('modalForm').onsubmit=async e=>{e.preventDefault();const data=Object.fromEntries(new FormData(e.target).entries());try{await onSubmit(data);closeModal();}catch(err){notify(err.message,true);}};
}
function closeModal(){$('modal').classList.add('hidden');$('modal').classList.remove('flex');}
$('modalClose').onclick=closeModal;
if(token&&me){showApp();}else{$('authScreen').classList.remove('hidden');checkSetup();}
