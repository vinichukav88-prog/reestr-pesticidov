import {initRegistry} from './registry-ui.mjs';

const favoritesKey = 'standalone-registry-favorites';
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);
const notice = document.querySelector('#toast');
let toastTimer;

function toast(message) {
  notice.textContent = message;
  notice.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { notice.hidden = true; }, 4500);
}

function getData() {
  try {
    const favorites = JSON.parse(localStorage.getItem(favoritesKey));
    return {registryFavorites: Array.isArray(favorites) ? favorites : []};
  } catch {
    return {registryFavorites: []};
  }
}

const render = initRegistry({
  getData, esc, toast,
  save(data) {
    try {
      localStorage.setItem(favoritesKey, JSON.stringify(data.registryFavorites));
    } catch {
      throw new Error('Не удалось сохранить избранное в браузере.');
    }
    render();
  },
});
document.querySelector('[data-close="registry-card"]').onclick = () =>
  document.querySelector('#registry-card').close();
window.addEventListener('storage', event => {
  if (event.key === favoritesKey || event.key === null) render();
});
document.querySelector('#start-note').hidden = true;
