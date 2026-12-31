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
  window.sendChat = async () => {
    const q = input.value.trim();
    const m = q.match(/^(?:\/gambar|(?:tolong )?(?:buat|buatkan|bikin|bikinkan) (?:saya |aku )?gambar)\s+(.+)/i);
    if(!m) return send();
    input.value = ''; appendBubble(q, 'me');
    const b = document.createElement('div'), img = new Image();
    b.className = 'bubble bot'; b.textContent = 'Sedang membuat gambar…';
    img.alt = m[1];
    img.onload = () => { b.textContent = ''; b.appendChild(img); down(); };
    img.onerror = () => b.textContent = 'Gambar gagal dibuat. Tunggu 15 detik lalu coba lagi.';
    box.appendChild(b); down();
    let prompt = m[1];
    try{
      const r = await fetch('https://api.mymemory.translated.net/get?langpair=id|en&q=' + encodeURIComponent(prompt.slice(0,450)));
      const j = await r.json();
      if(j.responseStatus == 200) prompt = j.responseData.translatedText;
    }catch(e){}
    konZZyConversation.push({role:'user',content:q},{role:'assistant',content:'(Aku menampilkan gambar buatan AI dengan deskripsi: ' + m[1] + ')'});
    img.src = 'https://image.pollinations.ai/prompt/' + encodeURIComponent(prompt + ', highly detailed') + '?width=768&height=768&model=flux&safe=true&seed=' + Date.now() % 1e6;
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
