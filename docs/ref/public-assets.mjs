// The registry, variety catalogue and efficacy database use bounded downloads.
// Retry a broken part independently and check its digest before displaying any records.
const packs={"efficacy-data.json": [["packs/efficacy-data-0.bin", "2b2cb3dd0c237b4ac6d8617c5e451132f04a4f542ace14ba4655d06fc86ee1f7"], ["packs/efficacy-data-1.bin", "2912699f53fd6eb611c905bc75f3d3ed7b925e61d62e9641c434411d23969023"], ["packs/efficacy-data-2.bin", "0addc8f63796fdb69562c4aead0808509ebe96f013879ab472444f6fe8e723d0"], ["packs/efficacy-data-3.bin", "1cf39a90ead83a353ce26d079d753aa12ff50006828ef2c68ca1a2a0fb3c249c"], ["packs/efficacy-data-4.bin", "8c6f5c0ccab0f0a0d9fd0e1334c2a08bd051b9c25832d038906fb5d132d47a16"], ["packs/efficacy-data-5.bin", "3a1b3d5ae1da95999c9127f511e7850f2beee08cf24b8387bdcdbf813fc62784"], ["packs/efficacy-data-6.bin", "fd7509d66338a5ba64acc20c286cd0424b1e98ddf51048f0bd95d6526589b22b"], ["packs/efficacy-data-7.bin", "30bd8652dc69a0839e98d463d4e42f5bf9829dfc4e1885ee3e91b6e8b8c08ede"], ["packs/efficacy-data-8.bin", "bb139c36fc03c7e132db89abf9875558ca19649cb8ceb59513ff9b3c9b606c8e"], ["packs/efficacy-data-9.bin", "9672a7be376bc4d19c9619360cedc9cbbfd8495eb9cd464e1e7354e30b16f898"], ["packs/efficacy-data-10.bin", "9eb24c694dac1d8071af6dd801c7292c0eee27ac27ff0f2aec4edd8f3735d185"], ["packs/efficacy-data-11.bin", "d85d489ffde24fd8d95846475ec2c1fce7d42bde917a7b2a105ee7baeb3e2351"]], "data/registry-edition.json": [["packs/registry-edition-0.bin", "062c73e869b29f42adbd378ed3c91efc44f29bfdc4d9aa8174430e85d6d8f4d1"]], "varieties.json": [["packs/varieties-0.bin", "d2a653321f7a1d8c43f072a4c38099fde713491e1d64b5a58cef00b268c0cecd"], ["packs/varieties-1.bin", "beadf93c0014a74f93c6e2e73d787d6813a18afee170379d080a7ffa4b777655"]]};
const version='94e58412f30a73b7';
const asset=path=>new URL(path+'?v='+version,import.meta.url);
// A slow connection can take minutes to finish a block. Only time out a stalled read.
async function download(url) {
  const controller=new AbortController();
  let timer;
  function reset() {
    clearTimeout(timer);
    timer=setTimeout(()=>controller.abort(),90000);
  }
  reset();
  try {
    const response=await fetch(url,{signal:controller.signal});
    if (!response.ok) throw Error('HTTP '+response.status);
    const reader=response.body.getReader();
    const chunks=[];
    for (;;) {
      const {value,done}=await reader.read();
      if (done) return new Blob(chunks).arrayBuffer();
      chunks.push(value);
      reset();
    }
  } finally {
    clearTimeout(timer);
  }
}
async function part(path,digest) {
  for (let n=0;n<3;n++) {
    try {
      const url=asset(path);
      if(n)url.searchParams.set('attempt',n);
      const bytes=await download(url);
      const hash=await crypto.subtle.digest('SHA-256',bytes);
      if(Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('')!==digest)
        throw Error('Получена неполная часть справочника.');
      return bytes;
    } catch(e) {
      if (n===2) throw e;
      await new Promise(r=>setTimeout(r,500*(n+1)));
    }
  }
}
export async function readPublic(path,options) {
  const name=path.split('?')[0].replace(/^\.\//,'');
  if (!Object.hasOwn(packs,name)) return fetch(asset(name),options);
  const manifest=packs[name];
  const chunks=new Array(manifest.length);
  let i=0;
  async function next() {
    while(i<chunks.length) {
      const j=i++;
      chunks[j]=await part(...manifest[j]);
    }
  }
  await Promise.all(Array.from({length:5},next));
  const stream=new Blob(chunks).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream,{headers:{'Content-Type':'application/json'}});
}
