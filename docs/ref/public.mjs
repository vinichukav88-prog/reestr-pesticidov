import {initHome} from './home.mjs?v=423a34167a2df07f';
import {initSelectFilters} from './search-filters.mjs?v=423a34167a2df07f';
import {initVarietyRegistry} from './variety-registry.mjs?v=423a34167a2df07f';
import {initRegistry} from './registry-ui.mjs?v=423a34167a2df07f';
import {initEfficacyTables} from './efficacy-tables.mjs?v=423a34167a2df07f';
import {initDv} from './efficacy-dv.mjs?v=423a34167a2df07f';
import {initClimateGuide} from './climate-guide.mjs?v=423a34167a2df07f';
import {sectionArt} from './section-landscapes.mjs?v=423a34167a2df07f';

const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const favoritesKey='pp-public-favorites-v1';
const publicData={products:[],registryFavorites:[]};
try {
  const saved=JSON.parse(localStorage.getItem(favoritesKey));
  if (Array.isArray(saved)) publicData.registryFavorites=saved.filter(x=>typeof x?.registration==='string'&&typeof x.name==='string');
} catch {}
let timer;
function toast(message){
  $('toast').textContent=message;
  $('toast').hidden=false;
  clearTimeout(timer);
  timer=setTimeout(()=>$('toast').hidden=true,3500);
}
function save(next) {
  publicData.registryFavorites=next.registryFavorites;
  registry.render('registry');
  try {localStorage.setItem(favoritesKey,JSON.stringify(publicData.registryFavorites));}
  catch {toast('Избранное сохранено только до закрытия страницы.');}
}
const views=['registry','efficacy-dv','efficacy-tables','varieties','climate-guide'];
const varieties=initVarietyRegistry({esc,navigate});
const registry=initRegistry({getData:()=>publicData,save,esc,toast,navigate,showProduct:(_,draft)=>{
  location.assign('./office.html#price?add='+encodeURIComponent(draft.registration));
}});
const tables=initEfficacyTables({esc,navigate});
const dv=initDv({esc,navigate});
const climate=initClimateGuide(esc);
const nav=document.querySelector('.ws-references');
nav.insertAdjacentHTML('beforeend','<button type="button" class="nav" data-view="climate-guide">Климатические сроки</button>');
const home=initHome(navigate,registry.productCount,true);
document.querySelector('#start .start-directory').insertAdjacentHTML('beforeend',
  '<a class="download-app" href="./android.html"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.7" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="3"/><path d="M12 6v8m-3-3 3 3 3-3m-4 7h2"/></svg><span><b>Скачать APK для Android</b><small>Реестр, таблицы и оценки ДВ без интернета · Скачивание по паролю</small></span><span aria-hidden="true">↓</span></a>');
nav.addEventListener('click',e=>{
  const button=e.target.closest('button[data-view]');
  if (button) navigate(button.dataset.view);
});
initSelectFilters(['#registry-group','.em-toolbar select','#compare-panel [data-add]','#climate-guide [name=district]','#climate-guide [name=place]','#climate-guide [name=species]'].join(','));
function navigate(view,selection){
  if (view!=='home'&&!views.includes(view)) {
    location.assign('./office.html#'+encodeURIComponent(view));
    return;
  }
  const hash=view==='home'?'':'#'+view;
  if (location.hash!==hash) history.pushState(null,'',hash||'./');
  document.body.dataset.view=view;
  for(const b of nav.querySelectorAll('[data-view]'))b.classList.toggle('active',b.dataset.view===view);
  const art=document.querySelector('.heading-landscape');
  art.dataset.section=view;
  art.innerHTML=sectionArt(view);
  registry.render(view,view==='registry'?selection:null);
  varieties.render(view);
  climate.render(view,view==='climate-guide'?selection:null);
  tables.render(view);
  dv.render(view,selection);
  home.render(view);
  window.scrollTo(0,0);
}
const fromLocation=()=>navigate(views.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'home');
window.addEventListener('popstate',fromLocation);
fromLocation();
$('opening').remove();

// A single, fixed public counter. Never send a query, an individual page, a cookie or a referrer.
async function visit() {
  const key='pp-visit-v1';
  let record;
  try {record=JSON.parse(sessionStorage.getItem(key));} catch {}
  if (!record || Date.now()-record.time>=1800000) {
    const counter=new URL('https://hitscounter.dev/api/hit');
    counter.search=new URLSearchParams({url:'https://vinichukav88-prog.github.io/reestr-pesticidov/',label:'Visits',icon:'eye',color:'#1d5142',style:'flat',tz:'Asia/Omsk'});
    const res=await fetch(counter,{credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000)});
    if (!res.ok) return;
    const match=(await res.text()).match(/<title>Visits: ([\d,]+)\s*\/\s*([\d,]+)<\/title>/);
    if (!match) return;
    record={today:Number(match[1].replaceAll(',','')),total:Number(match[2].replaceAll(',',''))};
  }
  if (![record.today,record.total].every(Number.isSafeInteger)) return;
  try {sessionStorage.setItem(key,JSON.stringify({...record,time:Date.now()}));} catch {}
  $('visits').textContent='Посещения за сегодня — '+record.today.toLocaleString('ru')+' · Всего — '+record.total.toLocaleString('ru');
  $('visits').hidden=false;
}
visit().catch(()=>{});
