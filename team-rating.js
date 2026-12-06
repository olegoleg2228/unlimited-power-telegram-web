const css = '\nbody{margin:0;padding:14px;background:#111216;color:#f7f7f8;font:14px system-ui,sans-serif}\nheader{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:16px;background:#202126;border-radius:12px;border-top:3px solid #f02f40}\n.trophy{font-size:38px;line-height:1;padding:8px;background:#30251b;border:1px solid #66492b;border-radius:12px}\n.logo{display:block;width:120px;height:auto;margin-bottom:12px}\nh2{margin:0;font-size:24px;line-height:1.1}small{display:block;margin-top:4px;color:#c4c4cc}\nnav{display:flex;gap:4px;padding:4px;margin:12px 0 6px;border-radius:10px;background:#202126}\nbutton{flex:1;border:0;border-radius:7px;padding:9px 4px;color:#ececf0;background:#202126;font-size:13px;font-weight:700}\nbutton[aria-pressed=true]{background:#bd2436;color:#fff}\n.row{display:flex;align-items:center;gap:8px;min-height:28px;padding:4px 5px;margin:3px 0;border-radius:6px;background:#202126;position:relative}\n.fill{position:absolute;top:0;bottom:0;left:0;width:0;background:#20513a;border-radius:6px}.place,.name,.value{position:relative}.place{width:26px;text-align:center;color:#b8b9c4;font-weight:700}\n.row:nth-child(-n+3) .place{border-radius:5px;font-size:15px}.row:first-child .place{color:#ffd164;background:#3b2d17}.row:nth-child(2) .place{background:#2d313a}.row:nth-child(3) .place{background:#39271f}\n.name{flex:1;min-width:0;overflow-wrap:break-word}.value{font-weight:750;text-align:right;color:#fff;font-variant-numeric:tabular-nums}\n';
const markup = '\n<header><div><img class="logo" src="./logo.png" width="120" alt="Unlimited Power"><h2>Рейтинг команды</h2><small id="month-label"></small></div><span class="trophy" aria-hidden="true">🏆</span></header>\n<nav><button disabled id="postsBtn" aria-pressed="true">Публикации</button><button disabled id="followersBtn" aria-pressed="false">Подписчики</button></nav>\n';
const endpoint = 'https://script.google.com/macros/s/AKfycbxmGM6hwZ8pMmN2wys0kfk-LL687RxWHIiEv9Oo94aXVA9Fk84sMm3MaD7Po2TbMgpXTQ/exec';
const medals = ['🥇', '🥈', '🥉'];
const number = new Intl.NumberFormat('ru-RU');
const element = id => document.getElementById(id);

function drawRows(items) {
  const max = items[0]?.value || 0;
  element('results').replaceChildren(...items.map((item, index) => {
    const row = document.createElement('div');
    row.className = 'row';
    for (const [className, value] of [
      ['fill', ''], ['place', item.value === null ? '—' : medals[index] || index + 1],
      ['name', item.name], ['value', item.value === null ? 'Нет данных' : number.format(item.value)]
    ]) {
      const cell = document.createElement('span');
      cell.className = className;
      cell.textContent = value;
      if (className === 'fill') cell.style.width = (max ? item.value / max * 100 : 0) + '%';
      if (className === 'place' && item.value !== null) cell.setAttribute('aria-label', 'Место ' + (index + 1));
      row.append(cell);
    }
    return row;
  }));
  if (!items.length) element('results').textContent = 'Пока нет данных';
}

export async function showTeamRating(month) {
  document.title = 'Unlimited Power · Рейтинг команды';
  document.querySelectorAll('link[rel=stylesheet]').forEach(link => link.remove());
  const style = document.createElement('style');
  style.textContent = css + 'body{max-width:560px;margin:0 auto}button:disabled{opacity:.55}button:focus-visible{outline:2px solid white}';
  document.head.append(style);
  document.body.innerHTML = markup + '<div id="results" role="status" aria-live="polite">Загружаем рейтинг…</div>';
  await window.upTelegramReady;
  const app = window.Telegram?.WebApp;
  app?.ready();
  app?.expand();
  const results = element('results');
  if (!app?.initData) {
    results.textContent = 'Откройте рейтинг по кнопке в чате UP | КОМАНДА.';
    return;
  }
  try {
    const response = await fetch(endpoint, {
      method:'POST', credentials:'omit', headers:{'Content-Type':'text/plain;charset=utf-8'},
      body:JSON.stringify({action:'monthlyReport',initData:app.initData,month}),
      signal:AbortSignal.timeout(25000)
    });
    const data = await response.json();
    if (!data.ok) {
      results.textContent = data.error === 'Профиль не найден.' ? 'Рейтинг доступен участникам чата UP | КОМАНДА.' : 'Откройте рейтинг заново через Telegram.';
      return;
    }
    element('month-label').textContent = data.label;
    const posts = element('postsBtn');
    const followers = element('followersBtn');
    function select(publications) {
      posts.setAttribute('aria-pressed',String(publications));
      followers.setAttribute('aria-pressed',String(!publications));
      drawRows(publications ? data.publications : data.followers);
    }
    posts.disabled = false;
    followers.disabled = false;
    posts.addEventListener('click',() => select(true));
    followers.addEventListener('click',() => select(false));
    select(true);
  } catch {
    results.textContent = 'Не удалось загрузить рейтинг. Попробуйте открыть его снова.';
  }
}
