// The registry, variety catalogue and efficacy database use bounded downloads.
// Retry a broken part independently and check its digest before displaying any records.
const packs={"efficacy-data.json": [["packs/efficacy-data-0.bin", "a7908632094657ad4c22dd84e045c16293bb7183857b229812baaf0cf7693abe", 1048576], ["packs/efficacy-data-1.bin", "df15921b147dc7904c41c44c15f5772dfd41729506a5cc5c6af8e330492dfd35", 1048576], ["packs/efficacy-data-2.bin", "28532bbc9636ba56aa3817275a8d9974c37d41082d457aeb6d84687841908783", 1048576], ["packs/efficacy-data-3.bin", "6b289c6260382b4885e959c009ed65be226f6eb27083ca4205ffdd6c99e97679", 1048576], ["packs/efficacy-data-4.bin", "1921a6dc56447918810a3d72ab40a999f18f89ba36708c2c6a7667009b452527", 1048576], ["packs/efficacy-data-5.bin", "10e9ec5d7bca46bf55f5f6c93097898db6e79a325c50adaa45c99f25b1adc1b7", 1048576], ["packs/efficacy-data-6.bin", "bebef81b28c6afc7ef0703d48c55a2b524c38bc9b9e57847deb345e2a40f789e", 1048576], ["packs/efficacy-data-7.bin", "fa4a98ab06a8c945bf8c8e3e9e37e87074007e93f62b7c615ebc7cbe5da27817", 1048576], ["packs/efficacy-data-8.bin", "c2af5ba6ec54fcc9ca8c421f324d69a8e0780bd9e97fd135ccc6cf47d864ed24", 1048576], ["packs/efficacy-data-9.bin", "5a4c56de79f4613bd0a4a36ad5f889f36948cb893870cba9db75d6bbc0e21a36", 1048576], ["packs/efficacy-data-10.bin", "aa9f5f22a5225fe9d47de206012005b141bb2b028b9193910b931f3d7a696ab1", 1048576], ["packs/efficacy-data-11.bin", "f3cfbab9369d4ae7b45466431116f3e0d54bcf5c2769ba3a09c123fbdd4b40d2", 954613]], "dv-local.json": [["packs/dv-local-0.bin", "0348704583d1b5bfe5a0e7350828d5fca7915e75824f5c48a892f743f8935cc3", 416812]], "data/registry-edition.json": [["packs/registry-edition-0.bin", "062c73e869b29f42adbd378ed3c91efc44f29bfdc4d9aa8174430e85d6d8f4d1", 1007973]], "varieties.json": [["packs/varieties-0.bin", "d2a653321f7a1d8c43f072a4c38099fde713491e1d64b5a58cef00b268c0cecd", 1048576], ["packs/varieties-1.bin", "beadf93c0014a74f93c6e2e73d787d6813a18afee170379d080a7ffa4b777655", 202600]]};
const version='423a34167a2df07f';
const asset=path=>new URL(path+'?v='+version,import.meta.url);
// A slow connection can take minutes to finish a block. Only time out a stalled read.
async function download(url,range,stall) {
  const controller=new AbortController();
  let timer;
  function reset() {
    clearTimeout(timer);
    timer=setTimeout(()=>controller.abort(),stall);
  }
  reset();
  try {
    const response=await fetch(url,{signal:controller.signal,
      ...(range?{headers:{Range:'bytes='+range.start+'-'+range.end}}:{})});
    if (!response.ok) throw Error('HTTP '+response.status);
    if(response.status===206 && (!range || response.headers.get('Content-Range')!==
      'bytes '+range.start+'-'+range.end+'/'+range.size)){
      await response.body?.cancel();
      throw Error('Сервер вернул другой фрагмент.');
    }
    const reader=response.body.getReader();
    const chunks=[];
    for (;;) {
      const {value,done}=await reader.read();
      if (done) return {bytes:await new Blob(chunks).arrayBuffer(),full:response.status===200};
      chunks.push(value);
      reset();
    }
  } finally {
    clearTimeout(timer);
  }
}
// A stalled large response can fail repeatedly on the same connection.
// Keep verified boundaries on retry and still check the entire part's digest.
const step=128*1024;
async function ranges(url,size){
  const out=new Uint8Array(size);
  for(let start=0;start<size;start+=step){
    const end=Math.min(start+step,size)-1;
    url.searchParams.set('offset',start);
    for(let retry=0;retry<3;retry++){
      url.searchParams.set('retry',retry);
      try{
        const {bytes,full}=await download(url,{start,end,size},35000);
        if(full && bytes.byteLength===size)return bytes;
        if(full || bytes.byteLength!==end-start+1)throw Error('Неполный фрагмент.');
        out.set(new Uint8Array(bytes),start);
        break;
      }catch(e){
        if(retry===2)throw e;
        await new Promise(r=>setTimeout(r,400*(1+retry)));
      }
    }
  }
  return out.buffer;
}
async function part(path,digest,size,connection) {
  for (let n=0;n<3;n++) {
    try {
      const url=asset(path);
      if(n)url.searchParams.set('attempt',n);
      const bytes=size>step && connection.slow
        ?await ranges(url,size)
        :(await download(url,null,size>step?20000:90000)).bytes;
      const hash=await crypto.subtle.digest('SHA-256',bytes);
      if(Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('')!==digest)
        throw Error('Получена неполная часть справочника.');
      return bytes;
    } catch(e) {
      if(size>step)connection.slow=true;
      if (n===2) throw e;
      await new Promise(r=>setTimeout(r,500*(n+1)));
    }
  }
}
export async function readPublic(path,options) {
  const name=path.split('?')[0].replace(/^\.\//,'');
  if (!Object.hasOwn(packs,name)) return fetch(asset(name),options);
  const manifest=packs[name];
  const connection={slow:false};
  const chunks=new Array(manifest.length);
  let i=0;
  async function next() {
    while(i<chunks.length) {
      const j=i++;
      const [path,digest,size]=manifest[j];
      chunks[j]=await part(path,digest,size,connection);
    }
  }
  await Promise.all(Array.from({length:5},next));
  const stream=new Blob(chunks).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream,{headers:{'Content-Type':'application/json'}});
}
