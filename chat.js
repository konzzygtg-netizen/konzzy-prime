(() => {
  const main = document.querySelector('.main');
  document.querySelectorAll('.page').forEach(p => { if(!main.contains(p)) main.appendChild(p); });
  const show = window.showPage;
  window.showPage = id => { show(id); scrollTo(0,0); main.scrollTop = 0; };
  const keep = ['chat','qris','media','profile','ownerAccounts','resellerAccounts','history'];
  document.querySelectorAll('.nav[data-page]').forEach(n => { if(!keep.includes(n.dataset.page)) n.style.display = 'none'; });

  const esc = t => t.replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  function md(text){
    const code = [];
    let s = esc(String(text)).replace(/```([\w+#-]*)[ \t]*\n?([\s\S]*?)```/g, (m, lang, c) => '\u0000' + (code.push('<pre data-lang="' + lang.toLowerCase() + '">' + c + '</pre>') - 1) + '\u0000');
    s = s.replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/`([^`\n]+)`/g,'<code>$1</code>').replace(/&lt;br\s*\/?&gt;/g,'<br>');
    s = s.replace(/(^\|.*\|[ \t]*$\n?)+/gm, block => '<table>' + block.trim().split('\n')
      .filter(r => !/^[|\s:-]+$/.test(r))
      .map(r => '<tr>' + r.trim().slice(1,-1).split('|').map(c => '<td>' + c.trim() + '</td>').join('') + '</tr>').join('') + '</table>');
    s = s.replace(/^#{1,4} +(.*)$/gm,'<b>$1</b>').replace(/^\s*[-*] +/gm,'• ').replace(/\n/g,'<br>').replace(/(<\/table>|<\/pre>)<br>/g,'$1');
    return s.replace(/\u0000(\d+)\u0000/g, (m, i) => code[i]);
  }
  const box = $('chatBox'), input = $('chatInput');
  const down = () => box.scrollTop = box.scrollHeight;
  window.appendBubble = (text, who) => {
    const b = document.createElement('div');
    b.className = 'bubble ' + who;
    if(who === 'me') b.textContent = text;
    else {
      b.innerHTML = md(text);
      if('speechSynthesis' in window){
        const say = document.createElement('button');
        say.className = 'kp-say'; say.textContent = '🔊 Dengarkan';
        say.onclick = () => {
          if(speechSynthesis.speaking) return speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance(String(text).replace(/[#*|`_-]|<br>/g,' '));
          u.lang = 'id-ID'; speechSynthesis.speak(u);
        };
        b.append(document.createElement('br'), say);
      }
    }
    box.appendChild(b); down();
  };

  const send = window.sendChat;
  window.sendChat = async () => {
    const q = input.value.trim();
    const m = q.match(/^(?:\/gambar|(?:tolong )?(?:buat|buatkan|bikin|bikinkan) (?:saya |aku )?gambar)\s+(.+)/i);
    if(!m) return send();
    input.value = ''; appendBubble(q, 'me');
    const b = document.createElement('div'), img = new Image();
    b.className = 'bubble bot'; b.textContent = 'Sedang membuat gambar…';
    img.alt = m[1];
    img.addEventListener('load', () => window.kpKeep && kpKeep('img', img.src));
    img.onload = () => { b.textContent = ''; b.appendChild(img); down(); };
    img.onerror = () => b.textContent = 'Gambar gagal dibuat. Tunggu 15 detik lalu coba lagi.';
    box.appendChild(b); down();
    let prompt = m[1];
    try{
      const r = await fetch('https://api.mymemory.translated.net/get?langpair=id|en&q=' + encodeURIComponent(prompt.slice(0,450)));
      const j = await r.json();
      if(j.responseStatus != 200) throw 0;
      prompt = j.responseData.translatedText;
    }catch(e){ b.textContent = 'Gambar tidak dibuat karena perintah gagal diterjemahkan. Coba lagi nanti.'; return; }
    if(/\b(nude|naked|sex|sexy|porn|nsfw|topless|lingerie|bikini|bokep|telanjang|seksi)\b/i.test(prompt + ' ' + m[1])){ b.textContent = 'Maaf, gambar seperti itu tidak bisa dibuat.'; return; }
    konZZyConversation.push({role:'user',content:q},{role:'assistant',content:'(Aku menampilkan gambar buatan AI dengan deskripsi: ' + m[1] + ')'});
    img.src = 'https://image.pollinations.ai/prompt/' + encodeURIComponent(prompt + ', safe for work, family friendly, highly detailed') + '?width=768&height=768&model=flux&safe=true&seed=' + Date.now() % 1e6;
  };

  const row = document.querySelector('#chat .chat-input');
  const chips = document.createElement('div'); chips.className = 'kp-chips';
  [['🎨 Gambar','Buatkan gambar '],['📚 Bantu PR','Bantu jawab PR ini: '],['📝 Rangkum','Rangkum materi ini: '],['❓ Kuis','Buatkan kuis tentang '],['🌐 Terjemah','Terjemahkan ke bahasa Inggris: '],['📄 Makalah','Buatkan makalah tentang '],['📊 Presentasi','Buatkan kerangka presentasi tentang ']]
    .forEach(([label, start]) => {
      const c = document.createElement('button'); c.textContent = label;
      c.onclick = () => { input.value = start; input.focus(); };
      chips.appendChild(c);
    });
  row.before(chips);

  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if(SR){
    const mic = document.createElement('button'); mic.textContent = '🎤'; mic.setAttribute('aria-label','Bicara');
    mic.onclick = () => {
      const r = new SR(); r.lang = 'id-ID';
      r.onresult = e => { input.value = e.results[0][0].transcript; sendChat(); };
      r.onerror = () => toast('Mikrofon tidak bisa dipakai');
      r.onend = () => mic.textContent = '🎤';
      mic.textContent = '⏺'; r.start();
    };
    input.after(mic);
  }

  const pick = document.createElement('input'); pick.type = 'file'; pick.accept = 'image/*'; pick.hidden = true;
  const clip = document.createElement('button'); clip.textContent = '📎'; clip.setAttribute('aria-label','Pilih foto');
  clip.onclick = () => pick.click();
  row.prepend(clip, pick);
  function effect(src, name){
    const c = document.createElement('canvas'), k = Math.min(1, 900 / Math.max(src.naturalWidth, src.naturalHeight));
    c.width = src.naturalWidth * k; c.height = src.naturalHeight * k;
    const x = c.getContext('2d'), draw = f => { x.filter = f; x.drawImage(src, 0, 0, c.width, c.height); };
    if(name === 'Sketsa'){ draw('grayscale(1)'); x.globalCompositeOperation = 'color-dodge'; draw('grayscale(1) invert(1) blur(5px)'); }
    else if(name === 'Kartun'){
      draw('saturate(1.7) contrast(1.15) blur(1px)');
      const d = x.getImageData(0, 0, c.width, c.height), p = d.data, o = p.slice(), w = c.width * 4;
      for(let i = 0; i < p.length; i += 4){
        const edge = Math.abs(o[i+1] - (o[i+5] ?? o[i+1])) + Math.abs(o[i+1] - (o[i+w+1] ?? o[i+1]));
        for(let n = 0; n < 3; n++) p[i+n] = edge > 36 ? 25 : Math.round(o[i+n] / 51) * 51;
      }
      x.putImageData(d, 0, 0);
    }
    else draw({'Hitam putih':'grayscale(1) contrast(1.2)', Vintage:'sepia(.7) contrast(1.1)', Cerah:'brightness(1.15) saturate(1.35)'}[name]);
    return c.toDataURL('image/jpeg', .9);
  }
  pick.onchange = () => {
    const file = pick.files[0]; if(!file) return;
    const src = new Image(), url = URL.createObjectURL(file);
    src.onload = () => {
      const b = document.createElement('div'), view = new Image(), save = document.createElement('a'), list = document.createElement('div');
      b.className = 'bubble bot'; list.className = 'kp-chips';
      view.src = url; save.textContent = '⬇️ Simpan hasil'; save.download = 'konzzy-foto.jpg'; save.style.color = '#d97d54';
      ['Kartun','Sketsa','Hitam putih','Vintage','Cerah'].forEach(name => {
        const t = document.createElement('button'); t.textContent = name;
        t.onclick = () => { view.src = save.href = effect(src, name); };
        list.appendChild(t);
      });
      view.onload = down;
      b.append(view, list, save); box.appendChild(b);
    };
    src.onerror = () => toast('Foto tidak bisa dibuka');
    src.src = url; pick.value = '';
  };
})();

(() => {
  const PLUGINS = {guru:['👩‍🏫 Guru sabar','Jelaskan seperti guru yang sabar, dengan contoh.'], langkah:['🪜 Langkah demi langkah','Jawab berurutan, langkah demi langkah.'], singkat:['⚡ Singkat','Jawab singkat dan langsung ke inti.'], inggris:['🗣️ Latihan Inggris','Balas dalam bahasa Inggris sederhana dan koreksi kesalahanku.'], kode:['💻 Bantu coding','Bertindak sebagai mentor pemrograman; sertakan contoh kode.']};
  const key = () => 'kp_chats_' + currentUser;
  let db, chat, project = '';
  const load = () => { try{ db = JSON.parse(localStorage.getItem(key())); }catch(e){} db = db || {chats:[], projects:[], plugins:[]}; };
  const save = () => { try{ localStorage.setItem(key(), JSON.stringify(db)); }catch(e){ toast('Penyimpanan penuh'); } };
  const draw = window.appendBubble, box = $('chatBox');
  const busy = () => box.querySelector('.thinking') && (toast('Tunggu jawabannya selesai dulu'), true);
  window.kpKeep = (w, t) => {
    if(!db) load();
    if(!chat){ if(w !== 'me') return; chat = {id:Date.now(), title:t.slice(0,40), pid:project, msgs:[]}; db.chats.unshift(chat); db.chats.length = Math.min(db.chats.length, 40); }
    chat.msgs.push({w, t}); chat.msgs = chat.msgs.slice(-60); save();
  };
  window.appendBubble = (t, w) => { draw(t, w); kpKeep(w, String(t)); };
  function open(c){
    if(busy()) return;
    chat = c; project = c ? c.pid : project; box.innerHTML = ''; konZZyConversation = [];
    if(!c) draw('Percakapan baru. Mau bahas apa?', 'bot');
    else c.msgs.forEach(m => {
      if(m.w === 'img'){ const b = document.createElement('div'), i = new Image(); b.className = 'bubble bot'; i.src = m.t; b.appendChild(i); box.appendChild(b); return; }
      draw(m.t, m.w); konZZyConversation.push({role: m.w === 'me' ? 'user' : 'assistant', content: m.t});
    });
    panel.hidden = true; showPage('chat');
  }
  window.clearChat = () => open(null);

  const ask = window.askKonzzyAI;
  window.askKonzzyAI = async (text, mode, task) => {
    if(task && task !== 'chat') return ask(text, mode, task);
    if(!db) load();
    const p = db.projects.find(x => x.id === project);
    const extra = db.plugins.map(id => PLUGINS[id] && PLUGINS[id][1]).concat(p && ('Proyek "' + p.name + '": ' + p.info)).filter(Boolean).join(' ');
    const answer = await ask(extra ? '[Instruksi: ' + extra + ']\n' + text : text, mode, task);
    const sent = konZZyConversation[konZZyConversation.length - 2];
    if(sent) sent.content = text;
    return answer;
  };

  const css = document.createElement('style');
  css.textContent = '#kpSide{position:fixed;inset:0 auto 0 0;width:min(320px,86vw);z-index:2500;background:#181716;color:#eeeae2;padding:14px;overflow-y:auto;box-shadow:0 0 40px #000}#kpSide[hidden]{display:none}#kpSide button,#kpSide input{background:#2b2a27;color:#eeeae2;border:1px solid #45423d;border-radius:10px;padding:9px;margin:3px 0;font:inherit}#kpSide input{width:100%;box-sizing:border-box}.kp-line{display:flex;gap:4px}.kp-line button:first-child{flex:1;text-align:left}#kpSide .on{border-color:#d97d54;color:#f0a17c}';
  document.head.appendChild(css);
  const panel = document.createElement('div'); panel.id = 'kpSide'; panel.hidden = true; document.body.appendChild(panel);
  const el = (tag, text, fn, cls) => { const e = document.createElement(tag); e.textContent = text; if(fn) e.onclick = fn; if(cls) e.className = cls; return e; };
  const line = (label, on, pick, remove) => { const d = el('div', '', null, 'kp-line'); d.append(el('button', label, pick, on ? 'on' : ''), el('button', '✕', remove)); return d; };
  function render(){
    load(); if(chat) chat = db.chats.find(c => c.id === chat.id) || null;
    panel.textContent = '';
    panel.append(el('button', '✕ Tutup', () => panel.hidden = true), el('button', '＋ Percakapan baru', () => open(null)), el('h4', 'Proyek'));
    db.projects.forEach(p => panel.append(line('📁 ' + p.name, p.id === project,
      () => { if(busy()) return; project = project === p.id ? '' : p.id; open(null); },
      () => { db.projects = db.projects.filter(x => x !== p); if(project === p.id) project = ''; save(); render(); })));
    const name = el('input', ''), info = el('input', ''); name.placeholder = 'Nama proyek'; info.placeholder = 'Instruksi untuk AI';
    panel.append(name, info, el('button', 'Buat proyek', () => { if(!name.value.trim()) return toast('Isi nama proyek'); db.projects.push({id:String(Date.now()), name:name.value.trim(), info:info.value.trim()}); save(); render(); }), el('h4', 'Plugin'));
    Object.entries(PLUGINS).forEach(([id, p]) => panel.append(el('button', p[0], () => { db.plugins = db.plugins.includes(id) ? db.plugins.filter(x => x !== id) : db.plugins.concat(id); save(); render(); }, db.plugins.includes(id) ? 'on' : '')));
    links();
    panel.append(el('h4', 'Riwayat chat'));
    db.chats.filter(c => !project || c.pid === project).forEach(c => panel.append(line(c.title, chat && c.id === chat.id, () => open(c),
      () => { if(busy()) return; db.chats = db.chats.filter(x => x !== c); save(); if(chat === c) open(null); panel.hidden = false; render(); })));
  }
  const ghKey = () => 'kp_gh_' + currentUser;
  const ghGet = () => { try{ return JSON.parse(localStorage.getItem(ghKey())); }catch(e){ return null; } };
  async function gh(path, token, raw){
    const r = await fetch('https://api.github.com/' + path, {headers:{Authorization:'Bearer ' + token, Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json'}});
    if(!r.ok) throw new Error('GitHub ' + r.status);
    return raw ? r.text() : r.json();
  }
  async function toChat(title, body){
    panel.hidden = true; showPage('chat');
    draw(title + '\n' + body, 'bot');
    konZZyConversation.push({role:'user', content:title}, {role:'assistant', content:body});
  }
  function links(){
    const link = ghGet();
    panel.append(el('h4', 'Tautan GitHub'));
    if(!link){
      const token = el('input', ''); token.type = 'password'; token.placeholder = 'Token GitHub';
      panel.append(token, el('button', '🔗 Tautkan akun', async () => {
        try{
          const me = await gh('user', token.value.trim());
          localStorage.setItem(ghKey(), JSON.stringify({login:me.login, token:token.value.trim()}));
          toast('GitHub tersambung'); render();
        }catch(e){ toast('Token ditolak'); }
      }));
      return;
    }
    const file = el('input', ''); file.placeholder = 'nama-repo/path/file';
    panel.append(el('div', '✅ Tersambung: ' + link.login),
      el('button', '📚 Repo saya', async () => {
        try{
          const list = await gh('user/repos?sort=updated&per_page=15&affiliation=owner', link.token);
          toChat('Repositori GitHub ' + link.login + ':', list.map(x => '- **' + x.name + '**' + (x.private ? ' 🔒' : '')).join('\n'));
        }catch(e){ toast('Gagal mengambil repo'); }
      }), file,
      el('button', '📄 Baca file ke chat', async () => {
        const parts = file.value.trim().split('/'), repo = parts.shift();
        if(!repo || !parts.length) return toast('Contoh: konzzy-prime/auth.js');
        try{
          const text = await gh('repos/' + link.login + '/' + encodeURIComponent(repo) + '/contents/' + parts.map(encodeURIComponent).join('/'), link.token, true);
          toChat('Isi file ' + file.value.trim() + ':', '```\n' + text.slice(0, 6000) + '\n```');
        }catch(e){ toast('File tidak ditemukan'); }
      }),
      el('button', 'Putuskan', () => { localStorage.removeItem(ghKey()); render(); }));
  }
  const tools = document.querySelector('#chat .tool-row');
  tools.querySelector('button').remove();
  tools.append(el('button', '☰ Riwayat', () => { render(); panel.hidden = false; }, 'secondary'), el('button', '＋ Baru', () => open(null), 'secondary'));
  document.querySelector('.nav[data-page="history"]').style.display = 'none';
  const start = window.startApp;
  window.startApp = () => { start(); db = chat = null; project = ''; load(); open(null); };
})();

(() => {
  const render = window.renderQR;
  window.renderQR = value => {
    render(value);
    const out = $('qrOutput'), btn = document.createElement('button');
    btn.className = 'primary'; btn.textContent = '⬇️ Unduh QR';
    btn.onclick = () => {
      const qr = out.querySelector('canvas'); if(!qr) return toast('QR belum siap');
      const c = document.createElement('canvas'); c.width = qr.width + 64; c.height = qr.height + 64;
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(qr, 32, 32);
      const a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = 'konzzy-qr.png';
      document.body.appendChild(a); a.click(); a.remove();
    };
    out.appendChild(btn);
  };
})();

(() => {
  const box = $('chatBox');
  const css = document.createElement('style');
  css.textContent = '.kp-code{border:1px solid #45423d;border-radius:12px;overflow:hidden;margin:8px 0;background:#141312;white-space:normal}.kp-bar{display:flex;gap:6px;align-items:center;padding:5px 8px;background:#2b2a27;font:13px system-ui}.kp-bar span{flex:1;color:#a8a296}.kp-bar button{background:#45423d;color:#eeeae2;border:0;border-radius:8px;padding:5px 10px}.kp-code pre{margin:0!important;border-radius:0!important;white-space:pre}.kp-code iframe{width:100%;height:320px;border:0;background:#fff}';
  document.head.appendChild(css);
  async function copy(text){
    try{ await navigator.clipboard.writeText(text); }
    catch(e){ const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); }
    toast('Kode disalin');
  }
  function decorate(){
    box.querySelectorAll('pre:not([data-kp])').forEach(pre => {
      pre.dataset.kp = 1;
      const text = pre.textContent, lang = pre.dataset.lang || 'kode';
      const wrap = document.createElement('div'), bar = document.createElement('div'), name = document.createElement('span');
      wrap.className = 'kp-code'; bar.className = 'kp-bar'; name.textContent = lang;
      const button = (label, fn) => { const b = document.createElement('button'); b.textContent = label; b.onclick = () => fn(b); bar.appendChild(b); };
      bar.appendChild(name);
      const isHtml = /^(html|svg)$/.test(lang) || /^\s*<(!doctype|html|div|body|style|svg)/i.test(text);
      if(isHtml || /^(js|javascript)$/.test(lang)) button('▶ Jalankan', b => {
        const old = wrap.querySelector('iframe');
        if(old){ old.remove(); b.textContent = '▶ Jalankan'; return; }
        const frame = document.createElement('iframe');
        frame.setAttribute('sandbox', 'allow-scripts allow-modals');
        frame.srcdoc = isHtml ? text : '<pre id="o"></pre><script>const p=m=>o.textContent+=m+"\\n";console.log=(...a)=>p(a.join(" "));onerror=m=>p("Error: "+m)<\/script><script>' + text.replace(/<\/script/gi, '<\\/script') + '<\/script>';
        wrap.appendChild(frame); b.textContent = '✕ Tutup';
      });
      button('📋 Salin', () => copy(text));
      pre.replaceWith(wrap); wrap.append(bar, pre);
    });
  }
  new MutationObserver(decorate).observe(box, {childList:true, subtree:true});
})();

window.kpOpenTikTokio = async type => {
  const url = validTikTok(); if(!url) return;
  const out = $('tiktokPreview'); out.textContent = 'Mengambil data video…';
  const link = (href, label) => { const a = document.createElement('a'); a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = label; a.style.cssText = 'display:block;padding:12px;margin:8px 0;background:#2f2f2f;border-radius:12px;color:#fff;text-align:center'; out.appendChild(a); };
  try{
    let j;
    try{ j = await (await fetch('https://www.tikwm.com/api/?url=' + encodeURIComponent(url))).json(); }
    catch(e){ j = await (await fetch(SERVER_URL, {method:'POST', body:JSON.stringify({action:'tiktok', url})})).json(); }
    if(j.code !== 0) throw new Error(j.msg);
    const d = j.data, full = u => new URL(u, 'https://www.tikwm.com').href;
    out.textContent = d.title || 'Siap diunduh';
    if(type === 'mp3' && d.music) link(full(d.music), '🎵 Unduh MP3');
    else if(type === 'photo' && d.images) d.images.forEach((u, i) => link(full(u), '🖼️ Unduh foto ' + (i + 1)));
    else if(type === 'mp4' && d.play) link(full(d.play), '🎬 Unduh video');
    else out.textContent = 'Jenis file itu tidak ada di postingan ini.';
  }catch(e){ out.textContent = 'Gagal mengambil video. Coba lewat situs ini:'; link('https://tiktokio.com/', 'Buka TikTokio'); }
};

if(/; wv\)/.test(navigator.userAgent)){
  const b = document.createElement('button'); b.className = 'secondary'; b.textContent = '⧉ Melayang';
  b.onclick = () => location.href = 'konzzy://float';
  document.querySelector('#chat .tool-row').appendChild(b);
}

(() => {
  const box = $('chatBox'), tools = document.querySelector('#chat .tool-row');
  const STYLE = {Ramah:'hangat dan menyemangati', Lugas:'terus terang, tanpa basa-basi', Nyentrik:'unik, kreatif, dan jenaka', Efisien:'sesingkat mungkin, langsung ke hasil', Sinis:'sedikit sinis dan sarkas bercanda, tetap membantu dan tidak menghina'};
  const pick = document.createElement('select'); pick.className = 'secondary'; pick.setAttribute('aria-label', 'Gaya AI');
  pick.add(new Option('Gaya biasa', ''));
  Object.keys(STYLE).forEach(n => pick.add(new Option(n, n)));
  tools.appendChild(pick);

  const clean = t => String(t).split('```').map((part, i) => {
    if(i % 2) return part;
    for(let n = 0; n < 3; n++) part = part.replace(/\\[dt]?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, '($1)/($2)').replace(/\\sqrt\s*\{([^{}]*)\}/g, '√($1)').replace(/\\(?:text|mathrm|boxed)\s*\{([^{}]*)\}/g, '$1');
    return part.replace(/\\times/g,'×').replace(/\\div/g,'÷').replace(/\\cdot/g,'·').replace(/\\pm/g,'±').replace(/\\leq?/g,'≤').replace(/\\geq?/g,'≥').replace(/\\pi/g,'π').replace(/\^\{?2\}?/g,'²').replace(/\^\{?3\}?/g,'³').replace(/\\left|\\right/g,'').replace(/\\[()\[\]]|\$\$/g,'');
  }).join('```');

  const ask = window.askKonzzyAI;
  window.askKonzzyAI = async (text, mode, task) => {
    const rules = ['Jangan pakai LaTeX; tulis rumus dengan simbol biasa.'];
    if(pick.value) rules.push('Gaya bicara: ' + STYLE[pick.value] + '.');
    if(/kuis/i.test(text)) rules.push('Semua soal kuis harus tentang topik yang diminta saja. Beri 5 soal pilihan ganda, kunci jawaban di akhir.');
    const answer = await ask('[' + rules.join(' ') + ']\n' + text, mode, task);
    const sent = konZZyConversation[konZZyConversation.length - 2];
    if(sent) sent.content = text;
    return clean(answer);
  };

  async function share(text){
    try{
      if(navigator.share) return await navigator.share({text});
      await navigator.clipboard.writeText(text); toast('Disalin, tinggal tempel');
    }catch(e){ if(e.name !== 'AbortError') toast('Tidak bisa dibagikan di sini'); }
  }
  const plain = b => { const c = b.cloneNode(true); c.querySelectorAll('.kp-act,.kp-say,.kp-bar').forEach(x => x.remove()); c.querySelectorAll('br').forEach(x => x.replaceWith('\n')); return c.textContent.trim(); };
  const button = (label, fn) => { const b = document.createElement('button'); b.textContent = label; b.className = 'kp-say'; b.style.marginRight = '14px'; b.onclick = () => fn(b); return b; };

  let ocr;
  async function readText(src, btn){
    btn.textContent = 'Membaca…';
    try{
      ocr = ocr || new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js'; s.onload = ok; s.onerror = () => { ocr = null; no(); }; document.head.appendChild(s); });
      await ocr;
      const {data} = await Tesseract.recognize(src, 'ind+eng');
      if(!data.text.trim()) throw 0;
      $('chatInput').value = 'Jawab atau jelaskan isi foto ini: ' + data.text.replace(/\s+/g, ' ').trim();
      $('chatInput').focus(); toast('Cek teksnya, lalu tekan Kirim');
    }catch(e){ toast('Teks di foto tidak terbaca'); }
    btn.textContent = '🔍 Baca teks';
  }

  function decorate(){
    box.querySelectorAll('.bubble.bot:not(.thinking):not([data-act])').forEach(b => {
      const photo = b.querySelector('.kp-chips');
      if(photo){ b.dataset.act = 1; photo.prepend(button('🔍 Baca teks', x => readText(b.querySelector('img').src, x))); return; }
      if(!plain(b) || b.textContent.startsWith('Sedang membuat')) return;
      b.dataset.act = 1;
      const row = document.createElement('div'); row.className = 'kp-act';
      const vote = (me, other) => { me.style.background = me.style.background ? '' : '#4a4a4a'; other.style.background = ''; };
      const up = button('👍', () => vote(up, down)), down = button('👎', () => vote(down, up));
      row.append(button('📋 Salin', async () => { try{ await navigator.clipboard.writeText(plain(b)); toast('Disalin'); }catch(e){ toast('Gagal menyalin'); } }), up, down, button('↗ Bagikan', () => share(plain(b))));
      b.appendChild(row);
    });
  }
  new MutationObserver(decorate).observe(box, {childList:true, subtree:true});
  decorate();
  const all = button('↗ Bagikan chat', () => share([...box.querySelectorAll('.bubble:not(.thinking)')].map(b => (b.classList.contains('me') ? 'Aku: ' : 'KONZZY: ') + plain(b)).join('\n\n')));
  tools.appendChild(all);

  const key = () => 'kp_pp_' + currentUser;
  const paint = () => {
    let url; try{ url = localStorage.getItem(key()); }catch(e){}
    ['sideAvatar','topAvatar','profileAvatar'].forEach(id => { const a = $(id); if(!a) return; a.style.backgroundImage = url ? 'url(' + url + ')' : ''; a.style.backgroundSize = 'cover'; a.style.color = url ? 'transparent' : ''; });
  };
  const file = document.createElement('input'); file.type = 'file'; file.accept = 'image/*'; file.hidden = true;
  const change = document.createElement('button'); change.className = 'secondary'; change.textContent = '🖼️ Ganti foto profil'; change.onclick = () => file.click();
  $('profileAvatar').parentElement.after(change, file);
  file.onchange = () => {
    const img = new Image(), url = URL.createObjectURL(file.files[0]);
    img.onload = () => {
      const c = document.createElement('canvas'), side = Math.min(img.width, img.height); c.width = c.height = 192;
      c.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 192, 192);
      try{ localStorage.setItem(key(), c.toDataURL('image/jpeg', .85)); paint(); }catch(e){ toast('Foto gagal disimpan'); }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };
  const start = window.startApp;
  window.startApp = () => { start(); paint(); setTimeout(paint, 1700); };
})();

(() => {
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for(let n; (n = walk.nextNode());){
    if(/demo/i.test(n.textContent) && !n.parentElement.closest('script,#chatBox'))
      n.textContent = n.textContent.replace(/KONZZY PRIME Demo User/i, 'Akun KONZZY PRIME').replace(/\s*\bdemo\b/gi, '');
  }
})();

(() => {
  window.startCamera = async () => {
    const media = navigator.mediaDevices, view = $('cameraView');
    if(!media || !media.getUserMedia) return toast('Kamera tidak didukung di sini, buka lewat Chrome');
    stopCamera();
    const video = {facingMode:'environment'};
    try{
      try{ cameraStream = await media.getUserMedia({video, audio:true}); }
      catch(e){ cameraStream = await media.getUserMedia({video}); }
      view.srcObject = cameraStream; await view.play(); toast('Kamera aktif');
    }catch(e){
      $('mediaOutput').textContent = 'Kamera gagal (' + e.name + '). Izinkan Kamera di Pengaturan HP > Aplikasi > KONZZY PRIME atau Chrome, dan pakai jendela penuh, bukan melayang.';
    }
  };
  const out = $('amPresetOutput');
  if(out && !$('amPresetFile')){
    const file = document.createElement('input'); file.type = 'file'; file.id = 'amPresetFile'; file.className = 'field';
    file.onchange = () => checkAlightPreset();
    out.before(file);
  }
  const start = window.startApp;
  window.startApp = () => { start(); skipDashboardTransition(); };
  const css = document.createElement('style'); css.textContent = '#dashboardTransition{display:none!important}'; document.head.appendChild(css);
})();
