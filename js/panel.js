(function(){
const $=s=>document.querySelector(s), get=(k,d)=>{try{return JSON.parse(sessionStorage.getItem('sg_'+k))??d}catch(e){return d}}, set=(k,v)=>sessionStorage.setItem('sg_'+k,JSON.stringify(v));
const h=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const rp=n=>'Rp'+Number(n||0).toLocaleString('id-ID');
const today=()=>new Date().toISOString().slice(0,10);
const tgl=d=>d?new Date(d).toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'}):'-';
const db=get('db',null)||Object.assign({reports:[],field:[]},JSON.parse(JSON.stringify(window.DEMO_DB)));
const users=sgUsers();
users.forEach((u,i)=>u.id=u.id||i+1+(Date.now()%100000)*(i>2));
const me=users.find(u=>u.email===get('me'));
if(!me){location.replace('login.html');return}
const save=()=>{set('db',db);set('users',users)};save();
const allDon=()=>get('donations',[]).filter(d=>d.status==='success').map(d=>({order_id:d.id,slug:d.slug,name:d.name,amount:+d.amount,message:d.message,email:d.email,date:today()})).reverse().concat(db.donations);
const raised=c=>c.collected+get('donations',[]).filter(d=>d.status==='success'&&d.slug===c.slug).reduce((s,d)=>s+ +d.amount,0);
const pct=c=>c.target>0?Math.round(raised(c)/c.target*1000)/10:0;
const color=p=>p>=75?'#22c55e':p>=50?'#3b82f6':p>=25?'#f59e0b':'#ef4444';
const camp=id=>db.campaigns.find(c=>c.id==id), user=id=>users.find(u=>u.id==id), bySlug=s=>db.campaigns.find(c=>c.slug===s);
const nid=a=>a.reduce((m,x)=>Math.max(m,x.id||0),0)+1;
const badge=s=>`<span class="badge ${s==='Darurat'?'bg-danger':s==='Waspada'?'bg-warning text-dark':'bg-primary'}">${h(s)}</span>`;
const rbadge=s=>({approved:'<span class="badge bg-success">Disetujui</span>',rejected:'<span class="badge bg-danger">Ditolak</span>'}[s]||'<span class="badge bg-warning text-dark">Menunggu</span>');
const head=(icon,title,sub,right='')=>`<div class="mb-4 d-flex justify-content-between align-items-center flex-wrap gap-2"><div><h5 class="fw-bold mb-1"><i class="fa-solid ${icon} text-primary me-2"></i>${h(title)}</h5><p class="text-muted small mb-0">${sub}</p></div><div class="d-flex gap-2">${right}</div></div>`;
const card=(body,cls='')=>`<div class="card border-0 shadow-sm ${cls}"><div class="card-body">${body}</div></div>`;
const table=(heads,rows,empty='Belum ada data.')=>card(`<div class="table-responsive"><table class="table table-hover align-middle mb-0"><thead class="table-light"><tr>${heads.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.length?rows.map(r=>`<tr>${r.map(x=>`<td>${x}</td>`).join('')}</tr>`).join(''):`<tr><td colspan="${heads.length}" class="text-center text-muted py-4">${empty}</td></tr>`}</tbody></table></div>`);
const stats=list=>`<div class="row g-3 mb-4">${list.map(([i,l,v])=>`<div class="col-sm-6 col-xl-4">${card(`<div class="d-flex align-items-center gap-3"><div class="rounded-3 p-3" style="background:#eff6ff"><i class="fa-solid ${i} fa-lg" style="color:#3b82f6"></i></div><div><div class="text-muted small">${l}</div><div class="fw-bold fs-5">${v}</div></div></div>`,'h-100')}</div>`).join('')}</div>`;
const field=(label,name,val='',type='text',extra='required')=>`<div class="mb-3"><label class="form-label small fw-semibold">${label}</label>${type==='area'?`<textarea class="form-control" name="${name}" rows="4" ${extra}>${h(val)}</textarea>`:`<input class="form-control" type="${type}" name="${name}" value="${h(val)}" ${extra}>`}</div>`;
const select=(label,name,opts,val='')=>`<div class="mb-3"><label class="form-label small fw-semibold">${label}</label><select class="form-select" name="${name}" required>${opts.map(o=>{const[v,t]=Array.isArray(o)?o:[o,o];return`<option value="${h(v)}" ${v==val?'selected':''}>${h(t)}</option>`}).join('')}</select></div>`;
const form=(act,inner,btn='Simpan',cls='btn-primary')=>`<form data-do="${act}">${inner}<button class="btn ${cls}" type="submit">${btn}</button></form>`;
const del=(act,label='<i class="fa-solid fa-trash"></i>')=>`<button class="btn btn-sm btn-outline-danger" data-del="${act}">${label}</button>`;
const link=(to,label,cls='btn btn-sm btn-outline-primary')=>`<a class="${cls}" href="#${to}">${label}</a>`;
const toast=(t,icon='success')=>window.Swal?Swal.fire({toast:true,position:'top-end',icon,title:t,showConfirmButton:false,timer:3000}):alert(t);
const campTable=(list,extra)=>table(['#','Kampanye','Lokasi','Status','Target','Terkumpul',''],list.map((c,i)=>[i+1,h(c.title),h(c.location),badge(c.status),rp(c.target),rp(raised(c)),extra?extra(c):'']));

const campForm=c=>`<div class="row"><div class="col-lg-8">${card(form('campaign:'+(c.id||''),
 field('Judul','title',c.title)+field('Lokasi','location',c.location)+field('Kategori','category',c.category)+select('Status','status',['Aktif','Darurat','Waspada'],c.status)+field('Target Dana (Rp)','target',c.target,'number','required min="0"')+field('Sisa Hari','days_left',c.days_left,'number','required min="0"')+field('Tanggal Publikasi','date',c.date||today(),'date')+field('Jumlah Korban','victims',c.victims,'number','min="0"')+field('Deskripsi Singkat','short',c.short,'area','required maxlength="500"')+field('Deskripsi Lengkap','long',c.long,'area')+field('Kebutuhan (Nama | Jumlah per baris)','needs',c.needs,'area','')+field('Gambar','image','','file','accept="image/*"')+field('Latitude','latitude',c.latitude,'number','step="any"')+field('Longitude','longitude',c.longitude,'number','step="any"')))}</div></div>`;

const pages={
admin:{
 dashboard:()=>head('fa-gauge','Dashboard Admin','Ringkasan data SIGANA.')+stats([['fa-users','Pengguna',users.length],['fa-hand-holding-heart','Kampanye',db.campaigns.length],['fa-circle-dot','Kampanye Aktif',db.campaigns.filter(c=>c.status==='Aktif').length],['fa-shield-halved','Relawan',users.filter(u=>u.role==='relawan').length],['fa-coins','Total Donasi',rp(allDon().reduce((s,d)=>s+d.amount,0))],['fa-check','Donasi Berhasil',allDon().length]])+campTable(db.campaigns.slice(0,3),c=>link('campaign/'+c.id,'Detail')),
 users:()=>head('fa-users','Kelola Pengguna','Lihat, cari, dan atur semua pengguna terdaftar.')+`<input class="form-control mb-3" id="q" placeholder="Cari nama atau email...">`+table(['#','Nama','Email','Role',''],users.map((u,i)=>[i+1,h(u.name),h(u.email),u===me?`<span class="badge bg-primary">${u.role} (Anda)</span>`:`<select class="form-select form-select-sm" data-role="${u.id}">${['user','relawan','admin'].map(r=>`<option ${r===u.role?'selected':''}>${r}</option>`).join('')}</select>`,u===me?'':del('user:'+u.id)])),
 campaigns:()=>head('fa-hand-holding-heart','Kampanye Bencana','Kelola kampanye bencana dan tinjau progres setiap program.',link('campaign-new','<i class="fa-solid fa-plus me-2"></i>Tambah Kampanye','btn btn-success btn-sm'))+`<div class="row g-3">${db.campaigns.map(c=>`<div class="col-lg-6">${card(`<div class="d-flex justify-content-between align-items-start mb-3"><div><h6 class="fw-semibold mb-1">${h(c.title)}</h6><div class="small text-muted">${h(c.location)}</div></div>${badge(c.status)}</div><div class="small text-muted mb-2">Terkumpul ${rp(raised(c))} dari ${rp(c.target)}</div><div class="progress" style="height:8px"><div class="progress-bar" style="width:${Math.min(pct(c),100)}%;background:${color(pct(c))}"></div></div><div class="mt-3 d-flex justify-content-between"><span class="small text-muted">${pct(c)}%</span><a class="link-primary small" href="#campaign/${c.id}">Detail</a></div>`,'h-100')}</div>`).join('')}</div>`,
 'campaign-new':()=>head('fa-plus','Tambah Kampanye','Isi data kampanye baru.')+campForm({}),
 'campaign-edit':id=>head('fa-pen-to-square','Edit Kampanye','')+campForm(camp(id)),
 campaign:id=>{const c=camp(id);return head('fa-circle-info',c.title,'Rincian lengkap kampanye bencana dan status dana terkumpul.',link('campaign-edit/'+id,'Edit','btn btn-warning btn-sm')+del('campaign:'+id,'Hapus')+link('campaigns','Kembali','btn btn-outline-secondary btn-sm'))+`<div class="row g-4"><div class="col-xl-8">${card(`<img src="${h(c.image)}" class="img-fluid rounded-4 w-100 mb-4"><h6 class="fw-semibold">Deskripsi Singkat</h6><p class="text-muted">${h(c.short)}</p><h6 class="fw-semibold">Deskripsi Lengkap</h6><p class="text-muted">${h(c.long)}</p><p>Kategori: <b>${h(c.category)}</b><br>Lokasi: <b>${h(c.location)}</b><br>Tanggal Publikasi: <b>${tgl(c.date)}</b><br>Jumlah Korban: <b>${h(c.victims||'-')}</b></p>`)}</div><div class="col-xl-4">${card(`${badge(c.status)}<p class="mt-3">Sisa Hari: <b>${h(c.days_left)}</b><br>Target Donasi: <b>${rp(c.target)}</b><br>Terkumpul: <b>${rp(raised(c))}</b></p><div class="progress" style="height:12px"><div class="progress-bar" style="width:${Math.min(pct(c),100)}%;background:${color(pct(c))}"></div></div><p class="small text-muted mt-2">${pct(c)}% terkumpul</p><p class="small">Latitude: ${h(c.latitude||'-')}<br>Longitude: ${h(c.longitude||'-')}</p>`)}</div></div>`},
 donations:()=>head('fa-money-bill-transfer','Donasi','Daftar donasi berhasil.')+table(['#','Order ID','Donatur','Kampanye','Nominal','Tanggal'],allDon().map((d,i)=>[i+1,h(d.order_id),h(d.name),h(bySlug(d.slug)?.title||'-'),rp(d.amount),tgl(d.date)])),
 reports:f=>head('fa-triangle-exclamation','Laporan Bencana dari Pengguna','Verifikasi laporan, lalu setujui untuk membuka kampanye donasi.',['','pending','approved','rejected'].map((s,i)=>link('reports'+(s?'/'+s:''),['Semua','Menunggu','Disetujui','Ditolak'][i],'btn btn-sm btn-outline-secondary'+((f||'')===s?' active':''))).join(''))+table(['#','Judul','Pelapor','Lokasi','Status','Dikirim',''],db.reports.filter(r=>!f||r.status===f).map((r,i)=>[i+1,`${h(r.title)}<div class="small text-muted">${h(r.category)}</div>`,h(user(r.user)?.name||'-'),h(r.location),rbadge(r.status),tgl(r.date),link('report/'+r.id,'Detail')]),'Belum ada laporan.'),
 report:id=>{const r=db.reports.find(x=>x.id==id);return link('reports','Kembali','small d-inline-block mb-3')+`<div class="row g-4"><div class="col-lg-8">${card(`<h5 class="fw-bold">${h(r.title)} ${rbadge(r.status)}</h5><p class="small text-muted">${h(r.location)} · ${h(r.category)} · ${h(user(r.user)?.name||'-')}</p>${r.photo?`<img src="${r.photo}" class="img-fluid rounded mb-3" style="max-height:320px">`:''}<p style="white-space:pre-line">${h(r.description)}</p>${r.note?`<div class="alert alert-secondary small">Catatan admin: ${h(r.note)}</div>`:''}`)}</div><div class="col-lg-4">${r.status==='pending'?card('<h6 class="fw-semibold text-success">Setujui &amp; Buat Kampanye</h6>'+form('approve:'+id,field('Target Dana (Rp)','target',50000000,'number','required min="100000"')+field('Durasi (hari)','days_left',30,'number','required min="1" max="365"')+select('Status Kampanye','status',['Darurat','Waspada','Aktif'],'Aktif')+field('Catatan (opsional)','note','','area',''),'Setujui','btn-success w-100'),'mb-3')+card('<h6 class="fw-semibold text-danger">Tolak Laporan</h6>'+form('reject:'+id,field('Alasan Penolakan','note','','area'),'Tolak','btn-outline-danger w-100')):card('Laporan ini sudah diproses.')}</div></div>`},
 field:()=>head('fa-clipboard-list','Laporan Lapangan','Laporan dari relawan.')+table(['#','Judul','Relawan','Kampanye','Isi','Tanggal'],db.field.map((r,i)=>[i+1,h(r.title),h(user(r.user)?.name),h(camp(r.campaign)?.title),h(r.content)+(r.photo?`<br><img src="${r.photo}" style="max-width:150px">`:''),tgl(r.date)])),
 messages:()=>head('fa-envelope','Pesan Masuk','Pesan dari halaman Kontak.')+table(['#','Nama','Email','Subjek','Pesan',''],get('messages',[]).map((m,i)=>[i+1,h(m.name),h(m.email),h(m.subject),h(m.message),del('message:'+i)]),'Belum ada pesan.'),
 transparency:()=>head('fa-file-lines','Laporan Transparansi','Kelola penggunaan dana tiap kampanye.')+table(['#','Kampanye','Status','Terkumpul','Terpakai',''],db.campaigns.map((c,i)=>[i+1,h(c.title),h(c.report.status),rp(raised(c)),rp(c.report.used),link('transparency-edit/'+c.id,'Kelola')])),
 'transparency-edit':id=>{const c=camp(id),r=c.report;const kinds={allocations:['Alokasi Dana',[['Kategori','kategori'],['Nominal','nominal','number'],['Progress (%)','progress','number'],['Keterangan','desc']]],timeline:['Timeline',[['Tanggal','tanggal','date'],['Judul','judul'],['Deskripsi','deskripsi']]],evidence:['Foto Bukti',[['Foto','photo','file'],['Keterangan','desc']]],docs:['Dokumen',[['ID Dokumen','doc_id'],['Nama','nama'],['Nominal','nominal','number'],['Berkas','berkas','file']]]};return head('fa-file-lines',c.title,'Dana terkumpul '+rp(raised(c)),link('transparency','Kembali','btn btn-outline-secondary btn-sm'))+card(form('transparency:'+id,select('Status','status',['Aktif','Dalam Penyaluran','Hampir Selesai'],r.status)+field('Dana Terpakai','used',r.used,'number','required min="0"')+field('Penerima Manfaat','beneficiaries',r.beneficiaries,'number','min="0"')+field('Deskripsi','description',r.description,'area')),'mb-3')+Object.entries(kinds).map(([k,[t,fs]])=>card(`<h6 class="fw-semibold">${t}</h6><ul class="list-group mb-3">${r[k].map((x,i)=>`<li class="list-group-item d-flex justify-content-between gap-2"><span>${h(fs.map(f=>x[f[1]]).filter(v=>v&&!String(v).startsWith('data:')).join(' · '))}</span>${del(`item:${id}:${k}:${i}`)}</li>`).join('')}</ul>`+form(`add:${id}:${k}`,fs.map(f=>field(f[0],f[1],'',f[2]||'text',k==='docs'&&f[1]==='berkas'?'':'required')).join(''),'Tambah'),'mb-3')).join('')},
 volunteers:()=>head('fa-shield-halved','Data Relawan','Verifikasi relawan terdaftar dan pantau status akun.')+table(['#','Nama','Email','Profil','Verifikasi','Tindakan'],users.filter(u=>u.role==='relawan').map((u,i)=>[i+1,h(u.name),h(u.email),u.phone?'<span class="badge bg-success">Lengkap</span>':'<span class="badge bg-danger">Belum Lengkap</span>',u.verified?'<span class="badge bg-success">Terverifikasi</span>':'<span class="badge bg-warning text-dark">Belum Diverifikasi</span>',link('volunteer/'+u.id,'Detail')+(u.verified?'':` <button class="btn btn-sm btn-primary" data-verify="${u.id}" ${u.phone?'':'disabled'}>Verifikasi</button>`)])),
 volunteer:id=>{const u=user(id);return head('fa-user',u.name,'Detail relawan',link('volunteers','Kembali','btn btn-outline-secondary btn-sm'))+table(['Data','Isi'],['email','phone','nik','jenis_kelamin','tanggal_lahir','alamat','pengalaman'].map(k=>[k.replace('_',' '),h(u[k]||'-')]))},
 assignments:()=>head('fa-list-check','Penugasan Relawan','Tentukan relawan untuk tiap kampanye.')+card(form('assign',select('Kampanye','campaign',db.campaigns.map(c=>[c.id,c.title]))+select('Relawan','volunteer',users.filter(u=>u.role==='relawan').map(u=>[u.id,u.name])),'Simpan Penugasan'),'mb-3')+table(['#','Kampanye','Lokasi','Relawan'],db.campaigns.map((c,i)=>[i+1,h(c.title),h(c.location),h(user(c.assigned)?.name||'Belum ditugaskan')])),
 settings:()=>head('fa-gear','Pengaturan','Data hanya sementara.')+card(`<button class="btn btn-outline-danger" data-del="reset:">Kembalikan data awal</button>`)
},
user:{
 dashboard:()=>head('fa-house',`Halo, ${me.name}!`,'Selamat datang kembali di SIGANA. Yuk, bantu sesama hari ini.')+stats([['fa-money-bill-wave','Total Donasi Saya',rp(mine().reduce((s,d)=>s+d.amount,0))],['fa-hand-holding-heart','Donasi Berhasil / Laporan Saya',mine().length+' / '+db.reports.filter(r=>r.user===me.id).length],['fa-triangle-exclamation','Bencana Darurat',db.campaigns.filter(c=>c.status==='Darurat').length]])+campTable(db.campaigns),
 donations:()=>head('fa-clock-rotate-left','Riwayat Donasi','Donasi yang Anda kirim saat login.')+table(['#','Order ID','Kampanye','Nominal','Tanggal'],mine().map((d,i)=>[i+1,h(d.order_id),h(bySlug(d.slug)?.title),rp(d.amount),tgl(d.date)]),'Belum ada donasi.'),
 lapor:()=>head('fa-triangle-exclamation','Laporkan Bencana','Kirim laporan untuk diverifikasi admin.')+card(form('lapor',field('Judul','title')+select('Kategori','category',['Banjir','Gempa Bumi','Tanah Longsor','Erupsi Gunung Api','Kebakaran','Angin Puting Beliung','Tsunami','Kekeringan','Lainnya'])+field('Lokasi','location')+field('Deskripsi (minimal 20 karakter)','description','','area','required minlength="20"')+field('Foto','photo','','file','accept="image/*"')+field('Latitude','latitude','','number','step="any" min="-90" max="90"')+field('Longitude','longitude','','number','step="any" min="-180" max="180"'),'Kirim Laporan')),
 reports:()=>head('fa-clipboard-list','Laporan Saya','Status laporan Anda.',link('lapor','Buat Laporan'))+table(['#','Judul','Lokasi','Status','Catatan','Dikirim'],db.reports.filter(r=>r.user===me.id).map((r,i)=>[i+1,h(r.title),h(r.location),rbadge(r.status),h(r.note||'-'),tgl(r.date)]),'Belum ada laporan.')
},
relawan:{
 dashboard:()=>head('fa-shield-halved',`Halo, ${me.name}!`,'Terima kasih sudah menjadi relawan SIGANA. Semangat bertugas hari ini!')+stats([['fa-map-location-dot','Bencana Aktif',db.campaigns.filter(c=>c.status==='Darurat').length],['fa-hand-holding-heart','Total Kampanye',db.campaigns.length],['fa-users','Tugas Saya / Laporan Terkirim',tasks().length+' / '+db.field.filter(r=>r.user===me.id).length]])+campTable(db.campaigns.slice(0,5)),
 tugas:()=>head('fa-map-location-dot','Bencana','Kampanye yang ditugaskan kepada Anda.')+campTable(tasks()),
 info:()=>head('fa-circle-info','Info Kampanye','Semua kampanye.')+campTable(db.campaigns),
 laporan:()=>head('fa-clipboard-list','Laporan Tugas','Laporan yang Anda kirim.',link('buat','Buat Laporan'))+table(['#','Judul','Kampanye','Tanggal'],db.field.filter(r=>r.user===me.id).map((r,i)=>[i+1,h(r.title),h(camp(r.campaign)?.title),tgl(r.date)]),'Belum ada laporan.'),
 buat:()=>head('fa-file-circle-plus','Buat Laporan Tugas','Laporkan perkembangan penanganan di lokasi.')+(!me.verified?'<div class="alert alert-warning">Akun Anda belum diverifikasi admin, jadi laporan belum dapat dikirim.</div>':!tasks().length?card('Anda belum ditugaskan pada kampanye mana pun.'):card(form('field',select('Kampanye','campaign',tasks().map(c=>[c.id,c.title]))+field('Judul Laporan','title')+field('Isi Laporan','content','','area','required minlength="20"')+field('Foto Dokumentasi','photo','','file','accept="image/png,image/jpeg"'),'Kirim Laporan')))
}};
const profile=()=>head('fa-user','Profil Saya','Perbarui data akun.')+card(form('profile',field('Nama','name',me.name)+field('Email','email',me.email,'email')+field('Telepon','phone',me.phone,'tel','')),'mb-3')+card(form('password',field('Password Saat Ini','current','','password')+field('Password Baru','password','','password','required minlength="8"')+field('Konfirmasi Password','confirm','','password'),'Ubah Password'));
pages.user.profil=pages.relawan.profil=profile;
function mine(){return allDon().filter(d=>d.email===me.email)}
function tasks(){return db.campaigns.filter(c=>c.assigned===me.id)}
const menus={admin:[['dashboard','fa-gauge','Dashboard'],['users','fa-users','Pengguna'],['campaigns','fa-hand-holding-heart','Kampanye Bencana'],['donations','fa-money-bill-transfer','Donasi'],['reports','fa-triangle-exclamation','Laporan Bencana'],['field','fa-clipboard-list','Laporan Lapangan'],['messages','fa-envelope','Pesan Masuk'],['transparency','fa-file-lines','Laporan Transparansi'],['volunteers','fa-shield-halved','Data Relawan'],['assignments','fa-list-check','Penugasan Relawan'],['settings','fa-gear','Pengaturan']],
 user:[['dashboard','fa-gauge','Dashboard'],['bencana.html','fa-hand-holding-heart','Kampanye Bencana'],['donations','fa-clock-rotate-left','Riwayat Donasi'],['lapor','fa-triangle-exclamation','Laporkan Bencana'],['reports','fa-clipboard-list','Laporan Saya'],['transparansi.html','fa-file-lines','Transparansi Dana'],['profil','fa-user','Profil Saya']],
 relawan:[['dashboard','fa-gauge','Dashboard'],['tugas','fa-map-location-dot','Bencana'],['laporan','fa-clipboard-list','Laporan Tugas'],['info','fa-circle-info','Info Kampanye'],['profil','fa-user','Profil Saya']]};
function render(){
 let[p,a]=location.hash.slice(1).split('/');if(!pages[me.role][p])p='dashboard';
 const menu=menus[me.role],title=menu.find(m=>m[0]===p)?.[2]||'SIGANA';
 $('#sidebar .sidebar-nav').innerHTML=menu.concat([['index.html','fa-arrow-up-right-from-square','Lihat Situs']]).map(([k,i,t])=>`<a class="nav-link ${k===p?'active':''}" href="${k.includes('.html')?k:'#'+k}"><i class="fa-solid ${i}"></i> <span>${t}</span></a>`).join('');
 $('.topbar-title').textContent=title;
 try{$('.main-content').innerHTML=pages[me.role][p](a)}catch(e){location.hash='dashboard'}
 $('#sidebar').classList.remove('show');
}
const file=f=>new Promise(r=>{if(!f||!f.size)return r('');if(f.size>1500000){toast('Berkas maksimal 1,5 MB','error');return r(null)}const x=new FileReader();x.onload=()=>r(x.result);x.readAsDataURL(f)});
document.addEventListener('submit',async e=>{
 const f=e.target.dataset.do;if(!f)return;e.preventDefault();
 const[act,id,kind]=f.split(':'),v={};
 for(const[k,x]of new FormData(e.target)){if(x instanceof File){const d=await file(x);if(d===null)return;v[k]=d}else v[k]=x.trim()}
 let next=null;
 if(act==='campaign'){let c=camp(id);if(!c){c={id:nid(db.campaigns),slug:'baru-'+Date.now(),collected:0,assigned:null,image:'storage/assets/ilustrasi/hero_illustration.png',report:{status:'Aktif',used:0,beneficiaries:+v.victims||0,description:'Dana terkumpul akan dilaporkan penggunaannya secara berkala.',allocations:[],timeline:[],evidence:[],docs:[]}};db.campaigns.unshift(c)}const img=v.image;delete v.image;Object.assign(c,v,{target:+v.target});if(img)c.image=img;next=id?'campaign/'+c.id:'campaigns'}
 else if(act==='approve'){const r=db.reports.find(x=>x.id==id);const c={id:nid(db.campaigns),slug:'laporan-'+Date.now(),title:r.title,location:r.location,category:r.category,status:v.status,target:+v.target,collected:0,days_left:v.days_left,date:today(),short:r.description.slice(0,200),long:r.description,latitude:r.latitude,longitude:r.longitude,image:r.photo||'storage/assets/ilustrasi/hero_illustration.png',assigned:null,report:{status:'Aktif',used:0,beneficiaries:0,description:'Dana terkumpul akan dilaporkan penggunaannya secara berkala.',allocations:[],timeline:[],evidence:[],docs:[]}};db.campaigns.unshift(c);Object.assign(r,{status:'approved',note:v.note});next='reports'}
 else if(act==='reject'){Object.assign(db.reports.find(x=>x.id==id),{status:'rejected',note:v.note});next='reports'}
 else if(act==='transparency'){const c=camp(id);if(+v.used>raised(c))return toast('Dana terpakai tidak boleh melebihi dana terkumpul.','error');Object.assign(c.report,v,{used:+v.used})}
 else if(act==='add')camp(id).report[kind].push(v);
 else if(act==='assign'){camp(v.campaign).assigned=+v.volunteer}
 else if(act==='lapor'){db.reports.unshift({...v,id:nid(db.reports),user:me.id,status:'pending',date:today()});next='reports'}
 else if(act==='field'){db.field.unshift({...v,user:me.id,date:today()});next='laporan'}
 else if(act==='profile'){if(users.some(u=>u!==me&&u.email===v.email))return toast('Email sudah dipakai.','error');Object.assign(me,v);set('me',me.email)}
 else if(act==='password'){if(v.current!==me.password)return toast('Password saat ini salah.','error');if(v.password!==v.confirm)return toast('Konfirmasi password tidak sama.','error');me.password=v.password}
 try{save()}catch(x){return toast('Penyimpanan sementara penuh. Pakai foto lebih kecil.','error')}
 toast('Berhasil disimpan');if(next&&location.hash!=='#'+next)location.hash=next;else render();
});
document.addEventListener('click',e=>{
 const d=e.target.closest('[data-del]'),v=e.target.closest('[data-verify]');
 if(e.target.closest('#sidebarToggle'))$('#sidebar').classList.toggle(innerWidth<992?'show':'collapsed');
 if(e.target.closest('.btn-logout')){e.preventDefault();if(confirm('Apa anda yakin ingin keluar?')){set('me',null);location.href='index.html'}}
 if(v){user(v.dataset.verify).verified=true;save();toast('Relawan berhasil diverifikasi.');render()}
 if(d&&confirm('Yakin ingin menghapus data ini?')){const[t,id,k,i]=d.dataset.del.split(':');
  if(t==='reset'){sessionStorage.clear();location.href='login.html';return}
  if(t==='user')users.splice(users.indexOf(user(id)),1);
  if(t==='campaign'){db.campaigns.splice(db.campaigns.indexOf(camp(id)),1)}
  if(t==='message'){const m=get('messages',[]);m.splice(+id,1);set('messages',m)}
  if(t==='item')camp(id).report[k].splice(+i,1);
  save();toast('Data dihapus');if(t==='campaign')location.hash='campaigns';else render()}
});
document.addEventListener('change',e=>{const id=e.target.dataset.role;if(id){user(id).role=e.target.value;save();toast('Role diubah')}});
document.addEventListener('input',e=>{if(e.target.id==='q')document.querySelectorAll('tbody tr').forEach(r=>r.hidden=!r.textContent.toLowerCase().includes(e.target.value.toLowerCase()))});
addEventListener('hashchange',render);
document.addEventListener('DOMContentLoaded',()=>{
 document.head.insertAdjacentHTML('beforeend',window.PANEL_STYLE[me.role]);
 $('.sidebar-user .name').textContent=me.name;$('.sidebar-user .role').textContent=me.role;
 document.querySelectorAll('.sidebar-user-avatar,.topbar-badge').forEach(x=>x.textContent=me.name[0].toUpperCase());
 render();
});
})();
