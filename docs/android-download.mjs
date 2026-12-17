const form=document.querySelector('form'), pass=form.querySelector('input'), btn=form.querySelector('button');
const status=document.querySelector('#state'), progress=document.querySelector('progress'), save=document.querySelector('#save');
const from64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const utf=s=>new TextEncoder().encode(s);
const hash=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),b=>b.toString(16).padStart(2,'0')).join('');
let feed, busy=false, parts=new Map();
function say(text,error=false){
  status.textContent=text;status.toggleAttribute('data-error',error);
}
async function init(){
  const r=await fetch('./android-feed.json',{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(35000)});
  if(!r.ok)throw Error();
  const {body,signature}=await r.json(), raw=from64(body);
  const key=await crypto.subtle.importKey('spki',from64('MIIBojANBgkqhkiG9w0BAQEFAAOCAY8AMIIBigKCAYEAyYOKmw7/SA02xHWiw7UE4ERWxX/MnrDKZRlq3wZ+l42CloGjy5htW90yOo1zKfhTqesA9F2VXO71eYHEPG8za6R051A9ENni6vabcgqcmnEEtX+trKwja/s+GR5ReFUEDDMRZx3yj2X4ggLfqaSS/wIWYQgQQ7S0x6UYXC7TE35pr/Py9wt+DsVTNs678JYqPo0t1J405D4TW0o/JRqUFzEqkhW+KI8tPEcewJu0oFhVezv7D7gNaS2UzW6zm9e6AVQBFJFZfxXqGTIIsn4Hg4PRYDj2cCbwCGAO7oCbyV89+b/7PH3sL4Mp+VdKc6uXylP5sQcJS3M4bmxq4M+R1VfSeMxNXPGpXBaAzskbEHiftkmN1BaR9vf5H+8K9JWf6e4j1oHf2aZD8T0+jZdFp+LAQUjI9VUrKee2hRa4Q9/HtGbwc6KCOcUHXUoz2FpvFPDkc5QDo85ZO0hWLDluSCYsxkvWAPUGI6P7kv6tb1u9jRlMJ7eNwTvkLeqRXoWbAgMBAAE='),{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
  const data=new Uint8Array(await new Blob(['zr-feed-v1/',raw]).arrayBuffer());
  if(!await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,from64(signature),data))throw Error();
  const result=JSON.parse(new TextDecoder().decode(raw)), a=result.app;
  if(result.schema!==1||!Number.isSafeInteger(a.code)||!Number.isSafeInteger(a.bytes)||a.bytes<=16||a.bytes>52428800)throw Error();
  feed=result;
  document.querySelector('#version').textContent='Версия '+a.version+' · '+((a.bytes-16)/1048576).toLocaleString('ru',{maximumFractionDigits:1})+' МБ';
  document.querySelector('#notes').textContent=a.notes;
  btn.disabled=false;
  say('Пароль проверяется на этом устройстве. В приложении вводить его не нужно.');
}
async function unlock(password){
  const gate=feed.gate;
  const material=await crypto.subtle.importKey('raw',utf(password),'PBKDF2',false,['deriveKey']);
  const wrapper=await crypto.subtle.deriveKey({name:'PBKDF2',salt:from64(gate.salt),iterations:600000,hash:'SHA-256'},material,
    {name:'AES-GCM',length:256},false,['decrypt']);
  const secret=await crypto.subtle.decrypt({name:'AES-GCM',iv:from64(gate.iv),additionalData:utf('zr-android-download/v1')},wrapper,from64(gate.wrapped));
  return crypto.subtle.importKey('raw',secret,'AES-GCM',false,['decrypt']);
}
async function load(a){
  const step=128*1024, count=Math.ceil(a.bytes/step);
  const target='./android-'+a.code+'.bin?v='+a.digest.slice(0,16);
  const out=new Uint8Array(a.bytes);
  let current=0,received=0,stopped=false;
  progress.hidden=false;progress.value=0;
  function show(){
    progress.value=Math.floor(100*received/a.bytes);
    say('Загрузка · '+progress.value+' %. Оставьте страницу открытой.');
  }
  async function read(n){
    if(parts.has(n))return parts.get(n);
    const start=n*step,end=Math.min(start+step,a.bytes)-1;
    for(let attempt=0;attempt<4&&!stopped;attempt++){
      try{
        const r=await fetch(target+'&offset='+start+'&try='+attempt,{headers:{Range:'bytes='+start+'-'+end},
          credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(90000)});
        if(r.status===200&&n===0){
          const all=new Uint8Array(await r.arrayBuffer());
          if(all.length!==a.bytes)throw Error();
          for(let i=0;i<count;i++)parts.set(i,all.subarray(i*step,(i+1)*step));
          return parts.get(n);
        }
        if(r.status!==206||r.headers.get('Content-Range')!=='bytes '+start+'-'+end+'/'+a.bytes){
          await r.body?.cancel();throw Error();
        }
        const part=new Uint8Array(await r.arrayBuffer());
        if(part.length!==end-start+1)throw Error();
        parts.set(n,part);
        return part;
      }catch(e){
        if(attempt===3){stopped=true;throw e;}
        await new Promise(r=>setTimeout(r,750*(1+attempt)));
      }
    }
    throw Error();
  }
  async function worker(){
    while(!stopped&&current<count){
      const n=current++, part=await read(n);
      out.set(part,n*step);received+=part.length;show();
    }
  }
  show();
  const first=await read(current++);
  out.set(first);received+=first.length;show();
  await Promise.allSettled(Array.from({length:6},worker));
  if(received!==a.bytes)throw Error();
  parts.clear();
  if(await hash(out)!==a.digest)throw Error();
  return out;
}
form.onsubmit=async e=>{
  e.preventDefault();
  if(busy)return;
  busy=true;btn.disabled=true;pass.disabled=true;
  try{
    if(!feed){await init();btn.textContent='Скачать APK';return;}
    say('Проверяем пароль…');
    let key;
    try{key=await unlock(pass.value.trim());}
    catch{say('Пароль не подошёл. Проверьте ввод и попробуйте снова.',true);return;}
    finally{pass.value='';}
    const a=feed.app;
    const payload=await load(a);
    say('Проверяем файл…');
    const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:from64(a.iv),additionalData:utf('zr-android-v1/'+a.code)},key,payload);
    if(await hash(data)!==a.sha256)throw Error();
    save.download='ZR-'+a.version+'.apk';
    save.href=URL.createObjectURL(new Blob([data],{type:'application/vnd.android.package-archive'}));
    save.hidden=false;
    form.querySelector('label').hidden=form.querySelector('.row').hidden=true;
    say('Файл проверен. Откройте его из загрузок телефона. Если скачивание не началось, нажмите кнопку ниже.');
    save.click();
  }catch{
    say('Не удалось получить полный выпуск. Проверьте соединение и повторите попытку.',true);
    btn.textContent=parts.size?'Продолжить загрузку':'Попробовать снова';
  }finally{busy=false;progress.hidden=true;btn.disabled=pass.disabled=false;if(!save.href)pass.focus();}
};
addEventListener('pagehide',()=>{
  pass.value='';
  if(save.href){
    URL.revokeObjectURL(save.href);
    save.removeAttribute('href');save.hidden=true;
    form.querySelector('label').hidden=form.querySelector('.row').hidden=false;
    say('Введите пароль для скачивания.');
  }
});
init().catch(()=>{say('Не удалось проверить выпуск. Повторите попытку.',true);btn.textContent='Повторить';btn.disabled=false;});