import {matchesSource} from './efficacy-sources.mjs?v=423a34167a2df07f';

export function checkDetails(check, sources, filter, esc) {
  if (!check) return '';
  const findings = check.findings.filter(f => matchesSource(sources[f.source], filter));
  const showAudit = filter === 'all';
  if (!showAudit && !findings.length) return '';
  const link = (url, title) => /^https?:\/\//i.test(url)
    ? '<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(title)+'</a>' : esc(title);
  const papers = (check.papers || []).map(line => line.split(' · ').map(part =>
    /^https?:\/\//i.test(part) ? link(part,'Открыть источник') : esc(part)).join(' · '));
  return '<details class="efficacy-check"><summary>Проверка источников за декабрь</summary>'+
    (showAudit ? '<p><b>'+esc(check.status)+'</b></p>' : '')+
    (findings.length ? '<ul>'+findings.map(f => '<li><b>'+esc(f.kind)+'</b> · '+esc(f.scope)+
      '<br>'+esc(f.value)+(f.treatment ? '<br>'+esc(f.treatment) : '')+'<br>'+link(f.url,f.title)+
      (f.fullText ? ' · '+link(f.fullText,'Полный текст') : '')+'</li>').join('')+'</ul>' : '')+
    (showAudit && check.note ? '<p>'+esc(check.note)+'</p>' : '')+
    (showAudit && papers.length ? '<details><summary>Проверенные публикации ('+papers.length+
      ')</summary><ol>'+papers.map(p=>'<li>'+p+'</li>').join('')+'</ol></details>' : '')+'</details>';
}
