const STORAGE_KEY = 'juniorChineseFinalExamKit.v1';

const defaultState = { works: [], wrongSentences: [], words: [], wrongWords: [] };
let state = loadState();
let currentWordMode = 'wordToMeaning';
let currentWord = null;

const $ = (selector) => document.querySelector(selector);
const uid = () => `${Date.now()}-${Math.random().toString(16).slice(2)}`;

function loadState() {
  try {
    return { ...defaultState, ...JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') };
  } catch {
    return { ...defaultState };
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  renderAll();
}

function splitSentences(text) {
  return (text || '')
    .replace(/\r/g, '')
    .split(/(?<=[。！？；!?;])|\n+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

function showView(viewId) {
  document.querySelectorAll('.view, #home').forEach((view) => view.classList.add('hidden'));
  $(`#${viewId}`).classList.remove('hidden');
  if (viewId === 'practice') renderWorks();
  if (viewId === 'wrongSentences') renderWrongSentences();
  if (viewId === 'wordCards') renderWords();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderAll() {
  $('#statWorks').textContent = state.works.length;
  $('#statWrongSentences').textContent = state.wrongSentences.filter((item) => !item.mastered).length;
  $('#statWrongWords').textContent = state.wrongWords.length;
  renderTodayFocus();
  renderWorks();
  renderWrongSentences();
  renderWords();
}

function renderTodayFocus() {
  const active = state.wrongSentences.filter((item) => !item.mastered).slice(0, 3);
  $('#todayFocus').innerHTML = active.length ? active.map((item) => `
    <article class="item-card">
      <p class="poem-text">${escapeHtml(item.sentence)}</p>
      <p class="meta">${escapeHtml(item.workTitle || '未标注篇目')}</p>
      <button data-master-sentence="${item.id}">已掌握</button>
    </article>`).join('') : '<p class="empty-state">还没有易错句。练习时可以把句子标记为“易错句”。</p>';
}

function renderWorks() {
  const keyword = ($('#searchWorks')?.value || '').trim();
  const works = state.works.filter((work) => work.title.includes(keyword));
  $('#worksList').innerHTML = works.length ? works.map((work) => `
    <article class="item-card">
      <h3>${escapeHtml(work.title)}</h3>
      <p class="meta">${escapeHtml(work.author || '佚名')}</p>
      <div>${(work.tags || []).map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join('')}</div>
      <div class="button-row">
        <button data-practice="full" data-id="${work.id}">全文显示</button>
        <button data-practice="blank" data-id="${work.id}">关键词挖空</button>
        <button data-practice="sentence" data-id="${work.id}">整句默写</button>
        <button data-edit-work="${work.id}">编辑</button>
        <button class="danger" data-delete-work="${work.id}">删除</button>
      </div>
    </article>`).join('') : '<p class="empty-state">暂无篇目，请先添加。</p>';
}

function renderPractice(workId, mode) {
  const work = state.works.find((item) => item.id === workId);
  if (!work) return;
  const sentences = splitSentences(work.content);
  let body = '';
  if (mode === 'full') body = `<p class="poem-text">${escapeHtml(work.content)}</p>`;
  if (mode === 'blank') body = `<p class="poem-text">${makeBlanks(work.content)}</p>`;
  if (mode === 'sentence') {
    const hidden = sentences[Math.floor(Math.random() * sentences.length)] || work.content;
    body = `<p class="meta">请默写隐藏的句子：</p><p class="poem-text">${sentences.map((s) => s === hidden ? '＿＿＿＿＿＿＿＿＿＿＿＿' : escapeHtml(s)).join('\n')}</p><textarea class="answer-box" placeholder="在这里默写隐藏句"></textarea><details><summary>查看答案</summary><p class="poem-text">${escapeHtml(hidden)}</p></details>`;
  }
  $('#practiceArea').classList.remove('hidden');
  $('#practiceArea').innerHTML = `<h3>${escapeHtml(work.title)}</h3>${body}<div class="button-row">${sentences.map((sentence) => `<button data-mark-sentence="${escapeHtmlAttr(sentence)}" data-work-title="${escapeHtmlAttr(work.title)}">标记易错：${escapeHtml(sentence.slice(0, 8))}</button>`).join('')}</div><h3>注释</h3><p>${escapeHtml(work.notes || '无')}</p><h3>译文</h3><p>${escapeHtml(work.translation || '无')}</p>`;
}

function makeBlanks(text) {
  let count = 0;
  return escapeHtml(text).replace(/[\u4e00-\u9fa5]/g, (char) => (++count % 5 === 0 ? `<span class="blank">${char}</span>` : char));
}

function renderWrongSentences() {
  const active = state.wrongSentences.filter((item) => !item.mastered);
  $('#wrongSentenceList').innerHTML = active.length ? active.map((item) => `
    <article class="item-card"><p class="poem-text">${escapeHtml(item.sentence)}</p><p class="meta">${escapeHtml(item.workTitle)}</p><button data-master-sentence="${item.id}">已掌握</button></article>`).join('') : '<p class="empty-state">没有未掌握易错句。</p>';
}

function renderWords() {
  $('#wordList').innerHTML = state.words.length ? state.words.map((item) => `
    <article class="item-card"><h3>${escapeHtml(item.word)}</h3><p>${escapeHtml(item.meaning)}</p><p class="meta">${escapeHtml(item.sourceWork || '')} ${escapeHtml(item.sourceSentence || '')}</p><button class="danger" data-delete-word="${item.id}">删除</button></article>`).join('') : '<p class="empty-state">暂无词语。</p>';
  $('#wrongWordList').innerHTML = state.wrongWords.length ? state.wrongWords.map((id) => state.words.find((word) => word.id === id)).filter(Boolean).map((item) => `<article class="item-card"><h3>${escapeHtml(item.word)}</h3><p>${escapeHtml(item.meaning)}</p><button data-master-word="${item.id}">已掌握</button></article>`).join('') : '<p class="empty-state">暂无错词。</p>';
  renderWordPractice();
}

function renderWordPractice() {
  if (!state.words.length) { $('#wordPractice').innerHTML = '<p class="empty-state">添加词语后开始练习。</p>'; return; }
  currentWord = currentWord || state.words[Math.floor(Math.random() * state.words.length)];
  const prompt = currentWordMode === 'wordToMeaning' ? currentWord.word : currentWord.meaning;
  const answer = currentWordMode === 'wordToMeaning' ? currentWord.meaning : currentWord.word;
  $('#wordPractice').innerHTML = `<p class="meta">${currentWordMode === 'wordToMeaning' ? '看词语想解释' : '看解释想词语'}</p><h3>${escapeHtml(prompt)}</h3><details><summary>查看答案</summary><p>${escapeHtml(answer)}</p></details><div class="button-row"><button id="wordCorrect">答对，下一张</button><button class="danger" id="wordWrong">答错，加入错词</button></div>`;
}

function resetWorkForm() {
  $('#workFormTitle').textContent = '添加篇目';
  $('#poemForm').reset();
  $('#workId').value = '';
}

function editWork(id) {
  const work = state.works.find((item) => item.id === id);
  if (!work) return;
  $('#workFormTitle').textContent = '编辑篇目';
  $('#workId').value = work.id;
  $('#title').value = work.title;
  $('#author').value = work.author;
  $('#content').value = work.content;
  $('#notes').value = work.notes;
  $('#translation').value = work.translation;
  $('#tags').value = (work.tags || []).join('、');
  showView('workForm');
}

function escapeHtml(value) {
  return String(value || '').replace(/[&<>"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[char]));
}
function escapeHtmlAttr(value) { return escapeHtml(value).replace(/'/g, '&#39;'); }

$('#poemForm').addEventListener('submit', (event) => {
  event.preventDefault();
  const work = { id: $('#workId').value || uid(), title: $('#title').value.trim(), author: $('#author').value.trim(), content: $('#content').value.trim(), notes: $('#notes').value.trim(), translation: $('#translation').value.trim(), tags: $('#tags').value.split(/[、,，]/).map((tag) => tag.trim()).filter(Boolean) };
  const index = state.works.findIndex((item) => item.id === work.id);
  if (index >= 0) state.works[index] = work; else state.works.unshift(work);
  resetWorkForm(); saveState(); showView('practice');
});

$('#wordForm').addEventListener('submit', (event) => {
  event.preventDefault();
  state.words.unshift({ id: uid(), word: $('#word').value.trim(), meaning: $('#meaning').value.trim(), sourceSentence: $('#sourceSentence').value.trim(), sourceWork: $('#sourceWork').value.trim() });
  event.target.reset(); currentWord = null; saveState();
});

$('#searchWorks').addEventListener('input', renderWorks);
document.body.addEventListener('click', (event) => {
  const target = event.target;
  if (target.matches('[data-view]')) { if (target.dataset.view === 'workForm') resetWorkForm(); showView(target.dataset.view); }
  if (target.dataset.practice) renderPractice(target.dataset.id, target.dataset.practice);
  if (target.dataset.editWork) editWork(target.dataset.editWork);
  if (target.dataset.deleteWork && confirm('确定删除这个篇目吗？')) { state.works = state.works.filter((item) => item.id !== target.dataset.deleteWork); saveState(); }
  if (target.dataset.markSentence) { const exists = state.wrongSentences.some((item) => item.sentence === target.dataset.markSentence && !item.mastered); if (!exists) state.wrongSentences.unshift({ id: uid(), sentence: target.dataset.markSentence, workTitle: target.dataset.workTitle, mastered: false }); saveState(); }
  if (target.dataset.masterSentence) { const item = state.wrongSentences.find((s) => s.id === target.dataset.masterSentence); if (item) item.mastered = true; saveState(); }
  if (target.dataset.deleteWord) { state.words = state.words.filter((item) => item.id !== target.dataset.deleteWord); state.wrongWords = state.wrongWords.filter((id) => id !== target.dataset.deleteWord); currentWord = null; saveState(); }
  if (target.dataset.masterWord) { state.wrongWords = state.wrongWords.filter((id) => id !== target.dataset.masterWord); saveState(); }
  if (target.id === 'wordCorrect') { currentWord = null; renderWordPractice(); }
  if (target.id === 'wordWrong' && currentWord) { if (!state.wrongWords.includes(currentWord.id)) state.wrongWords.unshift(currentWord.id); currentWord = null; saveState(); }
});

$('#wordToMeaning').addEventListener('click', () => { currentWordMode = 'wordToMeaning'; currentWord = null; renderWordPractice(); });
$('#meaningToWord').addEventListener('click', () => { currentWordMode = 'meaningToWord'; currentWord = null; renderWordPractice(); });
$('#exportBtn').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `古诗文默写器备份-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(url);
});
$('#importFile').addEventListener('change', (event) => {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const imported = JSON.parse(reader.result);
      state = { ...defaultState, ...imported };
      saveState();
      alert('导入成功');
    } catch { alert('导入失败，请选择正确的 JSON 备份文件。'); }
  };
  reader.readAsText(file);
});

renderAll();
