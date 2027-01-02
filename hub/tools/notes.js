import { readHubData, writeHubData } from './storage.js';

const NOTES_KEY = 'airwall_sticky_notes';
const NOTE_TINTS = [
  { id: 'amber', color: '#fde68a', label: 'Warm' },
  { id: 'mint', color: '#a7f3d0', label: 'Mint' },
  { id: 'sky', color: '#bae6fd', label: 'Sky' },
  { id: 'lavender', color: '#ddd6fe', label: 'Lavender' },
  { id: 'rose', color: '#fecdd3', label: 'Rose' }
];

export async function mountNotes(container, ctx) {
  const { lang, showToast } = ctx;
  const zh = lang === 'zh-CN';

  let activeTint = NOTE_TINTS[0].id;
  let notes = await readHubData(NOTES_KEY, null);
  if (notes === null) {
    notes = [
      {
        id: `note-${Date.now()}`,
        tint: 'sky',
        pinned: true,
        text: zh
          ? '欢迎使用桌面便利贴 ✨\n随手记下灵感、待办或会议要点，内容会自动保存在本地。'
          : 'Welcome to Sticky Notes ✨\nJot down quick ideas or tasks — everything saves locally.',
        updatedAt: Date.now()
      }
    ];
  } else if (!Array.isArray(notes)) {
    notes = [];
  }

  let saveTimer = null;
  const scheduleSave = () => {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      writeHubData(NOTES_KEY, notes);
    }, 180);
  };

  const toolbar = document.createElement('div');
  toolbar.className = 'notes-toolbar';

  const colorsWrap = document.createElement('div');
  colorsWrap.className = 'notes-colors';

  const dotButtons = NOTE_TINTS.map((t) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'note-color-dot' + (t.id === activeTint ? ' is-active' : '');
    dot.style.background = t.color;
    dot.setAttribute('aria-label', t.label);
    dot.addEventListener('click', () => {
      activeTint = t.id;
      dotButtons.forEach((b, idx) => b.classList.toggle('is-active', NOTE_TINTS[idx].id === activeTint));
    });
    colorsWrap.appendChild(dot);
    return dot;
  });

  const addBtn = document.createElement('button');
  addBtn.type = 'button';
  addBtn.className = 'primary-btn';
  addBtn.textContent = zh ? '+ 新建贴纸' : '+ New Note';

  toolbar.append(colorsWrap, addBtn);

  const grid = document.createElement('div');
  grid.className = 'notes-grid';
  container.append(toolbar, grid);

  const renderNotes = () => {
    grid.replaceChildren();
    if (!notes.length) {
      const empty = document.createElement('p');
      empty.className = 'game-hint';
      empty.textContent = zh ? '暂无贴纸，点击右上角「+ 新建贴纸」添加。' : 'No sticky notes yet. Click "+ New Note" above to add one.';
      grid.appendChild(empty);
      return;
    }
    const sorted = [...notes].sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || b.updatedAt - a.updatedAt);

    for (const note of sorted) {
      const tintObj = NOTE_TINTS.find((t) => t.id === note.tint) || NOTE_TINTS[0];
      const card = document.createElement('article');
      card.className = 'sticky-note';
      card.style.setProperty('--note-tint', tintObj.color);

      const top = document.createElement('div');
      top.className = 'sticky-note-top';

      const timeEl = document.createElement('span');
      const d = new Date(note.updatedAt || Date.now());
      timeEl.textContent = `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

      const actions = document.createElement('div');
      actions.className = 'sticky-note-actions';

      const pinBtn = document.createElement('button');
      pinBtn.type = 'button';
      pinBtn.className = 'sticky-mini-btn';
      pinBtn.textContent = note.pinned ? (zh ? '已置顶' : 'Pinned') : (zh ? '置顶' : 'Pin');
      pinBtn.addEventListener('click', () => {
        note.pinned = !note.pinned;
        scheduleSave();
        renderNotes();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'sticky-mini-btn';
      delBtn.textContent = zh ? '删除' : 'Delete';
      delBtn.addEventListener('click', () => {
        notes = notes.filter((n) => n.id !== note.id);
        scheduleSave();
        renderNotes();
        showToast(zh ? '已删除贴纸' : 'Note deleted');
      });

      actions.append(pinBtn, delBtn);
      top.append(timeEl, actions);

      const textarea = document.createElement('textarea');
      textarea.className = 'sticky-textarea';
      textarea.value = note.text || '';
      textarea.placeholder = zh ? '写点什么…' : 'Write a note…';
      textarea.addEventListener('input', () => {
        note.text = textarea.value;
        note.updatedAt = Date.now();
        scheduleSave();
      });

      card.append(top, textarea);
      grid.appendChild(card);
    }
  };

  addBtn.addEventListener('click', () => {
    notes.unshift({
      id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      tint: activeTint,
      pinned: false,
      text: '',
      updatedAt: Date.now()
    });
    scheduleSave();
    renderNotes();
    const firstArea = grid.querySelector('textarea');
    firstArea?.focus();
  });

  renderNotes();

  return {
    destroy() {
      if (saveTimer) {
        clearTimeout(saveTimer);
        writeHubData(NOTES_KEY, notes);
      }
    }
  };
}
