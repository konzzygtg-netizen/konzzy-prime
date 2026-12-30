const $=id=>document.getElementById(id);
let currentUser=localStorage.getItem('nexus_user')||'';
const get=(key,def=[])=>{try{return JSON.parse(localStorage.getItem('nexus_'+key)||JSON.stringify(def))}catch{return def}};
const put=(key,val)=>localStorage.setItem('nexus_'+key,JSON.stringify(val));


function copyPayNumber(){const num='083897672897';if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(num).then(()=>toast('Nomor tujuan disalin')).catch(()=>alert('Nomor tujuan: '+num))}else{alert('Nomor tujuan: '+num)}}


function updateUser(){
 let n=currentUser||'Pengguna',isOwner=['konzzy','konzzygtg'].includes(n.toLowerCase()),accounts=get('accounts',{}),acc=accounts[n.toLowerCase()];
 let plan=isOwner?'Owner • Akses tanpa batas waktu':(acc?.plan||'Member');
 let expiryText=isOwner?'Tanpa batas waktu':(acc?.expiresAt?new Date(acc.expiresAt).toLocaleDateString('id-ID',{dateStyle:'long'}):'Tanpa batas waktu');
 ['sideName','welcomeName','profileName'].forEach(id=>$(id).textContent=n);
 ['sideAvatar','topAvatar','profileAvatar'].forEach(id=>$(id).textContent=n[0].toUpperCase());
 $('profileNameInput').value=n;
 const stamp=localStorage.getItem('nexus_login_time_'+n)||new Date().toISOString(),date=new Date(stamp);
 const formatted=isNaN(date.getTime())?'—':date.toLocaleString('id-ID',{dateStyle:'long',timeStyle:'short'});
 if($('accountDisplayName'))$('accountDisplayName').textContent=isOwner?'Selamat datang, Owner!':'Selamat datang, '+n+'!';
 if($('accountPlanText'))$('accountPlanText').textContent=plan+' · Berlaku: '+expiryText;
 if($('accountRoleBadge'))$('accountRoleBadge').textContent='● '+(isOwner?'OWNER':(acc?.plan==='Reseller'?'RESELLER':(acc?.plan==='Partner'?'PARTNER':'MEMBER')));
 if($('loginTimeText'))$('loginTimeText').textContent='Waktu masuk: '+formatted;
 if($('sideAccountMeta'))$('sideAccountMeta').textContent=isOwner?'OWNER • LIFETIME':(acc?.plan==='Reseller'?'RESELLER':(acc?.plan==='Partner'?'PARTNER':'MEMBER'));
 const ownerNav=$('ownerAccountsNav');if(ownerNav)ownerNav.classList.toggle('hidden',!isOwner);const resellerNav=$('resellerAccountsNav');if(resellerNav)resellerNav.classList.toggle('hidden',!(acc?.plan==='Reseller'));
}
const titles={resellerAccounts:'Buat Akun Member',dashboard:'Dashboard',chat:'AI Chat',homework:'Bantuan PR',summary:'Rangkuman Materi',calculator:'Kalkulator',notes:'Catatan',tasks:'Jadwal Tugas',quiz:'Kuis Otomatis',translate:'Penerjemah',essay:'Pembuat Makalah',slides:'Pembuat Presentasi',image:'Upload Foto Soal',history:'Riwayat Percakapan',profile:'Profil & Pengaturan',ownerAccounts:'Kelola Akun Member',plugins:'Plugin Library',library:'Image Library',imagegen:'AI Image Studio'};
function showPage(id){if(id==='ownerAccounts'&&(!isOwnerUser())){toast('Menu ini khusus Owner');return}if(id==='resellerAccounts'&&!isResellerUser()){toast('Menu ini khusus Reseller');return}document.querySelectorAll('.page').forEach(x=>x.classList.remove('active'));$(id).classList.add('active');if(id==='ownerAccounts')renderOwnerAccounts();if(id==='resellerAccounts')renderResellerAccounts();document.querySelectorAll('.nav[data-page]').forEach(x=>x.classList.toggle('active',x.dataset.page===id));$('pageTitle').textContent=titles[id]||id;$('sidebar').classList.remove('open');if(id==='history')renderHistory();if(id==='notes')renderNotes();if(id==='tasks')renderTasks()}
document.querySelectorAll('.nav[data-page]').forEach(b=>b.addEventListener('click',()=>showPage(b.dataset.page)));
function toggleMenu(){$('sidebar').classList.toggle('open')}
function filterMenu(q){const term=(q||'').toLowerCase().trim();document.querySelectorAll('#sidebar .nav[data-page]').forEach(btn=>{btn.style.display=btn.textContent.toLowerCase().includes(term)?'flex':'none'});document.querySelectorAll('#sidebar .nav-label').forEach(label=>{let next=label.nextElementSibling,has=false;while(next&&!next.classList.contains('nav-label')&&!next.classList.contains('side-bottom')){if(next.classList.contains('nav')&&next.style.display!=='none')has=true;next=next.nextElementSibling}label.style.display=has?'block':'none'})}
function toast(s){$('toast').textContent=s;$('toast').style.display='block';setTimeout(()=>$('toast').style.display='none',2200)}
function addHistory(q,a){let h=get('history');h.unshift({q,a,date:new Date().toLocaleString('id-ID')});put('history',h.slice(0,80));updateStats()}
function updateStats(){$('statChats').textContent=get('history').length;$('statNotes').textContent=get('notes').length;$('statTasks').textContent=get('tasks').filter(t=>!t.done).length}
const KONZZY_AI_ENDPOINT = "https://konzzy-prime-ai.konzzygtg.workers.dev/chat";
let konZZyConversation = [];
async function askKonzzyAI(userText, mode="general", task="chat"){
  const modeText = mode==="creative" ? "Gunakan gaya kreatif, santai, hangat, dan tetap akurat." : mode==="formal" ? "Gunakan gaya profesional, rapi, dan jelas." : "Gunakan bahasa Indonesia yang ramah, jelas, dan mudah dipahami.";
  const taskText = task==="homework" ? "Bantu selesaikan soal secara bertahap. Jelaskan konsep dan perhitungan, jangan hanya memberi hasil." : task==="summary" ? "Buat rangkuman terstruktur dengan judul, gagasan utama, poin penting, istilah kunci, dan kesimpulan." : "Jawab pertanyaan pengguna secara langsung dan lengkap. Jika tidak yakin, katakan dengan jujur.";
  const messages = [{role:"system",content:"Kamu adalah KONZZY PRIME, asisten AI yang membantu pengguna belajar dan bekerja. "+modeText+" "+taskText+" Gunakan format yang mudah dibaca."}];
  if(task==="chat") messages.push(...konZZyConversation.slice(-10));
  messages.push({role:"user",content:userText});
  const response = await fetch(KONZZY_AI_ENDPOINT,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages})});
  const data = await response.json().catch(()=>({}));
  if(!response.ok) throw new Error(data.error || ("Server AI merespons HTTP "+response.status));
  if(!data.answer) throw new Error("Jawaban AI kosong. Coba lagi.");
  if(task==="chat"){
    konZZyConversation.push({role:"user",content:userText},{role:"assistant",content:data.answer});
    konZZyConversation=konZZyConversation.slice(-12);
  }
  return data.answer;
}
function appendBubble(text,who){let d=document.createElement('div');d.className='bubble '+who;d.textContent=text;$('chatBox').appendChild(d);$('chatBox').scrollTop=$('chatBox').scrollHeight}
async function sendChat(){
  let q=$('chatInput').value.trim();if(!q)return;
  $('chatInput').value='';appendBubble(q,'me');
  let wait=document.createElement('div');wait.className='bubble bot thinking';wait.textContent='KONZZY PRIME sedang berpikir…';$('chatBox').appendChild(wait);$('chatBox').scrollTop=$('chatBox').scrollHeight;
  try{let a=await askKonzzyAI(q,$('aiMode').value,'chat');wait.remove();appendBubble(a,'bot');addHistory(q,a)}
  catch(err){wait.remove();let msg='AI belum bisa dihubungi: '+err.message+' Coba beberapa saat lagi.';appendBubble(msg,'bot');}
}
function quickAsk(q){showPage('chat');$('chatInput').value=q;sendChat()}
function clearChat(){$('chatBox').innerHTML='';appendBubble('Percakapan baru dimulai. Ada yang bisa kubantu?','bot')}
async function generate(input,out,type){
  let q=$(input).value.trim();if(!q){toast('Masukkan teks terlebih dahulu');return}
  const el=$(out);el.textContent='KONZZY PRIME sedang menganalisis…';
  try{
    const task=type==='homework'?'homework':'summary';
    const a=await askKonzzyAI(q,'general',task);
    el.textContent=a;addHistory(q,a);
  }catch(err){el.textContent='AI belum bisa dihubungi: '+err.message+' Coba lagi beberapa saat.'}
}
function calculate(){let x=$('calcDisplay').value.trim();if(!/^[0-9+*/().%\\-\\s]+$/.test(x)){ $('calcResult').textContent='Ekspresi tidak valid.';return}try{let v=Function('"use strict";return ('+x+')')();$('calcResult').textContent='Hasil: '+v}catch{$('calcResult').textContent='Periksa kembali rumus.'}}
function saveNote(){let title=$('noteTitle').value.trim(),body=$('noteBody').value.trim();if(!title||!body){toast('Isi judul dan catatan');return}let a=get('notes');a.unshift({title,body,date:new Date().toLocaleDateString('id-ID')});put('notes',a);$('noteTitle').value='';$('noteBody').value='';renderNotes();updateStats();toast('Catatan disimpan')}
function renderNotes(){let a=get('notes');$('noteList').innerHTML=a.length?a.map((n,i)=>`<div class="note"><div style="display:flex;justify-content:space-between"><h4>${esc(n.title)}</h4><button class="muted" onclick="deleteNote(${i})">✕</button></div><small class="muted">${n.date}</small><p>${esc(n.body)}</p></div>`).join(''):'<p class="muted">Belum ada catatan.</p>'}
function deleteNote(i){let a=get('notes');a.splice(i,1);put('notes',a);renderNotes();updateStats()}
function addTask(){let name=$('taskName').value.trim(),date=$('taskDate').value;if(!name||!date){toast('Isi nama tugas dan tanggal');return}let a=get('tasks');a.push({name,date,done:false});put('tasks',a);$('taskName').value='';renderTasks();updateStats()}
function renderTasks(){let a=get('tasks');a.sort((x,y)=>x.date.localeCompare(y.date));$('taskList').innerHTML=a.length?a.map((t,i)=>`<div class="list-item"><label><input type="checkbox" ${t.done?'checked':''} onchange="toggleTask(${i})"> <span style="${t.done?'text-decoration:line-through;opacity:.6':''}">${esc(t.name)}</span><div class="muted" style="font-size:11px;margin:4px 0 0 23px">${t.date}</div></label><button class="muted" onclick="deleteTask(${i})">✕</button></div>`).join(''):'<p class="muted">Belum ada tugas.</p>'}
function toggleTask(i){let a=get('tasks');a[i].done=!a[i].done;put('tasks',a);renderTasks();updateStats()}
function deleteTask(i){let a=get('tasks');a.splice(i,1);put('tasks',a);renderTasks();updateStats()}
function makeQuiz(){let t=$('quizTopic').value.trim()||'pengetahuan umum';let qs=[['Apa langkah pertama mempelajari '+t+'?',['Menghafal tanpa memahami','Mengenali konsep dasar','Melewati materi'],1],['Apa cara terbaik menguji pemahaman?',['Mengerjakan latihan','Tidak belajar','Hanya membaca judul'],0],['Apa yang sebaiknya dilakukan setelah belajar?',['Langsung lupa','Mengevaluasi pemahaman','Menghindari latihan'],1]];$('quizArea').innerHTML='<b>Kuis: '+esc(t)+'</b>'+qs.map((q,i)=>`<div class="note"><b>${i+1}. ${q[0]}</b>${q[1].map((o,j)=>`<label style="display:block;margin:9px 0"><input type="radio" name="q${i}" value="${j}"> ${o}</label>`).join('')}</div>`).join('')+'<button class="primary" onclick="checkQuiz()">Periksa jawaban</button><div id="quizScore"></div>';window.quizData=qs}
function checkQuiz(){let score=0;window.quizData.forEach((q,i)=>{let v=document.querySelector(`input[name=q${i}]:checked`);if(v&&+v.value===q[2])score++});$('quizScore').textContent='Nilai demo: '+score+'/'+window.quizData.length}
async function translateText(){let s=$('translateInput').value.trim(),from=$('fromLang').value,to=$('toLang').value,out=$('translateOutput');if(!s){toast('Masukkan teks');return}if(s.length>4500){toast('Batasi teks maksimal sekitar 4.500 karakter per permintaan');return}if(from===to){out.textContent='Bahasa sumber dan tujuan sama.';return}out.textContent='Sedang menerjemahkan…';try{let pair=(from==='auto'?'aut':from)+'|'+to;let url='https://api.mymemory.translated.net/get?q='+encodeURIComponent(s)+'&langpair='+encodeURIComponent(pair);let res=await fetch(url);if(!res.ok)throw new Error('Layanan terjemahan tidak merespons');let data=await res.json();let translated=data&&data.responseData&&data.responseData.translatedText;if(!translated||data.responseStatus!==200)throw new Error((data&&data.responseDetails)||'Terjemahan tidak tersedia');out.textContent=translated;addHistory('Terjemahkan ('+pair+'): '+s,translated)}catch(e){out.textContent='Tidak dapat menerjemahkan saat ini. Periksa koneksi internet atau coba lagi nanti. Detail: '+e.message;}}
function makeDocument(kind){let topic=$(kind==='essay'?'essayTopic':'slideTopic').value.trim();if(!topic){toast('Isi topik terlebih dahulu');return}let out;if(kind==='essay'){out=`JUDUL: ${topic}\\n\\nKATA PENGANTAR\\nTuliskan pengantar singkat sesuai tujuan makalah.\\n\\nDAFTAR ISI\\n1. Pendahuluan\\n2. Pembahasan\\n3. Penutup\\n4. Daftar Pustaka\\n\\nBAB I — PENDAHULUAN\\nA. Latar belakang\\nB. Rumusan masalah\\nC. Tujuan penulisan\\n\\nBAB II — PEMBAHASAN\\nUraikan pengertian, fakta utama, contoh, manfaat, dan tantangan terkait ${topic}.\\n\\nBAB III — PENUTUP\\nA. Kesimpulan\\nB. Saran\\n\\nDAFTAR PUSTAKA\\nCantumkan sumber tepercaya yang benar-benar kamu gunakan.`}else{let n=Math.max(3,Math.min(12,+$('slideCount').value||5));out='RANCANGAN PRESENTASI: '+topic+'\\n\\n'+Array.from({length:n},(_,i)=>`SLIDE ${i+1}\\n${i===0?'Judul dan nama penyaji':i===n-1?'Kesimpulan dan sesi tanya jawab':`Poin bahasan ${i}: ${topic}\\n- Pengertian / gagasan utama\\n- Fakta atau contoh pendukung\\n- Ilustrasi yang relevan`}`).join('\\n\\n')}$(kind==='essay'?'essayOutput':'slidesOutput').textContent=out;addHistory('Buat '+kind+': '+topic,out)}
function previewImage(e){let f=e.target.files[0];if(!f)return;if(!f.type.startsWith('image/')){toast('Pilih file gambar');return}let r=new FileReader();r.onload=()=>{$('imagePreview').src=r.result;$('imagePreview').classList.remove('hidden')};r.readAsDataURL(f)}
function analyzeImage(){let f=$('questionImage').files[0],hint=$('imageHint').value.trim();if(!f){toast('Pilih foto soal dahulu');return}let a='Foto berhasil dimuat: '+f.name+'\\n\\n'+(hint?'Keterangan soal: '+hint:'Belum ada teks soal yang diketik.')+'\\n\\nPanduan: pastikan foto terang, tidak miring, dan seluruh soal terlihat. Ketik ulang pertanyaan pada kolom keterangan agar demo dapat membantu menyusun langkah penyelesaian. Fitur ini belum memiliki OCR/pemindaian teks otomatis.';$('imageOutput').textContent=a;addHistory('Analisis foto soal: '+(hint||f.name),a)}
function renderHistory(){let a=get('history');$('historyList').innerHTML=a.length?a.map(h=>`<div class="note"><small class="muted">${esc(h.date)}</small><p><b>Kamu:</b> ${esc(h.q)}</p><p><b>KONZZY PRIME:</b> ${esc(h.a)}</p></div>`).join(''):'<p class="muted">Belum ada riwayat percakapan.</p>'}
function clearHistory(){if(confirm('Hapus semua riwayat?')){put('history',[]);renderHistory();updateStats()}}
function saveProfile(){let n=$('profileNameInput').value.trim();if(!n){toast('Nama tidak boleh kosong');return}currentUser=n;localStorage.setItem('nexus_user',n);updateUser();toast('Profil diperbarui')}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function isOwnerUser(){return !!currentUser&&['konzzy','konzzygtg'].includes(currentUser.toLowerCase())}
function isResellerUser(){const a=get('accounts',{});return !!currentUser&&a[currentUser.toLowerCase()]?.plan==='Reseller'&&a[currentUser.toLowerCase()]?.status==='Aktif'}
function resellerCreateMember(){
 if(!isResellerUser()){alert('Hanya Reseller aktif yang dapat membuat akun.');return}
 const name=$('resellerNewName').value.trim(),pass=$('resellerNewPass').value,duration=$('resellerNewDuration').value,plan=$('resellerNewPlan').value;
 if(!name||pass.length<6){alert('Isi nama akun dan kata sandi minimal 6 karakter.');return}
 if(!['Member Permanent','Partner'].includes(plan)){alert('Reseller hanya boleh membuat Member atau Partner.');return}
 if(name.toLowerCase()==='konzzy'){alert('Nama tersebut khusus Owner.');return}
 const accounts=get('accounts',{}),key=name.toLowerCase();
 if(accounts[key]){alert('Nama akun sudah digunakan.');return}
 const createdAt=new Date(),expiresAt=duration==='permanent'?null:new Date(createdAt.getTime()+Number(duration)*86400000).toISOString();
 accounts[key]={name,password:pass,plan,status:'Aktif',createdAt:createdAt.toISOString(),expiresAt,duration:duration==='permanent'?'Permanen':Number(duration)+' hari',createdBy:currentUser,createdByRole:'Reseller'};
 put('accounts',accounts);$('resellerNewName').value='';$('resellerNewPass').value='';
 $('resellerAccountNotice').textContent='Akun '+(plan==='Partner'?'Partner':'Member')+' '+name+' berhasil dibuat.';
 renderResellerAccounts();
}
function renderResellerAccounts(){
 const out=$('resellerAccountList');if(!out)return;
 if(!isResellerUser()){out.innerHTML='<p class="muted">Menu khusus Reseller aktif.</p>';return}
 const accounts=get('accounts',{}),entries=Object.entries(accounts).filter(([k,a])=>a.createdBy===currentUser&&['Member Permanent','Partner'].includes(a.plan));
 out.innerHTML=entries.length?entries.map(([key,a])=>{const exp=a.expiresAt?new Date(a.expiresAt):null;const status=a.expiresAt&&exp&&Date.now()>exp.getTime()?'Kedaluwarsa':a.status;return '<div class="owner-account-row"><div><b>'+esc(a.name||key)+'</b><br><small>'+esc(a.plan==='Partner'?'Partner':'Member')+' · '+esc(status||'Aktif')+'</small></div></div>'}).join(''):'<p class="muted">Belum ada akun Member atau Partner yang kamu buat.</p>';
}
function ownerCreateAccount(){
 if(!isOwnerUser()){alert('Fitur ini khusus Owner utama.');return}
 const name=$('ownerNewName').value.trim(),pass=$('ownerNewPass').value,plan=$('ownerNewPlan').value,duration=$('ownerNewDuration').value;
 if(!name||pass.length<6){alert('Isi nama dan kata sandi minimal 6 karakter.');return}
 if(name.toLowerCase()==='konzzy'){alert('Nama tersebut khusus Owner utama.');return}
 const accounts=get('accounts',{}),key=name.toLowerCase();
 if(accounts[key]){alert('Nama akun sudah digunakan.');return}
 const createdAt=new Date(),expiresAt=duration==='permanent'?null:new Date(createdAt.getTime()+Number(duration)*86400000).toISOString();
 accounts[key]={name,password:pass,plan,status:'Aktif',createdAt:createdAt.toISOString(),expiresAt,duration:duration==='permanent'?'Permanen':Number(duration)+' hari',createdBy:'Konzzy'};
 put('accounts',accounts);
 $('ownerNewName').value='';$('ownerNewPass').value='';
 $('ownerAccountNotice').textContent='Akun '+name+' berhasil dibuat dan langsung aktif. Durasi: '+(duration==='permanent'?'Permanen':duration+' hari')+'.';
 renderOwnerAccounts();
}
function renderOwnerAccounts(){
 const out=$('ownerAccountList');if(!out)return;
 if(!isOwnerUser()){out.innerHTML='<p class="muted">Akses Owner utama saja.</p>';return}
 const accounts=get('accounts',{}),entries=Object.entries(accounts);
 out.innerHTML=entries.length?entries.map(([key,a])=>{
  let exp=a.expiresAt?new Date(a.expiresAt):null,expired=exp&&!isNaN(exp.getTime())&&Date.now()>exp.getTime();
  if(expired&&a.status==='Aktif')a.status='Kedaluwarsa';
  const durationLabel=a.expiresAt?(exp&&!isNaN(exp.getTime())?'Berakhir '+exp.toLocaleDateString('id-ID'):'Durasi terbatas'):'Permanen';
  return `<div class="owner-account-row"><div><b>${esc(a.name||key)}</b><br><small>${esc(a.plan||'Member')} · ${esc(a.status||'Menunggu')} · ${esc(durationLabel)}</small></div><div style="display:flex;gap:8px;align-items:center"><button class="secondary" onclick="ownerToggleAccount('${esc(key)}')">${a.status==='Aktif'?'Nonaktifkan':'Aktifkan'}</button><button class="secondary" onclick="ownerDeleteAccount('${esc(key)}')">Hapus</button></div></div>`;
 }).join(''):'<p class="muted">Belum ada akun member atau reseller.</p>';
 put('accounts',accounts);
}
function ownerToggleAccount(key){
 if(!isOwnerUser())return;
 const a=get('accounts',{});if(!a[key])return;
 if(a[key].expiresAt&&Date.now()>new Date(a[key].expiresAt).getTime()){alert('Akun sudah kedaluwarsa. Buat akun baru untuk memberi masa aktif baru.');a[key].status='Kedaluwarsa';}
 else a[key].status=a[key].status==='Aktif'?'Dinonaktifkan':'Aktif';
 put('accounts',a);renderOwnerAccounts()
}
function ownerDeleteAccount(key){
 if(!currentUser||currentUser.toLowerCase()!=='konzzy')return;
 if(!confirm('Hapus akun '+key+'?'))return;
 const a=get('accounts',{});delete a[key];put('accounts',a);renderOwnerAccounts()
}

function setTheme(theme){
 document.body.classList.remove('theme-light');
 if(theme==='light')document.body.classList.add('theme-light');
 localStorage.setItem('nexus_theme',theme);toast(theme==='light'?'Mode terang aktif':'Mode gelap aktif');
}
function setMotion(on){
 document.body.classList.toggle('no-motion',!on);
 localStorage.setItem('nexus_motion',on?'1':'0');toast(on?'Animasi diaktifkan':'Animasi dimatikan');
}
function applyAppearance(){
 setTheme(localStorage.getItem('nexus_theme')||'dark');
 let motion=localStorage.getItem('nexus_motion')!=='0';
 document.body.classList.toggle('no-motion',!motion);
 if($('themeSelect'))$('themeSelect').value=localStorage.getItem('nexus_theme')||'dark';
 if($('motionToggle'))$('motionToggle').checked=motion;
 if($('soundToggle'))$('soundToggle').checked=localStorage.getItem('nexus_sound')==='1';
}
document.addEventListener('click',function(e){
 const el=e.target.closest('button,.nav,.tool-card,.list-item');
 if(!el||document.body.classList.contains('no-motion'))return;
 const rect=el.getBoundingClientRect(),size=Math.max(rect.width,rect.height);
 const ripple=document.createElement('span');ripple.className='ripple';
 ripple.style.width=ripple.style.height=size+'px';
 ripple.style.left=(e.clientX-rect.left-size/2)+'px';
 ripple.style.top=(e.clientY-rect.top-size/2)+'px';
 if(getComputedStyle(el).position==='static')el.style.position='relative';
 el.style.overflow='hidden';el.appendChild(ripple);setTimeout(()=>ripple.remove(),600);
 if(localStorage.getItem('nexus_sound')==='1'){
  try{let ctx=new(window.AudioContext||window.webkitAudioContext)(),o=ctx.createOscillator(),g=ctx.createGain();o.connect(g);g.connect(ctx.destination);o.frequency.value=520;g.gain.value=.025;o.start();o.stop(ctx.currentTime+.045)}catch(_){}
 }
});
const _startApp=startApp;
startApp=function(){_startApp();applyAppearance();if($('nexusFloat'))$('nexusFloat').style.display='block'};


function togglePlugin(name,btn){let a=JSON.parse(localStorage.getItem('nexus_plugins')||'[]');let on=a.includes(name);a=on?a.filter(x=>x!==name):[...a,name];localStorage.setItem('nexus_plugins',JSON.stringify(a));btn.textContent=on?'Aktifkan':'Diaktifkan ✓';$('pluginStatus').textContent=a.length?'Plugin aktif: '+a.join(', '):'Belum ada plugin yang diaktifkan.';}
function addLibraryImages(e){let files=[...e.target.files].filter(f=>f.type.startsWith('image/'));let grid=$('imageLibraryGrid');files.forEach(f=>{let url=URL.createObjectURL(f),card=document.createElement('div');card.className='tool-card';let img=document.createElement('img');img.src=url;img.style='width:100%;height:150px;object-fit:cover;border-radius:12px';let label=document.createElement('small');label.textContent=f.name;card.append(img,label);grid.prepend(card)});toast(files.length+' gambar ditambahkan ke galeri sesi ini');}
async function requestImageGeneration(){let prompt=$('imagePrompt').value.trim(),endpoint=$('imageEndpoint').value.trim(),out=$('imageGenOutput');if(!prompt){toast('Tulis deskripsi gambar dahulu');return}if(!endpoint){out.textContent='Prompt siap digunakan:\n\n'+prompt+'\n\nGaya: '+$('imageStyle').value+'\nRasio: '+$('imageRatio').value+'\n\nUntuk membuat file gambar sungguhan, hubungkan endpoint backend image-generation. Fitur ini belum menghasilkan gambar secara lokal.';return}out.textContent='Sedang menghubungi layanan pembuat gambar…';try{let r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt,style:$('imageStyle').value,aspect_ratio:$('imageRatio').value})});if(!r.ok)throw new Error('HTTP '+r.status);let data=await r.json(),url=data.url||data.image_url;if(!url)throw new Error('Respons tidak berisi url atau image_url');out.innerHTML='';let img=document.createElement('img');img.src=url;img.alt='Gambar hasil generasi';img.style='max-width:100%;border-radius:16px';out.append(img);toast('Gambar berhasil diterima')}catch(err){out.textContent='Gagal membuat gambar: '+err.message+'\nPeriksa endpoint backend dan format responsnya.'}}


// QR generator uses a lightweight browser-side QR library from CDN.
function makeQR(){const value=$('qrText').value.trim(),out=$('qrOutput');if(!value){toast('Masukkan data QR terlebih dahulu');return}out.innerHTML='Membuat QR…';if(!window.QRCode){const sc=document.createElement('script');sc.src='https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';sc.onload=()=>renderQR(value);sc.onerror=()=>out.textContent='Gagal memuat pustaka QR. Periksa koneksi internet.';document.head.append(sc)}else renderQR(value)}
function renderQR(value){const out=$('qrOutput');out.innerHTML='';const holder=document.createElement('div');holder.style='display:inline-block;background:white;padding:14px;border-radius:12px';out.append(holder);new QRCode(holder,{text:value,width:240,height:240,colorDark:'#111111',colorLight:'#ffffff',correctLevel:QRCode.CorrectLevel.M});const note=document.createElement('p');note.className='muted';note.textContent='QR berhasil dibuat. Klik kanan gambar untuk menyimpan.';out.append(note)}
function clearQR(){$('qrText').value='';$('qrOutput').textContent='QR akan muncul di sini.'}
let cameraStream=null,mediaRecorder=null,recordedChunks=[];
async function startCamera(){try{cameraStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'},audio:true});$('cameraView').srcObject=cameraStream;toast('Kamera aktif')}catch(e){toast('Tidak bisa membuka kamera: '+e.message)}}
function takePhoto(){const v=$('cameraView');if(!cameraStream||!v.videoWidth){toast('Buka kamera terlebih dahulu');return}const c=$('photoCanvas');c.width=v.videoWidth;c.height=v.videoHeight;c.getContext('2d').drawImage(v,0,0);const url=c.toDataURL('image/png');$('mediaOutput').innerHTML='';const img=document.createElement('img');img.src=url;img.style='max-width:100%;border-radius:12px';$('mediaOutput').append(img);const a=document.createElement('a');a.href=url;a.download='konnzzy-prime-foto.png';a.textContent='Unduh foto';a.style='display:block;margin-top:12px;color:var(--cyan)';$('mediaOutput').append(a)}
function toggleRecording(){if(!cameraStream){toast('Buka kamera terlebih dahulu');return}if(mediaRecorder&&mediaRecorder.state==='recording'){mediaRecorder.stop();$('recordBtn').textContent='Mulai rekam video';return}try{recordedChunks=[];mediaRecorder=new MediaRecorder(cameraStream);mediaRecorder.ondataavailable=e=>{if(e.data.size)recordedChunks.push(e.data)};mediaRecorder.onstop=()=>{const blob=new Blob(recordedChunks,{type:mediaRecorder.mimeType||'video/webm'}),url=URL.createObjectURL(blob);$('mediaOutput').innerHTML='';const video=document.createElement('video');video.src=url;video.controls=true;video.style='width:100%;max-width:640px;border-radius:12px';$('mediaOutput').append(video);const a=document.createElement('a');a.href=url;a.download='konnzzy-prime-video.webm';a.textContent='Unduh video';a.style='display:block;margin-top:12px;color:var(--cyan)';$('mediaOutput').append(a)};mediaRecorder.start();$('recordBtn').textContent='Stop rekam';toast('Perekaman dimulai')}catch(e){toast('Perekaman tidak didukung: '+e.message)}}
function stopCamera(){if(mediaRecorder&&mediaRecorder.state==='recording')mediaRecorder.stop();if(cameraStream)cameraStream.getTracks().forEach(t=>t.stop());cameraStream=null;$('cameraView').srcObject=null;toast('Kamera dimatikan')}


function clearMp4Url(){if($('mp4DirectUrl'))$('mp4DirectUrl').value='';if($('mp4DownloadOutput'))$('mp4DownloadOutput').textContent='Tempel tautan file MP4 yang disediakan pemilik video.'}
async function downloadAllowedMp4(){
 const raw=($('mp4DirectUrl')?.value||'').trim(),out=$('mp4DownloadOutput');out.textContent='';
 let u;try{u=new URL(raw)}catch{out.textContent='URL tidak valid. Tempel URL file MP4 lengkap.';return}
 if(u.protocol!=='https:'&&u.protocol!=='http:'){out.textContent='Hanya URL http/https yang didukung.';return}
 if(/(^|\.)tiktok\.com$/i.test(u.hostname)){out.textContent='Itu link halaman TikTok, bukan URL file MP4 langsung. Gunakan opsi Simpan video resmi dari kreator.';return}
 const pathMp4=/\.mp4(?:$|[?#])/i.test(u.href);
 if(!pathMp4){out.textContent='URL ini tidak terlihat seperti file .mp4 langsung. Gunakan tautan file MP4 yang disediakan pemiliknya.';return}
 out.textContent='Mencoba mengambil file MP4 dari server sumber…';
 try{
  const res=await fetch(u.href,{mode:'cors'});
  if(!res.ok)throw new Error('Server menolak permintaan ('+res.status+').');
  const type=(res.headers.get('content-type')||'').toLowerCase();
  if(type&&!type.includes('video')&&!type.includes('octet-stream'))throw new Error('Tautan tidak mengembalikan file video.');
  const blob=await res.blob();if(!blob.size)throw new Error('File kosong.');
  const blobUrl=URL.createObjectURL(blob),a=document.createElement('a');a.href=blobUrl;a.download='konnzzy-prime-video.mp4';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(blobUrl),60000);
  out.textContent='File MP4 berhasil disiapkan untuk diunduh.';
 }catch(e){
  out.textContent='Browser tidak diizinkan mengambil file dari server sumber (CORS atau akses server). KONZZY PRIME tidak dapat memaksa unduhan. Coba buka URL file yang disediakan pemiliknya langsung. Detail: '+e.message;
  const a=document.createElement('a');a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';a.textContent='Buka URL MP4 sumber ↗';a.style='display:inline-block;margin-top:10px;color:var(--cyan);font-weight:800';out.append(a);
 }
}

function validWebLink(raw){try{const u=new URL((raw||'').trim());return u.protocol==='https:'||u.protocol==='http:'?u:null}catch{return null}}
function isTikTokHost(host){return /(^|\.)tiktok\.com$/i.test(host)}
function isAlightHost(host){return /(^|\.)(alight\.link|alightmotion\.com)$/i.test(host)}
function checkAlightPreset(){
 const source=($('amSourceUrl')?.value||'').trim(),project=($('amProjectUrl')?.value||'').trim(),out=$('amPresetOutput');
 out.innerHTML='';
 const add=(tag,txt)=>{const p=document.createElement(tag);p.textContent=txt;out.append(p)};
 let sourceUrl=source?validWebLink(source):null,projectUrl=project?validWebLink(project):null;
 if(source&&!sourceUrl){add('p','Link TikTok tidak valid. Pastikan diawali https:// atau http://.');return}
 if(project&&!projectUrl){add('p','Link proyek tidak valid. Periksa kembali tautannya.');return}
 if(sourceUrl&&!isTikTokHost(sourceUrl.hostname)){add('p','Kolom pertama harus berisi link TikTok (tiktok.com, vt.tiktok.com, atau vm.tiktok.com).');return}
 if(projectUrl&&!isAlightHost(projectUrl.hostname)){add('p','Link proyek harus berasal dari domain resmi Alight Link/Alight Motion yang dikenali (alight.link atau alightmotion.com).');return}
 if(!sourceUrl&&!projectUrl){add('p','Tempel link TikTok atau link proyek Alight Motion terlebih dahulu.');return}
 if(sourceUrl){
  const p=document.createElement('p');p.textContent='Link sumber TikTok terdeteksi. Video ini belum tentu menyertakan preset; cari tautan Alight Motion di caption, bio, atau komentar kreator.';out.append(p);
  const a=document.createElement('a');a.href=sourceUrl.href;a.target='_blank';a.rel='noopener noreferrer';a.textContent='Buka video TikTok ↗';a.style='display:inline-block;margin:8px 0;color:var(--cyan);font-weight:800';out.append(a);
 }
 if(projectUrl){
  const p=document.createElement('p');p.textContent='Link proyek terdeteksi. Buka tautan ini di perangkat Android yang sudah memasang Alight Motion, lalu tekan Import/Impor di aplikasi.';out.append(p);
  const a=document.createElement('a');a.href=projectUrl.href;a.target='_blank';a.rel='noopener noreferrer';a.textContent='Buka link proyek Alight Motion ↗';a.style='display:inline-block;margin:8px 0;color:var(--green);font-weight:800';out.append(a);
 }
 const small=document.createElement('small');small.className='muted';small.textContent='Pemeriksaan ini hanya mengenali format dan domain tautan. KONZZY PRIME tidak dapat memastikan isi preset sebelum dibuka di Alight Motion.';out.append(small);
}
async function getAlightFromLink(){
 const raw=($('amDownloadUrl')?.value||'').trim(),out=$('amPresetOutput');out.innerHTML='';
 let u;try{u=new URL(raw)}catch{out.textContent='Link tidak valid. Tempel link VT TikTok yang lengkap.';return}
 if(!['https:','http:'].includes(u.protocol)||!/(^|\\.)tiktok\\.com$/i.test(u.hostname)){out.textContent='Kolom ini hanya menerima link TikTok, misalnya https://vt.tiktok.com/...';return}
 const p=document.createElement('p');p.textContent='Link VT TikTok terdeteksi. Membuka video sumber agar kamu dapat memeriksa caption, bio, dan komentar kreator untuk link preset/XML.';out.append(p);
 const a=document.createElement('a');a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';a.textContent='Buka video TikTok ↗';a.style='display:inline-block;margin:8px 0;color:var(--cyan);font-weight:800';out.append(a);
 const tip=document.createElement('p');tip.className='muted';tip.textContent='Jika kreator membagikan link Alight Motion atau file XML di caption/bio/komentar, salin link tersebut. Tempel link proyek pada kolom Link proyek Alight Motion di atas untuk membukanya di Android. Link VT sendiri tidak memuat data layer, keyframe, efek, atau XML proyek.';out.append(tip);
 const project=$('amProjectUrl');
 if(project&&project.value.trim()){
  const pu=validWebLink(project.value.trim());
  if(pu&&isAlightHost(pu.hostname)){
   const q=document.createElement('p');q.textContent='Link proyek Alight Motion sudah terisi. Gunakan tombol “Buka di Alight Motion” untuk mengimpornya.';out.append(q);
  }
 }
}
function openAlightPreset(){
 const raw=($('amProjectUrl')?.value||'').trim(),u=validWebLink(raw);
 if(!u||!isAlightHost(u.hostname)){toast('Tempel link proyek Alight Motion yang valid dulu');return}
 window.open(u.href,'_blank','noopener,noreferrer');
}
function inspectAlightFile(){
 const f=$('amPresetFile')?.files?.[0],out=$('amPresetOutput');out.textContent='';
 if(!f){out.textContent='Pilih file XML atau paket proyek terlebih dahulu.';return}
 const ext=(f.name.split('.').pop()||'').toLowerCase();
 if(!['xml','alight','zip'].includes(ext)){out.textContent='Format belum didukung. Pilih .xml, .alight, atau .zip.';return}
 if(ext==='xml'){
  const reader=new FileReader();reader.onload=()=>{const raw=String(reader.result||''),doc=new DOMParser().parseFromString(raw,'application/xml');
   if(doc.querySelector('parsererror')){out.textContent='File memiliki kesalahan XML atau bukan XML yang valid.';return}
   out.textContent='XML valid: '+f.name+' ('+f.size+' byte). KONZZY PRIME dapat menyimpan ulang XML ini, tetapi tidak mengubahnya menjadi proyek Alight Motion jika struktur aslinya bukan format proyek.'};
  reader.onerror=()=>out.textContent='Gagal membaca file XML.';reader.readAsText(f);return;
 }
 out.textContent='File paket terdeteksi: '+f.name+' ('+f.size+' byte). Isi paket tidak diubah. Pastikan file berasal dari kreator dan kompatibel dengan versi Alight Motion kamu.';
}
function downloadAlightFile(){
 const f=$('amPresetFile')?.files?.[0],out=$('amPresetOutput');if(!f){out.textContent='Pilih file proyek atau preset terlebih dahulu.';return}
 const url=URL.createObjectURL(f),a=document.createElement('a');a.href=url;a.download=f.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);out.textContent='File asli disiapkan untuk diunduh: '+f.name;
}
function downloadAlightXml(){
 const f=$('amPresetFile')?.files?.[0],out=$('amPresetOutput');if(!f){out.textContent='Pilih file XML terlebih dahulu.';return}
 if(!f.name.toLowerCase().endsWith('.xml')){out.textContent='File yang dipilih bukan XML. Tombol ini hanya menyalin file XML, bukan mengonversi paket proyek menjadi XML.';return}
 const url=URL.createObjectURL(f),a=document.createElement('a');a.href=url;a.download=f.name.replace(/\.xml$/i,'')+'-konnzzy.xml';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);out.textContent='Salinan XML disiapkan untuk diunduh.';
}

function clearAlightPreset(){if($('amSourceUrl'))$('amSourceUrl').value='';if($('amProjectUrl'))$('amProjectUrl').value='';if($('amDownloadUrl'))$('amDownloadUrl').value='';if($('amPresetOutput'))$('amPresetOutput').textContent='Tempel link VT TikTok untuk mulai mencari sumber preset yang dibagikan kreator.'}

function validTikTok(){const u=$('tiktokUrl').value.trim();try{const x=new URL(u);if(!/(^|\.)tiktok\.com$/i.test(x.hostname))throw 0;return x.href}catch{toast('Masukkan tautan TikTok yang valid');return null}}
function openTikTok(){const u=validTikTok();if(u)window.open(u,'_blank','noopener,noreferrer')}
function copyTikTokLink(){const u=validTikTok();if(!u)return;if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(u).then(()=>toast('Link TikTok disalin')).catch(()=>toast('Tidak bisa menyalin link di browser ini'))}else toast('Fitur salin memerlukan izin clipboard browser')}
function kpOpenTikTokio(format){
 const field=document.getElementById('tiktokUrl');
 const out=document.getElementById('tiktokPreview');
 const raw=(field?.value||'').trim();
 if(!raw){if(out)out.textContent='Tempel link TikTok terlebih dahulu.';field?.focus();return;}
 let url;
 try{url=new URL(raw);if(!/(^|\\.)tiktok\\.com$/i.test(url.hostname))throw new Error('domain');}
 catch(e){if(out)out.textContent='Link tidak valid. Gunakan tautan dari tiktok.com atau vt.tiktok.com.';return;}
 if(format==='photo'){
  if(out)out.textContent='Membuka postingan TikTok. Untuk foto, gunakan Bagikan → Simpan foto jika tersedia.';
  window.open(url.href,'_blank','noopener,noreferrer');return;
 }
 const go=()=>window.open('https://tiktokio.com/id/','_blank','noopener,noreferrer');
 if(navigator.clipboard?.writeText){
  navigator.clipboard.writeText(url.href).then(()=>{if(out)out.textContent='Link berhasil disalin. TikTokio dibuka—tempel link dengan Ctrl + V, lalu pilih format MP4 atau MP3.';go();}).catch(()=>{if(out)out.textContent='Salin link ini lalu tempel di TikTokio.';go();});
 }else{if(out)out.textContent='Salin link TikTok lalu tempel di TikTokio.';go();}
}

function previewTikTok(){
 const u=validTikTok();if(!u)return;const out=$('tiktokPreview');out.innerHTML='';
 const link=document.createElement('a');link.href=u;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Buka konten asli di TikTok ↗';link.style='color:var(--cyan);font-weight:800';out.append(link);
 let kind='Tautan TikTok',id='',isVideo=false,isPhoto=false,isSound=false;
 const video=u.match(/\/video\/(\d+)/),photo=u.match(/\/photo\/(\d+)/),sound=u.match(/\/music\/[^/?]+-(\d+)/)||u.match(/\/music\/(\d+)/);
 if(video){kind='Video TikTok';id=video[1];isVideo=true}else if(photo){kind='Postingan foto / slideshow TikTok';id=photo[1];isPhoto=true}else if(sound){kind='Halaman sound TikTok';isSound=true}else if(/vm\.tiktok\.com|vt\.tiktok\.com/i.test(new URL(u).hostname)){kind='Link pendek TikTok';}
 const info=document.createElement('p');info.className='muted';info.style.marginTop='12px';info.textContent='Jenis konten terdeteksi: '+kind+'.';out.append(info);
 if(isVideo&&id){
   const btn=document.createElement('button');btn.className='secondary';btn.textContent='Muat pratinjau video';btn.style.marginTop='10px';
   btn.onclick=()=>{if(out.querySelector('iframe'))return;const frame=document.createElement('iframe');frame.src='https://www.tiktok.com/player/v1/'+id+'?music_info=1&description=1';frame.title='Pratinjau TikTok';frame.style='width:100%;max-width:420px;height: min(680px, 115vw);border:0;border-radius:12px;margin-top:12px;background:#080d1b';frame.allow='fullscreen; picture-in-picture';frame.loading='lazy';frame.referrerPolicy='strict-origin-when-cross-origin';out.append(frame);btn.disabled=true;btn.textContent='Pratinjau dimuat'};
   out.append(btn);
 }
 const guide=document.createElement('div');guide.className='note';guide.style.marginTop='14px';
 if(isVideo) guide.innerHTML='<b>Simpan video (jika diizinkan kreator)</b><ol><li>Buka konten di aplikasi TikTok.</li><li>Tekan Bagikan.</li><li>Pilih Simpan video.</li></ol><small class="muted">Jika tombol Simpan video tidak ada, kreator menonaktifkan unduhan. KONZZY PRIME tidak melewati pembatasan tersebut.</small>';
 else if(isPhoto) guide.innerHTML='<b>Simpan foto/slideshow</b><ol><li>Buka postingan di aplikasi TikTok.</li><li>Tekan Bagikan → Simpan foto.</li><li>Pilih foto yang ingin disimpan, lalu Simpan.</li></ol><small class="muted">Opsi ini hanya tersedia jika kreator mengizinkan unduhan.</small>';
 else if(isSound) guide.innerHTML='<b>Sound TikTok</b><p class="muted">Buka halaman sound di TikTok. Untuk file audio, gunakan file asli milikmu atau audio yang memang boleh kamu gunakan; link sound tidak otomatis menjadi MP3.</p>';
 else guide.innerHTML='<b>Link TikTok</b><p class="muted">Buka tautan di aplikasi TikTok untuk melihat jenis konten dan opsi simpan resmi.</p>';
 out.append(guide);
}

window.addEventListener('beforeunload',()=>{if(cameraStream)cameraStream.getTracks().forEach(t=>t.stop())});


function enterNexus(){startApp();}
function skipDashboardTransition(){clearTimeout(window.kpTransitionTimer);if(window.kpReveal)window.kpReveal();}
function startApp(){
 if(!localStorage.getItem('nexus_login_time_'+currentUser))localStorage.setItem('nexus_login_time_'+currentUser,new Date().toISOString());
 const gate=$('dashboardTransition');
 $('introScreen').style.display='none';
 window.kpReveal=()=>{window.kpReveal=null;$('app').classList.remove('hidden');updateUser();renderNotes();renderTasks();renderHistory();updateStats();showPage('chat');gate.classList.remove('show');gate.style.display='none';};
 gate.style.display='grid';gate.classList.add('show');
 window.kpTransitionTimer=setTimeout(window.kpReveal,1500);
}
currentUser=currentUser||'Tamu';
