import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js';
import { getAnalytics, isSupported as analyticsSupported } from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-analytics.js';
import { getFirestore, collection, doc, getDoc, getDocs, query, where, onSnapshot, setDoc, updateDoc, arrayUnion, serverTimestamp, runTransaction } from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js';
import { createExperience, unreadLetters } from './experience.js?v=15';

// Configuración proporcionada para esta actividad. Firestore usa la colección "participants".
const firebaseConfig = {
  apiKey: 'AIzaSyCkwag-1vz963_ZMQSL32wmJFuEybNr860',
  authDomain: 'amigo-secreto-53da5.firebaseapp.com',
  projectId: 'amigo-secreto-53da5',
  storageBucket: 'amigo-secreto-53da5.firebasestorage.app',
  messagingSenderId: '127768502654',
  appId: '1:127768502654:web:e2ec31ff3a22f22edd932f',
  measurementId: 'G-3YM5HZR0N8'
};
const app = initializeApp(firebaseConfig);
analyticsSupported().then(supported => { if (supported) getAnalytics(app); }).catch(() => {});
const db = getFirestore(app);
const participants = collection(db, 'participants');
const storageKey = 'el-club-del-sobre:participant-id';

const $ = id => document.getElementById(id);
const colors = [
  { label: 'Rosa algodón', value: 'pink', base: '#ee8e9f', light: '#ffc4c3', dark: '#d77c92' },
  { label: 'Durazno', value: 'peach', base: '#f3aa81', light: '#ffd6b0', dark: '#e58b72' },
  { label: 'Lavanda', value: 'lavender', base: '#ad97d8', light: '#d4c6ee', dark: '#927dbb' },
  { label: 'Cielo', value: 'blue', base: '#87b9d9', light: '#bfe0ec', dark: '#6b9fc6' },
  { label: 'Menta', value: 'mint', base: '#86c5ad', light: '#bde5cf', dark: '#70ae9b' },
  { label: 'Frambuesa', value: 'berry', base: '#c67198', light: '#e9a5c0', dark: '#a95384' },
  { label: 'Noche azul', value: 'midnight', base: '#51668e', light: '#9aadd1', dark: '#405479' },
  { label: 'Rojo cereza', value: 'cherry', base: '#d56d71', light: '#f5a2a0', dark: '#b55062' },
  { label: 'Verde bosque', value: 'forest', base: '#689587', light: '#a4c7b8', dark: '#4b766c' },
  { label: 'Amarillo miel', value: 'honey', base: '#e9bf68', light: '#f7dc9e', dark: '#cba456' }
];
const emojis = ['💌','🌟','🎄','🎁','🍪','🎧','☕','🦋','🌙','💖','🎮','🐱'];
const patterns = [
  { value: 'plain', label: 'Clásico' },
  { value: 'stars', label: 'Estrellas ✦' },
  { value: 'confetti', label: 'Confeti ✳' },
  { value: 'hearts', label: 'Corazones ♡' },
  { value: 'stripes', label: 'Rayas ≋' },
  { value: 'constellation', label: 'Cielo ✧' }
];
const finishes = [
  { value: 'matte', label: 'Mate' },
  { value: 'gold', label: 'Oro ✨' },
  { value: 'pearl', label: 'Nácar ◌' },
  { value: 'shine', label: 'Brillo ✦' }
];
const charms = [
  { value: 'none', label: 'Sin adorno', emoji: '' },
  { value: 'bow', label: 'Lazo', emoji: '🎀' },
  { value: 'flower', label: 'Flor', emoji: '🌼' },
  { value: 'snow', label: 'Copito', emoji: '❄️' },
  { value: 'heart', label: 'Corazón', emoji: '💗' }
];
const motions = [
  { value: 'still', label: 'Quieto', icon: '—' },
  { value: 'float', label: 'Flotar', icon: '✦' },
  { value: 'sway', label: 'Vaivén', icon: '≈' },
  { value: 'wiggle', label: 'Sacudida', icon: '✳' },
  { value: 'spin', label: 'Giro', icon: '↻' },
  { value: 'bounce', label: 'Saltito', icon: '↟' }
];
const days = [
  { key: 'monday', label: 'Lunes', mobile: 'Lun.', short: 'L', icon: '🍬', date: '2026-12-07' },
  { key: 'tuesday', label: 'Martes', mobile: 'Mar.', short: 'M', icon: '☕', date: '2026-12-08' },
  { key: 'wednesday', label: 'Miércoles', mobile: 'Mié.', short: 'X', icon: '🎈', date: '2026-12-09' },
  { key: 'thursday', label: 'Jueves', mobile: 'Jue.', short: 'J', icon: '🌟', date: '2026-12-10' },
  { key: 'friday', label: 'Viernes · final', mobile: 'Vie. final', short: 'V', icon: '🎁', date: '2026-12-11' }
];
const ratings = [
  { value: 1, emoji: '😕', label: 'Muy poco' },
  { value: 2, emoji: '🙂', label: 'Poco' },
  { value: 3, emoji: '😊', label: 'Bien' },
  { value: 4, emoji: '🥰', label: 'Mucho' },
  { value: 5, emoji: '😍', label: '¡Muchísimo!' }
];
let style = { color: 'pink', emoji: '💌', pattern: 'stars', finish: 'gold', charm: 'none', motion: 'float' };
let myId = localStorage.getItem(storageKey);
let myCode = null;
let codePromise = null;
let records = [];
let unsubscribe = null;
let modalReturnFocus = null;
let openRecordId = null;
let openingTimer = null;
let publicNotesRecordId = null;
let publicNotesReturnFocus = null;
let activeDay = 'monday';
let selectedRating = 0;
let weekPanelOpen = false;
const feedbackDrafts = {};
const organizerCode = '460206';
const experience = createExperience({ $, getMine: getMyRecord, getRecords: () => records, fullName, escapeHtml, envelopeMarkup, colors, days, ratings,
  markRead: ids => updateDoc(doc(db, 'participants', myId), { readLetterIds: arrayUnion(...ids) }),
  publishReveal: async (toId, dedication) => {
    const senderId = myId;
    await runTransaction(db, async transaction => {
      const senderRef = doc(db, 'participants', senderId);
      const recipientRef = doc(db, 'participants', toId);
      const organizer = records.find(item => String(item.accessCode) === organizerCode);
      const organizerRef = organizer ? doc(db, 'participants', organizer.id) : null;
      const sender = await transaction.get(senderRef);
      const recipient = await transaction.get(recipientRef);
      const organizerSaved = organizerRef ? await transaction.get(organizerRef) : null;
      if (!sender.exists() || !recipient.exists() || senderId === toId) throw new Error('Elige el sobre de la persona a quien le regalaste.');
      if (organizerSaved?.data()?.finaleReleasedAt) throw new Error('La revelación ya comenzó; no se puede cambiar la dedicatoria.');
      transaction.update(senderRef, { finalReveal: { toId, fromName: fullName(sender.data()), dedication, createdAt: new Date().toISOString() } });
    });
  },
  releaseFinale: async () => {
    if (!dayIsUnlocked(days[4])) throw new Error('La revelación se habilita el viernes 11 de diciembre.');
    const organizer = records.find(item => String(item.accessCode) === organizerCode);
    if (!organizer || organizer.id !== myId) throw new Error('Este control corresponde al sobre organizador.');
    await runTransaction(db, async transaction => {
      const reference = doc(db, 'participants', myId);
      const saved = await transaction.get(reference);
      if (!saved.exists() || String(saved.data().accessCode) !== organizerCode) throw new Error('No encontramos el sobre organizador.');
      if (saved.data().finaleReleasedAt) return;
      transaction.update(reference, { finaleReleasedAt: serverTimestamp() });
    });
  }
});

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}
function fullName(record) { return [record.firstName, record.lastName].filter(Boolean).join(' '); }
function envelopeMarkup(record, withName = true) {
  const palette = colors.find(item => item.value === record.color) || colors[0];
  const pattern = patterns.some(item => item.value === record.pattern) ? record.pattern : 'plain';
  const emoji = emojis.includes(record.emoji) ? record.emoji : '💌';
  const finish = finishes.some(item => item.value === record.finish) ? record.finish : 'matte';
  const charm = charms.find(item => item.value === record.charm) || charms[0];
  const motion = motions.some(item => item.value === record.motion) ? record.motion : 'float';
  return `<div class="envelope pattern-${pattern} finish-${finish} motion-${motion}" style="--envelope-color:${palette.base};--envelope-light:${palette.light};--envelope-dark:${palette.dark}"><span class="envelope-fold"></span><span class="envelope-side"></span><span class="envelope-side right"></span><span class="envelope-texture"></span><span class="foil-sheen"></span><span class="seal" aria-hidden="true">${emoji}</span>${charm.emoji ? `<span class="corner-charm" aria-hidden="true">${charm.emoji}</span>` : ''}${withName ? `<span class="address-tag">${escapeHtml(fullName(record) || 'Tu nombre aquí')}</span>` : ''}</div>`;
}
function renderChoices() {
  $('colorOptions').innerHTML = colors.map(item => `<button class="color-choice ${style.color === item.value ? 'active' : ''}" type="button" data-color="${item.value}" style="--swatch:${item.base}" aria-label="${item.label}" aria-pressed="${style.color === item.value}"></button>`).join('');
  $('emojiOptions').innerHTML = emojis.map(item => `<button class="emoji-choice ${style.emoji === item ? 'active' : ''}" type="button" data-emoji="${item}" aria-label="Sello ${item}" aria-pressed="${style.emoji === item}">${item}</button>`).join('');
  $('patternOptions').innerHTML = patterns.map(item => `<button class="pattern-choice ${style.pattern === item.value ? 'active' : ''}" type="button" data-pattern="${item.value}" aria-pressed="${style.pattern === item.value}">${item.label}</button>`).join('');
  $('finishOptions').innerHTML = finishes.map(item => `<button class="finish-choice ${style.finish === item.value ? 'active' : ''}" type="button" data-finish="${item.value}" aria-pressed="${style.finish === item.value}">${item.label}</button>`).join('');
  $('charmOptions').innerHTML = charms.map(item => `<button class="charm-choice ${style.charm === item.value ? 'active' : ''}" type="button" data-charm="${item.value}" aria-label="${item.label}" aria-pressed="${style.charm === item.value}">${item.emoji || '—'}</button>`).join('');
  $('motionOptions').innerHTML = motions.map(item => `<button class="motion-choice ${style.motion === item.value ? 'active' : ''}" type="button" data-motion="${item.value}" aria-pressed="${style.motion === item.value}"><span aria-hidden="true">${item.icon}</span>${item.label}</button>`).join('');
  renderPreview();
}
function renderPreview() {
  $('previewEnvelope').innerHTML = envelopeMarkup({ firstName: $('firstName').value.trim(), lastName: $('lastName').value.trim(), ...style });
}
function todayInGuatemala() {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Guatemala', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const date = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return `${date.year}-${date.month}-${date.day}`;
}
function dayIsUnlocked(day) { return todayInGuatemala() >= day.date; }
function dayAvailability(day) {
  const date = new Date(`${day.date}T12:00:00Z`);
  return `Disponible desde el ${new Intl.DateTimeFormat('es-GT', { timeZone: 'America/Guatemala', weekday: 'long', day: 'numeric', month: 'long' }).format(date)}`;
}
function syncWeekPanelVisibility() {
  const available = Boolean(myId) && !$('galleryView').hidden;
  const open = available && weekPanelOpen;
  $('weekToggleButton').hidden = !available;
  $('weekToggleButton').setAttribute('aria-expanded', String(open));
  $('weekToggleButton').classList.toggle('active', open);
  $('weekBackdrop').hidden = !open;
  document.body.style.overflow = open || !$('modalBackdrop').hidden || !$('accessBackdrop').hidden || !$('letterBackdrop').hidden || !$('publicNotesBackdrop').hidden || !$('finaleBackdrop').hidden ? 'hidden' : '';
}
function closeWeekPanel() {
  if (!weekPanelOpen) return;
  weekPanelOpen = false;
  syncWeekPanelVisibility();
  $('weekToggleButton').focus();
}
function showView(name) {
  if (name === 'registration') weekPanelOpen = false;
  $('registrationView').hidden = name !== 'registration';
  $('galleryView').hidden = name !== 'gallery';
  $('editButton').hidden = !myId || name === 'registration';
  $('inboxButton').hidden = !myId || name !== 'gallery';
  $('finaleButton').hidden = !myId || name !== 'gallery';
  $('accessButton').querySelector('.nav-label').textContent = myId ? 'Mi código' : 'Ingresar con código';
  syncWeekPanelVisibility();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function showError(message) { $('formError').textContent = message; $('formError').hidden = !message; }
function connectionError() {
  $('connectionNotice').hidden = false;
  $('countLabel').textContent = 'No se pudieron cargar los sobres';
  $('emptyState').hidden = true;
  $('envelopeGrid').replaceChildren();
}
function listenForEnvelopes() {
  if (unsubscribe) unsubscribe();
  $('connectionNotice').hidden = true;
  unsubscribe = onSnapshot(participants, snapshot => {
    records = snapshot.docs.map(item => ({ id: item.id, ...item.data() }));
    records.sort((a,b) => fullName(a).localeCompare(fullName(b), 'es'));
    const mine = records.find(item => item.id === myId);
    if (mine?.accessCode) myCode = String(mine.accessCode);
    renderInbox();
    $('connectionNotice').hidden = true;
    renderGallery();
    renderWeekPanel();
    experience.refresh();
    if (publicNotesRecordId) renderPublicNotes();
    if (openRecordId && !$('modalBackdrop').hidden) {
      const current = records.find(item => item.id === openRecordId);
      if (current) renderModalFeedback(current);
    }
  }, connectionError);
}
function dayStamps(record) {
  const complete = days.filter(day => record.feedback?.[day.key]?.rating).length;
  return `<div class="card-day-stamps" aria-label="${complete} de 5 días valorados">${days.map(day => `<span class="${record.feedback?.[day.key]?.rating ? 'stamped' : ''} ${day.key === 'friday' ? 'final-day' : ''}" title="${day.label}">${day.short}</span>`).join('')}</div>`;
}
function renderGallery() {
  $('countLabel').textContent = `${records.length} ${records.length === 1 ? 'sobre' : 'sobres'}`;
  $('emptyState').hidden = records.length !== 0;
  const grid = $('envelopeGrid');
  grid.replaceChildren();
  records.forEach((record, index) => {
    const tile = document.createElement('div');
    tile.className = 'envelope-tile';
    tile.style.animationDelay = `${Math.min(index * 55, 440)}ms`;
    const card = document.createElement('button');
    card.type = 'button';
    card.dataset.recordId = record.id;
    card.className = 'envelope-card';
    card.style.animationDelay = '0ms';
    card.setAttribute('aria-label', `Abrir sobre de ${fullName(record)}`);
    card.innerHTML = `<div class="card-envelope-wrap">${envelopeMarkup(record)}</div><div class="card-footer"><span>ABRIR SOBRE</span><span aria-hidden="true">✦</span></div>${dayStamps(record)}`;
    card.addEventListener('click', () => openEnvelope(record, card));
    tile.append(card);
    const noteCount = Array.isArray(record.messages) ? record.messages.length : 0;
    if (noteCount) {
      const notesButton = document.createElement('button');
      notesButton.type = 'button';
      notesButton.className = 'notes-peek-button';
      notesButton.setAttribute('aria-label', `Leer ${noteCount} ${noteCount === 1 ? 'nota' : 'notas'} de este sobre`);
      notesButton.innerHTML = `<span class="notes-peek-icon" aria-hidden="true">✉</span><span>Ver notas</span><span class="notes-peek-count">${noteCount}</span>`;
      notesButton.addEventListener('click', () => openPublicNotes(record.id, notesButton));
      tile.append(notesButton);
    }
    grid.append(tile);
  });
  experience.decorateGallery();
}
function renderPublicNotes() {
  const record = records.find(item => item.id === publicNotesRecordId);
  if (!record) { closePublicNotes(); return; }
  const letters = [...(Array.isArray(record.messages) ? record.messages : [])].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  $('publicNotesCount').textContent = `${letters.length} ${letters.length === 1 ? 'nota' : 'notas'}`;
  $('publicNotesList').innerHTML = letters.length ? letters.map((letter, index) => `<article class="public-note" style="--note-order:${Math.min(index, 8)}"><span class="public-note-mark" aria-hidden="true">✦</span><p>${escapeHtml(letter.text)}</p><time>${escapeHtml(letter.createdAt && Number.isFinite(Date.parse(letter.createdAt)) ? new Intl.DateTimeFormat('es-GT', { timeZone: 'America/Guatemala', dateStyle: 'medium' }).format(new Date(letter.createdAt)) : '')}</time></article>`).join('') : '<p class="letter-empty">Todavía no hay notas en este sobre.</p>';
}
function openPublicNotes(recordId, trigger) {
  publicNotesRecordId = recordId;
  publicNotesReturnFocus = trigger;
  renderPublicNotes();
  $('publicNotesBackdrop').hidden = false;
  document.body.style.overflow = 'hidden';
  $('publicNotesDialog').focus();
}
function closePublicNotes() {
  if ($('publicNotesBackdrop').hidden) return;
  $('publicNotesBackdrop').hidden = true;
  publicNotesRecordId = null;
  document.body.style.overflow = '';
  if (publicNotesReturnFocus?.isConnected) publicNotesReturnFocus.focus();
  else $('envelopeGrid').querySelector('.notes-peek-button')?.focus();
}
function renderModalFeedback(record) {
  $('modalFeedback').innerHTML = days.map(day => {
    const feedback = record.feedback?.[day.key];
    const rating = ratings.find(item => item.value === feedback?.rating);
    return `<div class="timeline-day ${rating ? 'has-rating' : ''} ${day.key === 'friday' ? 'final-day' : ''}"><div class="timeline-day-top"><span class="timeline-day-icon">${day.icon}</span><strong>${day.label}</strong><span class="timeline-rating">${rating ? `${rating.emoji} ${rating.label}` : 'Pendiente'}</span></div>${feedback?.comment ? `<p>${escapeHtml(feedback.comment)}</p>` : ''}</div>`;
  }).join('');
}
function renderInbox() {
  const letters = [...(getMyRecord()?.messages || [])].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  const unread = unreadLetters(getMyRecord()).length;
  $('inboxCount').textContent = String(unread);
  $('inboxCount').hidden = unread === 0;
  $('inboxButton').classList.toggle('has-new-mail', unread > 0);
  $('inboxButton').setAttribute('aria-label', `Mis cartas: ${unread} sin leer, ${letters.length} en total`);
  $('letterInbox').innerHTML = letters.length ? letters.map((letter, index) => `<article class="received-letter" style="--letter-order:${Math.min(index, 8)}"><span>✦ UNA CARTA PARA TI</span><p>${escapeHtml(letter.text)}</p><small>${escapeHtml(letter.createdAt && Number.isFinite(Date.parse(letter.createdAt)) ? new Intl.DateTimeFormat('es-GT', { timeZone: 'America/Guatemala', dateStyle: 'medium' }).format(new Date(letter.createdAt)) : '')}</small></article>`).join('') : '<p class="letter-empty">Aún no te han dejado cartas.</p>';
}
function renderComposer(record) {
  let host = $('letterComposer');
  if (!host) {
    host = document.createElement('form');
    host.id = 'letterComposer';
    host.className = 'letter-composer';
    host.innerHTML = '<h3>Déjale una carta 💌</h3><label for="letterText">Tu mensaje</label><textarea id="letterText" maxlength="500" rows="3" placeholder="Escribe algo bonito para esta persona..."></textarea><button type="submit" id="sendLetterButton">Dejar mi carta ✦</button><p id="letterStatus" role="status"></p>';
    $('modalFeedback').closest('.feedback-timeline').before(host);
    host.addEventListener('submit', sendLetter);
  }
  host.hidden = !myId || record.id === myId;
  $('letterText').value = '';
  $('letterStatus').textContent = '';
}
async function sendLetter(event) {
  event.preventDefault();
  const text = $('letterText').value.trim();
  if (!text) { $('letterStatus').textContent = 'Escribe un mensaje primero.'; return; }
  const recipient = records.find(item => item.id === openRecordId);
  const sender = getMyRecord();
  if (!recipient || !sender || recipient.id === myId) return;
  const button = $('sendLetterButton');
  button.disabled = true;
  $('letterStatus').textContent = 'Guardando tu carta...';
  try {
    await updateDoc(doc(db, 'participants', recipient.id), { messages: arrayUnion({ id: crypto.randomUUID(), fromId: myId, fromName: fullName(sender), toId: recipient.id, toName: fullName(recipient), text, createdAt: new Date().toISOString() }) });
    $('letterText').value = '';
    $('letterStatus').textContent = '¡Tu carta quedó en su sobre!';
    experience.animateDelivery();
  } catch { $('letterStatus').textContent = 'No se pudo guardar. Inténtalo de nuevo.'; }
  finally { button.disabled = false; }
}
function openEnvelope(record, trigger) {
  clearTimeout(openingTimer);
  modalReturnFocus = trigger;
  openRecordId = record.id;
  $('openingEnvelope').innerHTML = envelopeMarkup(record);
  $('modalEnvelopeWrap').innerHTML = envelopeMarkup(record, false);
  $('modalFinalGift').textContent = record.finalGift || 'No dejó una idea todavía.';
  $('modalDailyLikes').textContent = record.dailyLikes || 'No dejó pistas todavía.';
  renderModalFeedback(record);
  renderComposer(record);
  $('modalFeedback').hidden = true;
  $('timelineToggle').setAttribute('aria-expanded', 'false');
  const backdrop = $('modalBackdrop');
  backdrop.classList.remove('is-revealed');
  backdrop.hidden = false;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reducedMotion) {
    backdrop.classList.add('is-opening');
    backdrop.setAttribute('tabindex', '-1');
    backdrop.focus();
    void backdrop.offsetWidth;
    openingTimer = setTimeout(() => {
      backdrop.classList.remove('is-opening');
      backdrop.classList.add('is-revealed');
      $('revealModal').focus();
    }, 1650);
  } else {
    backdrop.classList.add('is-revealed');
    $('revealModal').focus();
  }
  document.body.style.overflow = 'hidden';
}
function closeEnvelope() {
  clearTimeout(openingTimer);
  $('modalBackdrop').classList.remove('is-opening', 'is-revealed');
  $('modalBackdrop').hidden = true;
  document.body.style.overflow = '';
  openRecordId = null;
  modalReturnFocus?.focus();
}
async function playSaveAnimation(record) {
  const overlay = $('saveOverlay');
  $('saveEnvelope').innerHTML = envelopeMarkup(record);
  overlay.hidden = false;
  document.body.style.overflow = 'hidden';
  overlay.classList.remove('is-playing');
  // Reinicia la animación al actualizar el sobre por segunda vez.
  void overlay.offsetWidth;
  overlay.classList.add('is-playing');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  await new Promise(resolve => setTimeout(resolve, reducedMotion ? 450 : 2200));
  overlay.hidden = true;
  overlay.classList.remove('is-playing');
  document.body.style.overflow = '';
}
function getMyRecord() { return records.find(item => item.id === myId); }
function currentFeedback() {
  return feedbackDrafts[activeDay] || getMyRecord()?.feedback?.[activeDay] || { rating: 0, comment: '' };
}
function rememberFeedbackDraft() {
  feedbackDrafts[activeDay] = { rating: selectedRating, comment: $('feedbackComment').value };
}
function renderRatingChoices() {
  const day = days.find(item => item.key === activeDay);
  const locked = !dayIsUnlocked(day);
  $('ratingOptions').innerHTML = ratings.map(item => `<button class="rating-choice ${selectedRating === item.value ? 'active' : ''}" type="button" data-rating="${item.value}" aria-label="${item.value} de 5: ${item.label}" aria-pressed="${selectedRating === item.value}" ${locked ? 'disabled' : ''}><span>${item.emoji}</span><small>${item.label}</small></button>`).join('');
  $('ratingHint').textContent = locked ? dayAvailability(day) : (ratings.find(item => item.value === selectedRating)?.label || 'Elige una valoración');
}
function renderWeekPanel() {
  syncWeekPanelVisibility();
  if (!myId) return;
  const feedback = getMyRecord()?.feedback || {};
  const done = days.filter(day => Number(feedback[day.key]?.rating) > 0).length;
  $('weekProgress').textContent = `${done} / 5 días`;
  $('daySelector').innerHTML = days.map(day => {
    const locked = !dayIsUnlocked(day);
    const availability = dayAvailability(day);
    return `<button class="day-tab ${day.key === activeDay ? 'active' : ''} ${feedback[day.key]?.rating ? 'complete' : ''} ${locked ? 'locked' : ''} ${day.key === 'friday' ? 'final-day' : ''}" type="button" role="tab" data-day="${day.key}" aria-label="${day.label}${locked ? `, ${availability}` : ''}" aria-selected="${day.key === activeDay}" title="${locked ? availability : day.label}"><span class="day-tab-icon">${day.icon}</span><span class="day-name">${day.label}</span><span class="day-short">${day.mobile}</span><span class="day-tab-mark">${locked ? '🔒' : (feedback[day.key]?.rating ? '♥' : '·')}</span></button>`;
  }).join('');
  const current = currentFeedback();
  selectedRating = Number(current.rating) || 0;
  $('feedbackComment').value = current.comment || '';
  const locked = !dayIsUnlocked(days.find(item => item.key === activeDay));
  $('feedbackComment').disabled = locked;
  $('saveFeedbackButton').disabled = locked;
  $('weekPanel').classList.toggle('day-locked', locked);
  if (locked) $('feedbackStatus').textContent = 'Podrás valorar este día cuando llegue su fecha.';
  else if ($('feedbackStatus').textContent.startsWith('Podrás valorar')) $('feedbackStatus').textContent = '';
  renderRatingChoices();
}
async function saveDayFeedback() {
  if (!myId) return;
  const selectedDay = days.find(item => item.key === activeDay);
  if (!dayIsUnlocked(selectedDay)) { $('feedbackStatus').textContent = dayAvailability(selectedDay); renderWeekPanel(); return; }
  if (!selectedRating) { $('feedbackStatus').textContent = 'Elige cuánto te gustó el regalo.'; $('ratingOptions').querySelector('button')?.focus(); return; }
  const day = activeDay;
  const button = $('saveFeedbackButton');
  const comment = $('feedbackComment').value.trim();
  button.disabled = true;
  $('feedbackStatus').textContent = 'Guardando...';
  try {
    await updateDoc(doc(db, 'participants', myId), { [`feedback.${day}`]: { rating: selectedRating, comment }, updatedAt: serverTimestamp() });
    delete feedbackDrafts[day];
    $('feedbackStatus').textContent = '¡Guardado en tu sobre!';
    const panel = $('weekPanel');
    panel.classList.remove('just-saved');
    void panel.offsetWidth;
    panel.classList.add('just-saved');
    setTimeout(() => panel.classList.remove('just-saved'), 850);
  } catch {
    $('feedbackStatus').textContent = 'No se pudo guardar. Inténtalo de nuevo.';
  } finally { button.disabled = false; }
}
function fillForm(record) {
  for (const key of ['firstName','lastName','finalGift','dailyLikes']) $(key).value = record[key] || '';
  style = { color: record.color || 'pink', emoji: record.emoji || '💌', pattern: record.pattern || 'stars', finish: record.finish || 'matte', charm: record.charm || 'none', motion: record.motion || 'float' };
  renderChoices();
  $('submitButton').querySelector('span').textContent = 'Actualizar mi sobre';
}
async function generateUniqueCode() {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const random = new Uint32Array(1);
    crypto.getRandomValues(random);
    const code = String(100000 + (random[0] % 900000));
    const existing = await getDocs(query(participants, where('accessCode', '==', code)));
    if (existing.empty) return code;
  }
  throw new Error('No se pudo generar un código único.');
}
async function ensureMyCode() {
  if (myCode) return myCode;
  if (codePromise) return codePromise;
  codePromise = (async () => {
    if (!myId) throw new Error('Aún no tienes un sobre.');
    const reference = doc(db, 'participants', myId);
    const saved = await getDoc(reference);
    if (!saved.exists()) throw new Error('No encontramos tu sobre.');
    if (saved.data().accessCode) return String(saved.data().accessCode);
    const code = await generateUniqueCode();
    await updateDoc(reference, { accessCode: code });
    return code;
  })();
  try { myCode = await codePromise; return myCode; }
  finally { codePromise = null; }
}
function closeAccessDialog(restoreFocus = true) {
  if ($('accessBackdrop').hidden) return;
  $('accessBackdrop').hidden = true;
  document.body.style.overflow = '';
  if (restoreFocus) $('accessButton').focus();
}
function openAccessDialog() {
  const own = Boolean(myId);
  $('accessEntryView').hidden = own;
  $('accessOwnView').hidden = !own;
  $('accessDialog').setAttribute('aria-labelledby', own ? 'accessOwnTitle' : 'accessTitle');
  $('accessError').hidden = true;
  $('accessError').textContent = '';
  $('accessStatus').textContent = '';
  $('accessCodeInput').value = '';
  $('accessBackdrop').hidden = false;
  document.body.style.overflow = 'hidden';
  if (own) {
    $('myAccessCode').textContent = myCode || '••••••';
    $('copyCodeButton').disabled = !myCode;
    if (!myCode) {
      $('accessStatus').textContent = 'Preparando tu código...';
      ensureMyCode().then(code => {
        $('myAccessCode').textContent = code;
        $('copyCodeButton').disabled = false;
        $('accessStatus').textContent = '';
      }).catch(() => { $('accessStatus').textContent = 'No se pudo cargar el código. Cierra y vuelve a intentar.'; });
    }
    requestAnimationFrame(() => $('accessDialog').focus());
  } else requestAnimationFrame(() => $('accessCodeInput').focus());
}
async function initialize() {
  renderChoices();
  if (myId) {
    try {
      const saved = await getDoc(doc(db, 'participants', myId));
      if (saved.exists()) {
        myCode = saved.data().accessCode ? String(saved.data().accessCode) : null;
        fillForm(saved.data());
        showView('gallery');
        listenForEnvelopes();
        if (!myCode) ensureMyCode().catch(() => {});
        return;
      }
      localStorage.removeItem(storageKey); myId = null;
    } catch { /* El formulario permite reintentar después de actualizar las reglas. */ }
  }
  showView('registration');
}

$('registrationForm').addEventListener('submit', async event => {
  event.preventDefault();
  const data = Object.fromEntries(['firstName','lastName','finalGift','dailyLikes'].map(key => [key, $(key).value.trim()]));
  const missing = Object.keys(data).find(key => !data[key]);
  if (missing) { showError('Completa tu nombre, apellido y las dos pistas de regalos.'); $(missing).focus(); return; }
  showError('');
  const button = $('submitButton');
  button.disabled = true;
  button.querySelector('span').textContent = 'Guardando tu sobre...';
  try {
    const isNew = !myId;
    const reference = myId ? doc(db, 'participants', myId) : doc(participants);
    const code = myCode || await generateUniqueCode();
    await setDoc(reference, { ...data, ...style, accessCode: code, updatedAt: serverTimestamp(), ...(isNew ? { createdAt: serverTimestamp() } : {}) }, { merge: true });
    myId = reference.id;
    myCode = code;
    localStorage.setItem(storageKey, myId);
    button.querySelector('span').textContent = 'Actualizar mi sobre';
    await playSaveAnimation({ ...data, ...style });
    showView('gallery');
    renderWeekPanel();
    listenForEnvelopes();
    if (isNew) openAccessDialog();
  } catch (error) {
    showError(error?.code === 'permission-denied' ? 'Firestore aún bloquea el acceso. Publica las reglas que te compartimos y vuelve a intentar.' : 'No pudimos guardar tu sobre. Comprueba tu conexión e inténtalo de nuevo.');
    button.querySelector('span').textContent = myId ? 'Actualizar mi sobre' : 'Guardar mi sobre';
  } finally { button.disabled = false; }
});
for (const key of ['firstName','lastName']) $(key).addEventListener('input', renderPreview);
$('colorOptions').addEventListener('click', event => { const button = event.target.closest('[data-color]'); if (button) { style.color = button.dataset.color; renderChoices(); } });
$('emojiOptions').addEventListener('click', event => { const button = event.target.closest('[data-emoji]'); if (button) { style.emoji = button.dataset.emoji; renderChoices(); } });
$('patternOptions').addEventListener('click', event => { const button = event.target.closest('[data-pattern]'); if (button) { style.pattern = button.dataset.pattern; renderChoices(); } });
$('finishOptions').addEventListener('click', event => { const button = event.target.closest('[data-finish]'); if (button) { style.finish = button.dataset.finish; renderChoices(); } });
$('charmOptions').addEventListener('click', event => { const button = event.target.closest('[data-charm]'); if (button) { style.charm = button.dataset.charm; renderChoices(); } });
$('motionOptions').addEventListener('click', event => { const button = event.target.closest('[data-motion]'); if (button) { style.motion = button.dataset.motion; renderChoices(); } });
$('accessButton').addEventListener('click', openAccessDialog);
$('inboxButton').addEventListener('click', () => { renderInbox(); $('letterBackdrop').hidden = false; document.body.style.overflow = 'hidden'; $('letterDialog').focus(); experience.readInbox(); });
$('letterClose').addEventListener('click', () => { $('letterBackdrop').hidden = true; document.body.style.overflow = ''; $('inboxButton').focus(); });
$('letterBackdrop').addEventListener('click', event => { if (event.target === $('letterBackdrop')) $('letterClose').click(); });
$('publicNotesClose').addEventListener('click', closePublicNotes);
$('publicNotesBackdrop').addEventListener('click', event => { if (event.target === $('publicNotesBackdrop')) closePublicNotes(); });
$('accessCloseButton').addEventListener('click', () => closeAccessDialog());
$('accessBackdrop').addEventListener('click', event => { if (event.target === $('accessBackdrop')) closeAccessDialog(); });
$('accessCodeInput').addEventListener('input', event => { event.target.value = event.target.value.replace(/\D/g, '').slice(0, 6); });
$('accessForm').addEventListener('submit', async event => {
  event.preventDefault();
  const code = $('accessCodeInput').value.trim();
  const error = $('accessError');
  if (!/^\d{6}$/.test(code)) { error.textContent = 'Escribe los 6 dígitos de tu código.'; error.hidden = false; $('accessCodeInput').focus(); return; }
  error.hidden = true;
  const button = $('accessSubmitButton');
  button.disabled = true;
  button.innerHTML = 'Buscando tu sobre... <span aria-hidden="true">✦</span>';
  try {
    const matches = await getDocs(query(participants, where('accessCode', '==', code)));
    if (matches.empty) { error.textContent = 'No encontramos un sobre con ese código.'; error.hidden = false; return; }
    if (matches.size !== 1) { error.textContent = 'Hay más de un sobre con ese código. Avísale a quien organizó la actividad.'; error.hidden = false; return; }
    const saved = matches.docs[0];
    myId = saved.id;
    myCode = code;
    localStorage.setItem(storageKey, myId);
    fillForm(saved.data());
    closeAccessDialog(false);
    showView('gallery');
    listenForEnvelopes();
  } catch {
    error.textContent = 'No pudimos buscar tu sobre. Comprueba tu conexión e inténtalo de nuevo.';
    error.hidden = false;
  } finally {
    button.disabled = false;
    button.innerHTML = 'Abrir mi sobre <span aria-hidden="true">✦</span>';
  }
});
$('copyCodeButton').addEventListener('click', async () => {
  if (!myCode) return;
  try { await navigator.clipboard.writeText(myCode); $('accessStatus').textContent = '¡Código copiado!'; }
  catch { $('accessStatus').textContent = 'Selecciona y copia el código que aparece arriba.'; }
});
$('daySelector').addEventListener('click', event => { const button = event.target.closest('[data-day]'); if (!button || button.dataset.day === activeDay) return; rememberFeedbackDraft(); activeDay = button.dataset.day; $('feedbackStatus').textContent = ''; renderWeekPanel(); });
$('ratingOptions').addEventListener('click', event => { const button = event.target.closest('[data-rating]'); if (!button) return; selectedRating = Number(button.dataset.rating); rememberFeedbackDraft(); renderRatingChoices(); $('ratingOptions').querySelector(`[data-rating="${selectedRating}"]`)?.focus(); });
$('feedbackComment').addEventListener('input', rememberFeedbackDraft);
$('saveFeedbackButton').addEventListener('click', saveDayFeedback);
$('weekToggleButton').addEventListener('click', () => {
  weekPanelOpen = !weekPanelOpen;
  renderWeekPanel();
  if (weekPanelOpen) requestAnimationFrame(() => $('weekPanel').focus());
});
$('weekCloseButton').addEventListener('click', closeWeekPanel);
$('weekBackdrop').addEventListener('click', event => { if (event.target === $('weekBackdrop')) closeWeekPanel(); });
$('editButton').addEventListener('click', () => showView('registration'));
$('brandButton').addEventListener('click', () => { if (myId) showView('gallery'); else showView('registration'); });
$('retryButton').addEventListener('click', listenForEnvelopes);
$('closeModal').addEventListener('click', closeEnvelope);
$('timelineToggle').addEventListener('click', () => {
  const expanded = $('timelineToggle').getAttribute('aria-expanded') === 'true';
  $('timelineToggle').setAttribute('aria-expanded', String(!expanded));
  $('modalFeedback').hidden = expanded;
});
$('modalBackdrop').addEventListener('click', event => { if (event.target === $('modalBackdrop')) closeEnvelope(); });
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !$('publicNotesBackdrop').hidden) closePublicNotes();
  else if (event.key === 'Escape' && !$('letterBackdrop').hidden) $('letterClose').click();
  else if (event.key === 'Escape' && !$('accessBackdrop').hidden) closeAccessDialog();
  else if (event.key === 'Escape' && weekPanelOpen) closeWeekPanel();
  else if (event.key === 'Escape' && !$('modalBackdrop').hidden) closeEnvelope();
});
let observedDate = todayInGuatemala();
setInterval(() => { const current = todayInGuatemala(); if (current !== observedDate) { observedDate = current; renderWeekPanel(); experience.refresh(); } }, 1000);
function renderCountdown() {
  const remaining = Date.parse('2026-12-11T06:00:00Z') - Date.now();
  if (remaining <= 0) { $('countdown').textContent = todayInGuatemala() === '2026-12-11' ? '🎁 Hoy es el regalo final' : '🎁 Nuestra semana terminó'; return; }
  const seconds = Math.floor(remaining / 1000);
  const daysLeft = Math.floor(seconds / 86400);
  const hours = String(Math.floor(seconds % 86400 / 3600)).padStart(2, '0');
  const minutes = String(Math.floor(seconds % 3600 / 60)).padStart(2, '0');
  const secs = String(seconds % 60).padStart(2, '0');
  $('countdown').innerHTML = `<span>🎁 VIERNES FINAL EN</span><strong>${daysLeft}<small>d</small> ${hours}<small>h</small> ${minutes}<small>m</small> ${secs}<small>s</small></strong>`;
}
renderCountdown();
setInterval(renderCountdown, 1000);
initialize();
