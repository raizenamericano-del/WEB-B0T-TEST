import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {mkdtemp,readFile,rm,access,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {SessionManager} from '../src/session-manager.js';
import {DisconnectReason} from 'baileys';

const tick=()=>new Promise(r=>setImmediate(r));
test('pairing lifecycle, persisted settings and delete close socket',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'vo-life-'));
  const sockets=[];let saves=0;
  const authLoader=async()=>({state:{creds:{registered:false},keys:{get:async()=>({}),set:async()=>{}}},saveCreds:async()=>{saves++;}});
  const socketFactory=()=>{const sock={ev:new EventEmitter(),requestPairingCode:async phone=>{assert.equal(phone,'62812345678');return 'ABCD1234';},end:()=>{sock.ended=true;}};sockets.push(sock);return sock;};
  const manager=new SessionManager({dataDir:dir,socketFactory,authLoader});
  try {
    await manager.init(); await manager.add('62812345678'); await tick();
    const s=manager.get('62812345678');assert.equal(s.status,'connecting');
    sockets[0].ev.emit('connection.update',{qr:'fake'});await tick();
    assert.equal(s.status,'pairing');assert.equal(s.pairingCode,'ABCD1234');
    sockets[0].ev.emit('creds.update',{});await s.credsPending;assert.equal(saves,1);
    sockets[0].ev.emit('connection.update',{connection:'open'});assert.equal(s.status,'connected');assert.equal(s.pairingCode,null);
    await manager.update(s.phone,{autoRvo:true});const persisted=JSON.parse(await readFile(join(dir,'sessions.json'),'utf8'));assert.equal(persisted[0].settings.autoRvo,true);
    sockets[0].ev.emit('connection.update',{connection:'close',lastDisconnect:{error:{output:{statusCode:DisconnectReason.loggedOut}}}});assert.equal(s.status,'logged_out');
    await manager.remove(s.phone);assert.equal(sockets[0].ended,true);assert.deepEqual(JSON.parse(await readFile(join(dir,'sessions.json'),'utf8')),[]);
    await assert.rejects(access(join(dir,'auth','62812345678')));
  } finally {for(const s of manager.sessions.values())clearTimeout(s.retryTimer);await rm(dir,{recursive:true,force:true});}
});
test('manager restores settings from volume without losing isolation',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'vo-restore-'));
  await writeFile(join(dir,'sessions.json'),JSON.stringify([{phone:'62812345678',settings:{autoRvo:true,autoDownload:false}}]));
  const manager=new SessionManager({dataDir:dir,authLoader:async()=>({state:{creds:{registered:true},keys:{get:async()=>({}),set:async()=>{}}},saveCreds:async()=>{}}),socketFactory:()=>({ev:new EventEmitter(),end(){}})});
  try {await manager.init();await tick();assert.equal(manager.get('62812345678').settings.autoRvo,true);assert.equal(manager.get('62812345678').settings.autoDownload,false);}
  finally {await rm(dir,{recursive:true,force:true});}
});
