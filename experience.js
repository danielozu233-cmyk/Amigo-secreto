// Letters stay anonymous. Identity is displayed only in a voluntary final reveal.
export const FINAL_DATE = '2026-12-11T00:00:00-06:00';
export const ORGANIZER_CODE = '460206';
export const isFinalDay = (now = Date.now()) => now >= Date.parse(FINAL_DATE);
export const finaleReleased = records => Boolean(records.find(record => String(record.accessCode) === ORGANIZER_CODE)?.finaleReleasedAt);
export const letterKey = letter => letter.id || `legacy:${letter.createdAt || ''}:${letter.fromId || ''}:${letter.text || ''}`;
export function unreadLetters(record) {
  const read = new Set(record?.readLetterIds || []);
  return (record?.messages || []).filter(letter => !read.has(letterKey(letter)));
}
export function receivedReveals(records, myId, now = Date.now()) {
  return myId && isFinalDay(now) && finaleReleased(records) ? records.filter(record => record.id !== myId && record.finalReveal?.toId === myId) : [];
}

export function createExperience(api) {
  const { $, getMine, getRecords, fullName, escapeHtml, envelopeMarkup, colors, days, ratings } = api;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const revealed = new Set();
  let reading = false;
  let publishing = false;
  let finalSignature = '';
  let memoryCanvas = null;
  let memorySignature = '';
  let renderingMemory = false;
  let returnFocus = null;
  let releaseSeen = false;
  let releasing = false;

  $('finaleButton').addEventListener('click', openFinale);
  $('finaleClose').addEventListener('click', closeFinale);
  $('finaleBackdrop').addEventListener('click', event => { if (event.target === $('finaleBackdrop')) closeFinale(); });
  $('revealForm').addEventListener('submit', publish);
  $('releaseFinale').addEventListener('click', release);
  $('memoryPreviewButton').addEventListener('click', previewMemory);
  $('memoryDownload').addEventListener('click', downloadMemory);
  $('receivedReveals').addEventListener('click', event => {
    const button = event.target.closest('[data-discover]');
    if (!button) return;
    const record = receivedReveals(getRecords(), getMine()?.id).find(item => item.id === button.dataset.discover);
    if (!record) return;
    revealed.add(record.id);
    const card = button.closest('.reveal-surprise');
    card.classList.add('is-discovered');
    button.hidden = true;
    const content = card.querySelector('.reveal-person');
    content.hidden = false;
    content.innerHTML = `<div class="reveal-sun" aria-hidden="true">✦</div><span class="finale-kicker">TU AMIGO SECRETO ERA</span><h3>${escapeHtml(record.finalReveal.fromName || fullName(record))}</h3><p>${escapeHtml(record.finalReveal.dedication || '¡Con mucho cariño!')}</p>`;
    content.focus();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !$('finaleBackdrop').hidden) { event.stopImmediatePropagation(); closeFinale(); }
    if (event.key !== 'Tab') return;
    const dialog = [...document.querySelectorAll('[role="dialog"]')].reverse().find(item => item.getClientRects().length);
    if (!dialog) return;
    const focusable = [...dialog.querySelectorAll('button, input, textarea, select, a[href], [tabindex="0"]')].filter(item => !item.disabled && item.getClientRects().length);
    const first = focusable[0], last = focusable.at(-1);
    if (!first) { event.preventDefault(); dialog.focus(); return; }
    if (event.shiftKey && (document.activeElement === first || !focusable.includes(document.activeElement))) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) { event.preventDefault(); first.focus(); }
  }, true);

  // Tilt the card independently of the envelope's chosen idle animation.
  $('envelopeGrid').addEventListener('pointermove', event => {
    if (reduced.matches || event.pointerType !== 'mouse') return;
    const card = event.target.closest('.envelope-card');
    if (!card) return;
    const rect = card.getBoundingClientRect();
    card.style.setProperty('--tilt-x', `${-((event.clientY - rect.top) / rect.height - .5) * 7}deg`);
    card.style.setProperty('--tilt-y', `${((event.clientX - rect.left) / rect.width - .5) * 9}deg`);
    card.style.setProperty('--light-x', `${(event.clientX - rect.left) / rect.width * 100}%`);
  });
  $('envelopeGrid').addEventListener('pointerout', event => {
    const card = event.target.closest('.envelope-card');
    if (card && !card.contains(event.relatedTarget)) { card.style.removeProperty('--tilt-x'); card.style.removeProperty('--tilt-y'); }
  });

  function decorateGallery() {
    const mine = getMine();
    const pending = unreadLetters(mine).length;
    for (const card of $('envelopeGrid').querySelectorAll('.envelope-card')) {
      const active = card.dataset.recordId === mine?.id && pending > 0;
      card.classList.toggle('has-mail', active);
      card.querySelector('.peek-letter')?.remove();
      card.querySelector('.mail-tag')?.remove();
      if (active) {
        card.querySelector('.card-envelope-wrap').insertAdjacentHTML('afterbegin', '<span class="peek-letter" aria-hidden="true"><i>♡</i><b></b><b></b></span>');
        const tag = document.createElement('span');
        tag.className = 'mail-tag';
        tag.textContent = `💌 ${pending} ${pending === 1 ? 'carta nueva' : 'cartas nuevas'}`;
        card.append(tag);
      }
    }
  }
  async function readInbox() {
    const ids = unreadLetters(getMine()).map(letterKey);
    if (reading || !ids.length) return;
    reading = true;
    try { await api.markRead(ids); }
    catch { $('inboxReadStatus').textContent = 'Puedes leer tus cartas. No pudimos actualizar el contador; vuelve a abrirlas para reintentar.'; }
    finally { reading = false; }
  }
  function animateDelivery() {
    const host = $('letterComposer');
    host.querySelector('.delivery-note')?.remove();
    const note = document.createElement('span');
    note.className = 'delivery-note'; note.setAttribute('aria-hidden', 'true'); note.textContent = '💌';
    host.append(note);
    setTimeout(() => note.remove(), reduced.matches ? 200 : 1800);
  }
  function openFinale() {
    returnFocus = document.activeElement;
    $('finaleBackdrop').hidden = false;
    document.body.style.overflow = 'hidden';
    refreshFinale();
    $('finaleDialog').focus();
  }
  function closeFinale() {
    $('finaleBackdrop').hidden = true;
    document.body.style.overflow = '';
    returnFocus?.focus();
  }
  function refresh() {
    decorateGallery();
    const nowReleased = isFinalDay() && finaleReleased(getRecords());
    if (nowReleased && !releaseSeen && getMine() && !reduced.matches) {
      const stage = $('finaleLaunch');
      stage.hidden = false;
      setTimeout(() => { stage.hidden = true; }, 2100);
    }
    releaseSeen = nowReleased;
    const incoming = receivedReveals(getRecords(), getMine()?.id);
    $('finaleButton').classList.toggle('has-reveal', incoming.length > 0);
    if (!$('finaleBackdrop').hidden) refreshFinale();
  }
  function refreshFinale() {
    const mine = getMine();
    if (!mine) return;
    const unlocked = isFinalDay() && finaleReleased(getRecords());
    $('finaleDate').textContent = unlocked ? 'EL GRAN FINAL YA ESTÁ AQUÍ' : 'VIERNES 11 DE DICIEMBRE';
    $('finaleStatus').textContent = unlocked ? '¡Ya puedes descubrir a tu amigo secreto!' : 'Prepara tu dedicatoria ahora. La sorpresa se abrirá cuando el organizador pulse Revelar el viernes.';
    const organizer = String(mine.accessCode) === ORGANIZER_CODE;
    $('organizerRelease').hidden = !organizer;
    $('releaseFinale').disabled = !organizer || !isFinalDay() || unlocked || releasing;
    $('releaseFinale').textContent = unlocked ? 'Revelación activada ✦' : releasing ? 'Abriendo la sorpresa…' : isFinalDay() ? 'Revelar para todos ✦' : 'Disponible el viernes 11';
    $('organizerHint').textContent = unlocked ? 'La sorpresa ya está disponible para todos.' : isFinalDay() ? 'Pulsa cuando estén entregando el regalo final.' : 'El botón se activará el viernes 11 de diciembre.';
    const people = getRecords().filter(record => record.id !== mine.id);
    const select = $('revealRecipient');
    const selected = select.value;
    const optionSignature = JSON.stringify(people.map(record => [record.id, fullName(record)]));
    if (select.dataset.options !== optionSignature) {
      select.innerHTML = '<option value="">Elige su sobre</option>' + people.map(record => `<option value="${escapeHtml(record.id)}">${escapeHtml(fullName(record))}</option>`).join('');
      select.value = selected; select.dataset.options = optionSignature;
    }
    $('revealForm').hidden = unlocked;
    $('revealSent').hidden = !mine.finalReveal;
    if (mine.finalReveal) {
      const recipient = people.find(record => record.id === mine.finalReveal.toId);
      $('revealSent').textContent = unlocked ? '✦ Tu dedicatoria ya es visible para esa persona.' : `✦ Dedicatoria guardada${recipient ? ` para ${fullName(recipient)}` : ''}. Puedes editarla hasta que se active la revelación.`;
      if (select.dataset.draftFor !== mine.finalReveal.toId) {
        select.value = mine.finalReveal.toId;
        $('finalDedication').value = mine.finalReveal.dedication || '';
        select.dataset.draftFor = mine.finalReveal.toId;
      }
    }
    $('publishReveal').disabled = unlocked || publishing || people.length === 0;
    $('publishReveal').textContent = publishing ? 'Guardando dedicatoria…' : mine.finalReveal ? 'Actualizar dedicatoria ✦' : 'Guardar dedicatoria ✦';
    const incoming = receivedReveals(getRecords(), mine.id);
    const signature = JSON.stringify(incoming.map(record => [record.id, record.finalReveal]));
    if (signature !== finalSignature) {
      finalSignature = signature;
      $('receivedReveals').innerHTML = incoming.map(record => {
        const visible = revealed.has(record.id);
        return `<article class="reveal-surprise ${visible ? 'is-discovered' : ''}"><button type="button" data-discover="${escapeHtml(record.id)}" ${visible ? 'hidden' : ''}><span class="secret-seal" aria-hidden="true">✦</span><strong>Tu amigo secreto se reveló</strong><span>Toca para descubrir quién fue</span></button><div class="reveal-person" tabindex="-1" ${visible ? '' : 'hidden'}>${visible ? `<div class="reveal-sun" aria-hidden="true">✦</div><span class="finale-kicker">TU AMIGO SECRETO ERA</span><h3>${escapeHtml(record.finalReveal.fromName || fullName(record))}</h3><p>${escapeHtml(record.finalReveal.dedication || '¡Con mucho cariño!')}</p>` : ''}</div></article>`;
      }).join('');
    }
    const currentMemory = JSON.stringify([mine, incoming.map(record => record.finalReveal)]);
    if (memoryCanvas && memorySignature !== currentMemory) {
      memoryCanvas = null; $('memoryPreview').replaceChildren(); $('memoryDownload').hidden = true;
      $('memoryPreviewButton').textContent = 'Actualizar mi recuerdo';
    }
  }
  async function publish(event) {
    event.preventDefault();
    if (publishing) return;
    if (isFinalDay() && finaleReleased(getRecords())) { $('revealStatus').textContent = 'La revelación ya comenzó.'; return; }
    const toId = $('revealRecipient').value;
    const dedication = $('finalDedication').value.trim();
    if (!toId) { $('revealStatus').textContent = 'Elige a la persona a quien le regalaste.'; $('revealRecipient').focus(); return; }
    if (!dedication) { $('revealStatus').textContent = 'Escribe una dedicatoria para acompañar la sorpresa.'; $('finalDedication').focus(); return; }
    publishing = true; refreshFinale(); $('revealStatus').textContent = 'Guardando dedicatoria…';
    try {
      await api.publishReveal(toId, dedication);
      $('revealStatus').textContent = '¡Guardada! Aparecerá cuando el organizador active la revelación.';
      $('finaleEmblem').classList.remove('reveal-sent'); void $('finaleEmblem').offsetWidth; $('finaleEmblem').classList.add('reveal-sent');
    } catch (error) { $('revealStatus').textContent = error?.message?.includes('revelación ya comenzó') ? error.message : 'No se pudo guardar la dedicatoria. Revisa tu conexión y vuelve a intentar.'; }
    finally { publishing = false; refreshFinale(); }
  }
  async function release() {
    if (releasing || !isFinalDay() || finaleReleased(getRecords()) || String(getMine()?.accessCode) !== ORGANIZER_CODE) return;
    releasing = true; refreshFinale(); $('organizerStatus').textContent = 'Abriendo la sorpresa…';
    try { await api.releaseFinale(); $('organizerStatus').textContent = '¡Revelación activada para todos!'; }
    catch (error) { $('organizerStatus').textContent = error?.message || 'No se pudo activar. Revisa tu conexión e inténtalo de nuevo.'; }
    finally { releasing = false; refreshFinale(); }
  }

  async function previewMemory() {
    if (renderingMemory || !getMine()) return;
    renderingMemory = true; $('memoryPreviewButton').disabled = true; $('memoryStatus').textContent = 'Preparando tu tarjeta…';
    try {
      await document.fonts.ready;
      const mine = getMine();
      const incoming = receivedReveals(getRecords(), mine.id).map(record => record.finalReveal);
      memorySignature = JSON.stringify([mine, incoming]);
      memoryCanvas = drawMemory(mine, incoming, { colors, days, ratings, fullName });
      memoryCanvas.setAttribute('aria-label', 'Recuerdo de Amigo Secreto con tu sobre y las valoraciones de la semana');
      memoryCanvas.setAttribute('role', 'img');
      $('memoryPreview').replaceChildren(memoryCanvas);
      $('memoryDownload').hidden = false;
      $('memoryPreviewButton').textContent = 'Actualizar mi recuerdo';
      $('memoryStatus').textContent = 'Tu tarjeta está lista para descargar.';
    } catch { $('memoryStatus').textContent = 'No pudimos crear la tarjeta. Inténtalo de nuevo.'; }
    finally { renderingMemory = false; $('memoryPreviewButton').disabled = false; }
  }
  function downloadMemory() {
    if (!memoryCanvas) return;
    memoryCanvas.toBlob(blob => {
      if (!blob) { $('memoryStatus').textContent = 'No se pudo descargar. Vuelve a intentarlo.'; return; }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a'); link.href = url; link.download = 'Mi-recuerdo-Amigo-Secreto-2026.png';
      document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000);
      $('memoryStatus').textContent = 'Imagen lista. Revisa tus descargas.';
    }, 'image/png');
  }
  return { refresh, decorateGallery, readInbox, animateDelivery };
}

// Native canvas keeps the downloadable memory independent of external image services.
export function drawMemory(record, reveals, { colors, days, ratings, fullName }) {
  const canvas = document.createElement('canvas');
  const c = canvas.getContext('2d');
  const width = 1080;
  const palette = colors.find(item => item.value === record.color) || colors[0];
  const wrap = (text, maxWidth, font) => {
    c.font = font;
    const lines = [];
    for (const paragraph of String(text || '').split('\n')) {
      let line = '';
      for (const word of paragraph.split(/\s+/)) {
        if (c.measureText(`${line} ${word}`.trim()).width <= maxWidth) { line = `${line} ${word}`.trim(); continue; }
        if (line) lines.push(line);
        line = '';
        for (const char of word) {
          if (c.measureText(line + char).width > maxWidth && line) { lines.push(line); line = ''; }
          line += char;
        }
      }
      lines.push(line);
    }
    return lines;
  };
  const rows = days.map(day => {
    const feedback = record.feedback?.[day.key];
    return { day, rating: ratings.find(item => item.value === feedback?.rating), lines: wrap(feedback?.comment || '', 770, '26px "DM Sans", sans-serif') };
  });
  const notes = reveals.map(reveal => ({ name: wrap(reveal.fromName, 770, 'bold 32px "DM Sans", sans-serif'), lines: wrap(reveal.dedication, 770, '28px "DM Sans", sans-serif') }));
  const rowHeight = row => 104 + (row.lines.some(Boolean) ? row.lines.length * 36 + 12 : 0);
  const noteHeight = note => 85 + note.name.length * 40 + note.lines.length * 39;
  canvas.width = width; canvas.height = 900 + rows.reduce((sum, row) => sum + rowHeight(row), 0) + notes.reduce((sum, note) => sum + noteHeight(note), 0) + 140;
  const h = canvas.height;
  const gradient = c.createLinearGradient(0, 0, width, h); gradient.addColorStop(0, '#301b46'); gradient.addColorStop(.5, '#1a102d'); gradient.addColorStop(1, '#4b264c');
  c.fillStyle = gradient; c.fillRect(0, 0, width, h);
  for (let i = 0; i < 65; i++) { c.fillStyle = i % 2 ? '#f5c6a780' : '#ddadcf60'; c.beginPath(); c.arc((i * 137 + 35) % width, (i * 227 + 63) % h, i % 3 + 1, 0, Math.PI * 2); c.fill(); }
  const box = (x, y, w, height, radius, fill) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, height, radius); c.fill(); };
  c.strokeStyle = '#f0c79b66'; c.lineWidth = 2; c.strokeRect(35, 35, width - 70, h - 70);
  const text = (value, x, y, font, color = '#fff6ee', align = 'left') => { c.font = font; c.fillStyle = color; c.textAlign = align; c.fillText(value, x, y); };
  text('AMIGO SECRETO · 2026', 540, 123, '600 25px "DM Sans", sans-serif', '#f4c394', 'center');
  text('Mi semana de regalos', 540, 212, '600 64px Fraunces, Georgia, serif', '#fff6ee', 'center');
  text('7 — 11 DE DICIEMBRE', 540, 264, '22px "DM Sans", sans-serif', '#d7b3d1', 'center');
  c.save(); c.translate(540, 487); c.rotate(-.055);
  box(-280, -155, 560, 350, 16, palette.base);
  const triangle = (points, color) => { c.beginPath(); points.forEach(([x, y], index) => index ? c.lineTo(x,y) : c.moveTo(x,y)); c.closePath(); c.fillStyle = color; c.fill(); };
  triangle([[-280,195],[0,-15],[280,195]], palette.dark);
  triangle([[-280,-155],[0,40],[280,-155]], palette.light);
  if (record.pattern !== 'plain') {
    c.save(); c.beginPath(); c.roundRect(-280,-155,560,350,16); c.clip(); c.globalAlpha = .35;
    if (record.pattern === 'stripes') { c.strokeStyle = '#fff9ee'; c.lineWidth = 10; for(let x=-600;x<600;x+=38){c.beginPath();c.moveTo(x,-155);c.lineTo(x+350,195);c.stroke();} }
    else for(let i=0;i<32;i++){text(record.pattern === 'hearts' ? '♡' : record.pattern === 'confetti' ? '·' : '✦', (i*97)%520-260, (i*63)%320-130, '24px Georgia', '#fff9ee', 'center');}
    c.restore();
  }
  if (record.finish && record.finish !== 'matte') { const shine = c.createLinearGradient(-280,0,280,0); shine.addColorStop(0,'#ffffff00'); shine.addColorStop(.45,record.finish === 'gold' ? '#ffe1a380' : '#ffffff70'); shine.addColorStop(.62,'#ffffff00'); box(-280,-155,560,350,16,shine); }
  c.beginPath(); c.arc(0,12,51,0,Math.PI*2); c.fillStyle='#fff4e6'; c.fill();
  text(record.emoji || '💌', 0, 29, '49px "Segoe UI Emoji", sans-serif', '#40243d', 'center');
  const charm = {bow:'🎀',flower:'🌼',snow:'❄️',heart:'💗'}[record.charm];
  if(charm) text(charm,230,-97,'43px "Segoe UI Emoji", sans-serif','#40243d','center');
  box(-248,90,496,76,8,'#fff6e8');
  let nameSize=34; while(nameSize>14){c.font=`600 ${nameSize}px Fraunces, Georgia, serif`; if(c.measureText(fullName(record)).width<=470)break; nameSize--;}
  text(fullName(record),0,139,`600 ${nameSize}px Fraunces, Georgia, serif`,'#493044','center'); c.restore();
  text('ASÍ VIVÍ CADA REGALO',540,785,'600 25px "DM Sans", sans-serif','#f4c394','center');
  let y=835;
  for(const row of rows){
    const height=rowHeight(row); box(95,y,890,height-14,18,'#fff6ed');
    text(row.day.label,125,y+43,'600 29px "DM Sans", sans-serif','#55354e');
    text(row.rating ? `${row.rating.emoji} ${row.rating.label}` : 'Sin valorar',950,y+43,'26px "DM Sans", sans-serif','#9a526f','right');
    row.lines.forEach((line,index)=>text(line,125,y+87+index*36,'26px "DM Sans", sans-serif','#67505e'));
    y+=height;
  }
  for(const note of notes){
    const height=noteHeight(note); box(95,y+16,890,height-8,18,'#f4d7da');
    text('DE TU AMIGO SECRETO',125,y+58,'600 21px "DM Sans", sans-serif','#90536f');
    let lineY=y+103; note.name.forEach(line=>{text(line,125,lineY,'bold 32px "DM Sans", sans-serif','#482a44');lineY+=40;});
    note.lines.forEach(line=>{text(line,125,lineY+8,'28px "DM Sans", sans-serif','#67505e');lineY+=39;});
    y+=height;
  }
  text('Creado por NOZUNA en el 2026 para el Amigo Secreto',540,h-76,'18px "DM Sans", sans-serif','#c6a6bf','center');
  return canvas;
}
