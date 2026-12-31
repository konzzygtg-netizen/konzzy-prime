// LOGIN KODE EMAIL. Isi 2 baris ini. Kalau SERVER_URL kosong, app langsung masuk tanpa login.
const SERVER_URL = 'https://script.google.com/macros/s/AKfycbyx4JqsQRTphlDducCn2mclWMdLPFcibIqLcTlky8do7-S1FeAvTu0yJLKExkHuiEkL/exec';
const OWNER_EMAIL = 'konzzygtg@gmail.com';

const kpMail = () => localStorage.getItem('kp_email') || '';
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
  currentUser = kpIsOwner() ? 'Konzzygtg' : kpMail().split('@')[0];
  localStorage.setItem('nexus_user', currentUser);
}
function kpLogin(){
  if(!SERVER_URL) return startApp();
  if(kpMail()){ kpUseEmail(); return startApp(); }
  $('introScreen').classList.add('hide');
  const box = document.createElement('div');
  box.id = 'kpAuth';
  box.style.cssText = 'position:fixed;inset:0;z-index:3000;background:#080d1b;display:grid;place-items:center;padding:20px;overflow:auto';
  box.innerHTML = '<div class="panel" style="width:min(400px,100%)"><h2>Masuk ke KONZZY PRIME</h2>'
    + '<input id="kpE" class="field" type="email" placeholder="Email" autocomplete="email">'
    + '<button class="primary" id="kpSend" style="width:100%">Kirim kode</button><p></p>'
    + '<input id="kpC" class="field" inputmode="numeric" maxlength="6" placeholder="Kode 6 angka" autocomplete="one-time-code">'
    + '<button class="secondary" id="kpIn" style="width:100%">Masuk</button>'
    + '<p id="kpMsg" class="muted"></p></div>';
  document.body.appendChild(box);
  const say = t => $('kpMsg').textContent = t;
  const run = (id, fn) => $(id).onclick = async e => {
    const btn = e.currentTarget; btn.disabled = true; say('Memproses…');
    try{ await fn($('kpE').value.trim().toLowerCase()); }catch(x){ say(x.message); }
    btn.disabled = false;
  };
  run('kpSend', async email => {
    await kpApi({action:'send', email});
    say('Kode terkirim. Cek email, termasuk folder Spam.');
  });
  run('kpIn', async email => {
    await kpApi({action:'verify', email, code:$('kpC').value.trim()});
    localStorage.setItem('kp_email', email);
    box.remove(); kpUseEmail(); startApp();
  });
}
document.addEventListener('DOMContentLoaded', () => {
  if(!SERVER_URL) return;
  const out = document.createElement('button');
  out.className = 'secondary'; out.textContent = 'Keluar akun';
  out.onclick = () => { localStorage.removeItem('kp_email'); localStorage.removeItem('nexus_user'); location.reload(); };
  $('profileNameInput').parentElement.appendChild(out);
});
