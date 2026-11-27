import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SessionManager} from '../src/session-manager.js';
test('isolated message processing for each account and commands',async()=>{
  const manager=new SessionManager({dataDir:'./unused'});
  const a=manager.createSession('62811111111'),b=manager.createSession('62822222222');
  a.status=b.status='connected';const revealed=[],downloads=[];
  manager.reveal=async(s,vo,source)=>revealed.push([s.phone,vo.kind,source]);
  manager.download=async(s,url)=>downloads.push([s.phone,url]);
  const vo={key:{remoteJid:'62899999999@s.whatsapp.net',id:'x',fromMe:false},message:{viewOnceMessageV2:{message:{imageMessage:{}}}}};
  await manager.processMessage(a,vo,true);assert.equal(revealed.length,0);
  a.settings.autoRvo=true;const vo2={...vo,key:{...vo.key,id:'y'}};await manager.processMessage(a,vo2,true);assert.deepEqual(revealed[0],['62811111111','imageMessage','OTOMATIS']);
  await manager.processMessage(b,vo2,true);assert.equal(revealed.length,1);
  const reply={key:{remoteJid:vo.key.remoteJid,id:'cmd',fromMe:true},message:{extendedTextMessage:{text:'ambil',contextInfo:{stanzaId:'y'}}}};
  await manager.processMessage(a,reply,true);assert.deepEqual(revealed[1],['62811111111','imageMessage','PERINTAH']);
  await manager.processMessage(b,reply,true);assert.deepEqual(revealed[2],['62822222222','imageMessage','PERINTAH']);
  await manager.processMessage(a,{key:{remoteJid:'99@g.us',id:'group',fromMe:false},message:{conversation:'https://vt.tiktok.com/123'}},true);assert.equal(downloads.length,0);
  await manager.processMessage(a,{key:{remoteJid:'999@s.whatsapp.net',id:'link',fromMe:false},message:{conversation:'https://vt.tiktok.com/123'}},true);assert.equal(downloads.length,1);
});
