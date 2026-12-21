const form = document.querySelector('#newTask');
const input = document.querySelector('#text');
const list = document.querySelector('#list');
const board = document.querySelector('#board');
const clearList = document.querySelector('#clearList');
const clearBoard = document.querySelector('#clearBoard');
const colors = ['#fff0ac', '#fad6cd', '#d2e8fa', '#dfd6f6', '#d5ebbf'];
let color = 0;

// Запоминаем текст, цвет и положение каждого стикера.
function save() {
  clearList.disabled = !list.querySelector('.note');
  clearBoard.disabled = !board.querySelector('.note');
  const notes = [...document.querySelectorAll('.zone .note')].map(note => ({
    text: note.querySelector('p').textContent,
    color: note.style.backgroundColor,
    onBoard: note.parentElement === board,
    x: Number(note.dataset.x), y: Number(note.dataset.y)
  }));
  try { localStorage.setItem('daisy-notes-v1', JSON.stringify(notes)); } catch {}
}

// Координаты храним как долю свободного места на доске.
function position(note) {
  note.style.left = note.dataset.x * (board.clientWidth - note.offsetWidth) + 'px';
  note.style.top = note.dataset.y * (board.clientHeight - note.offsetHeight) + 'px';
}
function limit(n) { return Math.min(1, Math.max(0, n)); }
function place(note, zone, x = 0, y = 0) {
  zone.append(note);
  note.dataset.x = x;
  note.dataset.y = y;
  if (zone === board) position(note);
  else note.style.left = note.style.top = '';
}
function createNote(text, background, onBoard = false, x = 0, y = 0) {
  const note = document.querySelector('#sticker').content.firstElementChild.cloneNode(true);
  note.querySelector('p').textContent = text;
  note.title = text;
  note.style.backgroundColor = background;
  // Управление с клавиатуры без дополнительных кнопок на стикере.
  note.onkeydown = event => {
    if (event.repeat || !['Enter', 'Delete'].includes(event.key)) return;
    event.preventDefault();
    if (event.key === 'Delete') {
      if (!confirm('Удалить этот стикер?')) return;
      const next = note.nextElementSibling || note.previousElementSibling || input;
      note.remove();
      next.focus();
    } else {
      const n = board.querySelectorAll('.note').length;
      const target = note.parentElement === board ? list : board;
      place(note, target, (n % 3) / 2, (Math.floor(n / 3) % 3) / 2);
      note.focus();
    }
    save();
  };
  note.onpointerdown = startDrag;
  place(note, onBoard ? board : list, x, y);
}
form.onsubmit = event => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) { input.focus(); return; }
  createNote(text, colors[color++ % colors.length]);
  input.value = '';
  save();
  list.scrollTop = list.scrollHeight;
  list.scrollLeft = list.scrollWidth;
  input.focus();
};

// Перетаскивание мышью или пальцем. Копия следует за указателем.
function startDrag(event) {
  if (!event.isPrimary || event.button !== 0) return;
  const note = event.currentTarget;
  const rect = note.getBoundingClientRect();
  const dx = event.clientX - rect.left;
  const dy = event.clientY - rect.top;
  const ghost = note.cloneNode(true);
  ghost.classList.add('ghost');
  ghost.removeAttribute('tabindex');
  ghost.setAttribute('aria-hidden', 'true');
  document.body.append(ghost);
  note.style.opacity = '.25';
  note.setPointerCapture(event.pointerId);
  function zoneAt(e) {
    return document.elementFromPoint(e.clientX, e.clientY)?.closest('.zone');
  }
  function drag(e) {
    ghost.style.left = e.clientX - dx + 'px';
    ghost.style.top = e.clientY - dy + 'px';
    const zone = zoneAt(e);
    list.classList.toggle('over', zone === list);
    board.classList.toggle('over', zone === board);
  }
  function stop(e) {
    const zone = e.type === 'pointerup' ? zoneAt(e) : null;
    note.onpointermove = note.onpointerup = note.onpointercancel = note.onlostpointercapture = null;
    ghost.remove();
    note.style.opacity = '';
    list.classList.remove('over');
    board.classList.remove('over');
    if (zone === board) {
      const area = board.getBoundingClientRect();
      place(note, board);
      const x = (e.clientX - dx - area.left) / Math.max(1, area.width - note.offsetWidth);
      const y = (e.clientY - dy - area.top) / Math.max(1, area.height - note.offsetHeight);
      note.dataset.x = limit(x);
      note.dataset.y = limit(y);
      position(note);
    } else if (zone === list && note.parentElement !== list) {
      place(note, list);
      list.scrollTop = list.scrollHeight;
      list.scrollLeft = list.scrollWidth;
    }
    save();
  }
  note.onpointermove = drag;
  note.onpointerup = note.onpointercancel = note.onlostpointercapture = stop;
  drag(event);
}

// У каждой области своя кнопка очистки.
function clearZone(zone) {
  if (!confirm(zone === list ? 'Очистить поле со стикерами?' : 'Очистить доску?')) return;
  zone.querySelectorAll('.note').forEach(note => note.remove());
  save();
}
clearList.onclick = () => clearZone(list);
clearBoard.onclick = () => clearZone(board);
window.addEventListener('resize', () => board.querySelectorAll('.note').forEach(position));
try {
  const saved = JSON.parse(localStorage.getItem('daisy-notes-v1') || '[]');
  saved.forEach(n => createNote(n.text, n.color, n.onBoard, n.x, n.y));
  color = saved.length;
} catch {}
save();
