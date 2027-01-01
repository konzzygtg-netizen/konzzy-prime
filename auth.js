// LOGIN KODE EMAIL. Isi 2 baris ini. Kalau SERVER_URL kosong, app langsung masuk tanpa login.
const SERVER_URL = 'https://script.google.com/macros/s/AKfycbwDuvaAI5v7U_4lde5tsK1fu4-U2wnwRsHb1mnCTPBEXZwLS6Q43PREQuDGqREHg7SkAw/exec';
const OWNER_EMAIL = 'konzzygtg@gmail.com';

const kpMail = () => localStorage.getItem('kp_email') || '';
const kpId = () => localStorage.getItem('kp_user') || '';
function kpIsOwner(){
  if(!SERVER_URL) return ['konzzy','konzzygtg'].includes(currentUser.toLowerCase());
  return !!OWNER_EMAIL && kpMail() === OWNER_EMAIL.toLowerCase();
}
async function kpApi(data){
  // tanpa header Content-Type agar tidak kena blokir CORS
  const r = await fetch(SERVER_URL, {method:'POST', body:JSON.stringify(data)});
  const j = await r.json();
  if(j.error) throw new Error(j.error);
}
function kpUseEmail(){
  currentUser = kpIsOwner() ? 'Konzzygtg' : kpId().split('@')[0];
  localStorage.setItem('nexus_user', currentUser);
}
function kpLogin(){
  if(!SERVER_URL) return startApp();
  if(kpId()){ kpUseEmail(); return startApp(); }
  $('introScreen').classList.add('hide');
  const box = document.createElement('div');
  box.id = 'kpAuth';
  box.style.cssText = 'position:fixed;inset:0;z-index:3000;background:#080d1b;display:grid;place-items:center;padding:20px;overflow:auto';
  const full = 'style="width:100%;margin-bottom:10px"';
  box.innerHTML = '<div class="panel" style="width:min(400px,100%)"><h2>Masuk ke KONZZY PRIME</h2>'
    + '<div style="display:flex;gap:8px;margin-bottom:12px"><button id="kpTabE" style="flex:1">Email</button><button id="kpTabU" style="flex:1">Username</button></div>'
    + '<input id="kpE" class="field"><input id="kpP" class="field" type="password" placeholder="Kata sandi (min. 6)">'
    + '<button class="primary" id="kpIn" ' + full + '>Masuk</button>'
    + '<div id="kpOtp"><p class="muted">Belum punya akun atau lupa sandi? Isi email dan sandi baru, kirim kode, lalu Daftar.</p>'
    + '<button class="secondary" id="kpSend" ' + full + '>Kirim kode</button>'
    + '<input id="kpC" class="field" inputmode="numeric" maxlength="6" placeholder="Kode 6 angka"></div>'
    + '<button class="secondary" id="kpUp" ' + full + '>Daftar</button><p id="kpMsg" class="muted"></p></div>';
  document.body.appendChild(box);
  let mail = true;
  const say = t => $('kpMsg').textContent = t;
  const tab = m => {
    mail = m; say('');
    $('kpE').placeholder = m ? 'Email' : 'Username';
    $('kpE').type = m ? 'email' : 'text';
    $('kpOtp').style.display = m ? 'block' : 'none';
    $('kpTabE').className = m ? 'primary' : 'secondary';
    $('kpTabU').className = m ? 'secondary' : 'primary';
  };
  tab(true);
  $('kpTabE').onclick = () => tab(true);
  $('kpTabU').onclick = () => tab(false);
  const enter = id => {
    localStorage.setItem('kp_user', id);
    localStorage.setItem('kp_email', id.includes('@') ? id : '');
    box.remove(); kpUseEmail(); startApp();
  };
  const run = (btnId, fn) => $(btnId).onclick = async e => {
    const btn = e.currentTarget, id = $('kpE').value.trim().toLowerCase();
    if(mail !== id.includes('@')) return say(mail ? 'Isi email yang benar.' : 'Username tanpa tanda @.');
    btn.disabled = true; say('Memproses…');
    try{ await fn({id, password:$('kpP').value, code:$('kpC').value.trim()}); }catch(x){ say(x.message); }
    btn.disabled = false;
  };
  run('kpSend', async f => { await kpApi({action:'send', id:f.id}); say('Kode terkirim. Cek email dan folder Spam.'); });
  run('kpUp', async f => { await kpApi({action:'register', ...f}); enter(f.id); });
  run('kpIn', async f => { await kpApi({action:'login', id:f.id, password:f.password}); enter(f.id); });
}
document.addEventListener('DOMContentLoaded', () => {
  if(!SERVER_URL) return;
  const out = document.createElement('button');
  out.className = 'secondary'; out.textContent = 'Keluar akun';
  out.onclick = () => { localStorage.removeItem('kp_email'); localStorage.removeItem('kp_user'); localStorage.removeItem('nexus_user'); location.reload(); };
  $('profileNameInput').parentElement.appendChild(out);
  const pass = document.createElement('input'), del = document.createElement('button');
  pass.type = 'password'; pass.className = 'field'; pass.placeholder = 'Kata sandi untuk hapus akun';
  del.className = 'secondary'; del.textContent = '🗑️ Hapus akun permanen'; del.style.color = '#ff7b7b';
  del.onclick = async () => {
    if(!pass.value) return toast('Isi kata sandi dulu');
    if(del.dataset.sure !== '1'){ del.dataset.sure = '1'; del.textContent = 'Yakin? Ketuk sekali lagi'; return; }
    del.disabled = true;
    try{
      await kpApi({action:'delete', id:kpId(), password:pass.value});
      ['kp_chats_','kp_pp_','kp_gh_','nexus_login_time_'].forEach(k => localStorage.removeItem(k + currentUser));
      ['kp_email','kp_user','nexus_user'].forEach(k => localStorage.removeItem(k));
      location.reload();
    }catch(x){ toast(x.message); del.disabled = false; del.dataset.sure = ''; del.textContent = '🗑️ Hapus akun permanen'; }
  };
  out.after(pass, del);
});
