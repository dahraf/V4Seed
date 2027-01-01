// Usage: bun art/story.js   -> writes src/story.js, the data of the picture on the page that teaches (learn.html).
import {phraseToSeed,checkPhrase,LANGUAGES,isWord} from '../src/phrase.js';
import {treeFromSeed,rowAt,pathTemplate,fillPath,formsOf} from '../src/engine.js';
import * as C from '../src/core.js';
import {likelyPaths} from '../src/search.js';
import {TRUST} from '../test/vectors.js';
import {createHash,createHmac} from 'node:crypto';
import fs from 'node:fs';
const words='shoot island position soft burden budget tooth cruel issue economy destroy above'.split(' ');
const phrase=words.join(' '),chk=checkPhrase(phrase),hex=b=>Buffer.from(b).toString('hex');
const mk=p=>{const s=phraseToSeed(phrase,p);return [hex(s),treeFromSeed(s,{entropy:chk.entropy,pass:p})]};
const [seed,t]=mk(''),[seed2,t2]=mk('Ali1370');
// PBKDF2 by hand from node HMACs, to record the real value between the rounds
const h=(k,d)=>createHmac('sha512',k).update(d).digest();
let u=h(phrase,Buffer.concat([Buffer.from('mnemonic'),Buffer.from([0,0,0,1])])),T=Buffer.from(u);
const marks=new Set();for(let i=0;i<48;i++)marks.add(Math.max(1,Math.round(2048**(i/47))));
const rounds=[];
for(let r=1;r<=2048;r++){if(r>1){u=h(phrase,u);for(let i=0;i<64;i++)T[i]^=u[i]}if(marks.has(r))rounds.push([r,hex(T)])}
if(hex(T)!==seed)throw 'pbkdf2';
const master=hex(h('Bitcoin seed',Buffer.from(seed,'hex')));
if(master.slice(0,64)!==hex(t.root.privateKey))throw 'master';
const master2=hex(h('Bitcoin seed',Buffer.from(seed2,'hex')));if(master2.slice(0,64)!==hex(t2.root.privateKey))throw 'master2';
const find=id=>C.findNetwork(id)??C.NETWORKS.find(n=>n.id===id);
const L=[['btc','BTC Bitcoin','segwit'],['btcw','BTC Bitcoin','wrapped'],['btct','BTC Bitcoin','taproot'],['eth','ETH Ethereum','legacy'],['bnb','BSC Binance Smart Chain','legacy','BNB Smart Chain'],['sol','SOL Solana',],['trx','TRX Tron','legacy'],['ton','TON TON',],['xrp','XRP Ripple','legacy'],['doge','DOGE Dogecoin','legacy'],['ltc','LTC Litecoin','segwit'],['bch','BCH Bitcoin Cash',],['atom','ATOM Cosmos Hub',],['xlm','XLM Stellar',],['near','NEAR NEAR',],['algo','ALGO Algorand',],['dash','DASH Dash',],['etc','ETC Ethereum Classic','legacy'],['xtz','XTZ Tezos',],['zec','ZEC Zcash',]];
const nets=[];
for(const [k,id,form0] of L){const n=find(id);if(!n){console.error('no',id);continue}
 const form=form0??formsOf(n)[0],p=fillPath(pathTemplate(n,form),0,0,0);
 const a=rowAt(t,n,form,p),b=rowAt(t2,n,form,p),v=TRUST.find(r=>r[0]===id&&r[1]===form&&r[2]===p);
 console.error(k,form,p,a.address,v?(v[3]===a.address?'VECTOR OK':'MISMATCH '+v[3]):'-');
 nets.push({k,id,name:id.split(' ').slice(1).join(' '),form,path:p,a:a.address,b:b.address,...(k==='eth'&&{priv:a.privateKey,pub:a.publicKey})})}
const eth=find('ETH Ethereum'),paths=likelyPaths(eth,'legacy').slice(0,29).map(x=>x.path);
const lost=26,tries=paths.map(p=>[p,rowAt(t,eth,'legacy',p).address]);console.error(paths.join(' '),tries[lost-1]);
// word 8 missing
const list=LANGUAGES.english.words,cand=[];
for(let i=0;i<2048;i++){const w=[...words];w[7]=list[i];if(checkPhrase(w.join(' ')).ok){const tt=treeFromSeed(phraseToSeed(w.join(' '),''));cand.push([i,list[i],rowAt(tt,eth,'legacy',paths[0]).address])}}
console.error(cand.length,cand.find(c=>c[1]==='cruel'));
// blocks
const rev=x=>Buffer.from(x,'hex').reverse(),le=n=>{const b=Buffer.alloc(4);b.writeUInt32LE(n);return b};
const d=b=>createHash('sha256').update(createHash('sha256').update(b).digest()).digest();
const B=[['00'.repeat(32),'4a5e1e4baab89f3a32518a88c31bc87f618f76673e2cc77ab2127b7afdeda33b',1231006505,2083236893],[,'0e3e2357e806b6cdb1f70b54c3a3a17b6714ee1f0e68bebb44a74b1efd512098',1231469665,2573394689]];
const blocks=[];let prev;
for(const [i,[p,m,time,nonce]] of B.entries()){const pr=p??prev,head=Buffer.concat([le(1),rev(pr),rev(m),le(time),le(0x1d00ffff),le(nonce)]);prev=Buffer.from(d(head)).reverse().toString('hex');blocks.push({n:i,prev:pr,merkle:m,time,nonce,hash:prev});console.error(prev)}
if(blocks[1].hash!=='00000000839a8e6886ab5951d76f411475428afc90947ee320161bbf18eb6048')throw 'b1';
blocks.push({n:2,prev:blocks[1].hash,time:1231469744,nonce:1639830024,hash:'000000006a625f06636b8bb6ac7b960a8d03705d1ace08b1a19da3fdcc99ddbd'});
const bits=[...chk.indexes].map(n=>n.toString(2).padStart(11,'0'));
fs.writeFileSync(import.meta.dir+'/../src/story.js','// Written by art/story.js. Every value was computed by V4Seed itself from the public sample words below. Never use these words or keys for real money.\nexport default '+JSON.stringify({words,indexes:chk.indexes,bits,seed,seed2,master,master2,rounds,nets,lost,tries,cand,blocks},null,1)+';\n');
