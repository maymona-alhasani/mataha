// نقل التقدّم مشفّرًا بين الطالبات والمعلمة عبر وسيطين عامين. المفتاح في الرابط بعد # ولا يصل إلى أي خادم، ولا تُحفظ الرسائل فيهما.
const URLS=['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'];
export const room=()=>(location.hash.match(/r=([a-z0-9]{16})/)||[])[1]||'';
export const newRoom=()=>[...crypto.getRandomValues(new Uint8Array(16))].map(n=>'abcdefghjkmnpqrstuvwxyz23456789ab'[n&31]).join('');
const te=new TextEncoder(),td=new TextDecoder(),sha=s=>crypto.subtle.digest('SHA-256',te.encode(s));
export async function connect(r,{me='s',on,state}){
  const topic='mt4/'+[...new Uint8Array(await sha('topic:'+r))].slice(0,14).map(b=>b.toString(16).padStart(2,'0')).join('');
  const key=await crypto.subtle.importKey('raw',await sha('key:'+r),'AES-GCM',false,['encrypt','decrypt']);
  const m=await import('https://cdn.jsdelivr.net/npm/mqtt@5.10.1/dist/mqtt.esm.js'),mq=m.default||m;
  const up=new Set(),tell=()=>state?.(up.size>0),inn=topic+(me=='t'?'/s':'/t'),out=topic+(me=='t'?'/t':'/s');
  const send=async o=>{const iv=crypto.getRandomValues(new Uint8Array(12)),d=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,te.encode(JSON.stringify(o)))),b=new Uint8Array(12+d.length);b.set(iv);b.set(d,12);cs.forEach(c=>c.connected&&c.publish(out,b))};
  const cs=URLS.map((u,i)=>{const c=mq.connect(u,{connectTimeout:12000,reconnectPeriod:5000,keepalive:30});
    c.on('connect',()=>c.subscribe(me=='t'?[inn,out]:inn,()=>{up.add(i);tell();on?.({up:1})}));c.on('close',()=>{up.delete(i);tell()});c.on('error',()=>{});
    c.on('message',async(tp,p)=>{try{const b=new Uint8Array(p),o=JSON.parse(td.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},key,b.slice(12))));on?.(tp==out?{tl:1,go:o.go}:o)}catch(e){}});return c});
  return{send,close:()=>cs.forEach(c=>c.end(true))}}
