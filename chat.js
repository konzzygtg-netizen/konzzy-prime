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
    let s = esc(String(text)).replace(/```\w*\n?([\s\S]*?)```/g, (m, c) => '\u0000' + (code.push('<pre>' + c + '</pre>') - 1) + '\u0000');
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
  window.sendChat = () => {
    const q = input.value.trim();
    const m = q.match(/^(?:\/gambar|(?:tolong )?(?:buat|buatkan|bikin|bikinkan) (?:saya |aku )?gambar)\s+(.+)/i);
    if(!m) return send();
    input.value = ''; appendBubble(q, 'me');
    const b = document.createElement('div'), img = new Image();
    b.className = 'bubble bot'; b.textContent = 'Sedang membuat gambar…';
    img.alt = m[1];
    img.onload = () => { b.textContent = ''; b.appendChild(img); down(); };
    img.onerror = () => b.textContent = 'Gambar gagal dibuat. Tunggu 15 detik lalu coba lagi.';
    img.src = 'https://image.pollinations.ai/prompt/' + encodeURIComponent(m[1]) + '?width=768&height=768&safe=true&seed=' + Date.now() % 1e6;
    box.appendChild(b); down();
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
})();
