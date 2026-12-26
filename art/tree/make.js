import {readFileSync,writeFileSync} from 'node:fs';
const R='/home/user/V4Seed/',O=process.argv[2];const {makeTree}=await import(R+'src/tree.js');const D=(await import(R+'src/story.js')).default;const {LOGOS,logoFile}=await import(R+'src/logos.js');const {ICONS,SIGNS}=await import(R+'src/icons.js');
const {BRANCHES}=await import(R+'src/tree.js');
const logos=Object.fromEntries(D.nets.filter(n=>BRANCHES.some(b=>b[0]===n.k)).map(n=>[n.k,readFileSync(R+'vendor/'+logoFile(LOGOS[n.id]),'utf8').trim()]));
const text={empty:'کیف پول اینجا رو می‌بینه: خالی',here:'پولت اینجاست',only:'فقط با آدرس، بدون کلمه و کلید',off:'خاموش',on:'روشن و زنده',two:'دو تیکه از سه تا کافیه',sign:'۲ امضا از ۳ تا کافیه'};
const from={words:D.words,bits:D.bits,logos,text};
const t=makeTree({...from,still:true});
const font=`@font-face{font-family:Vazirmatn;font-weight:100 900;src:url(data:font/woff2;base64,${readFileSync(R+'vendor/vazirmatn/fonts/webfonts/Vazirmatn[wght].woff2').toString('base64')})}`;
writeFileSync(O+'/sheet.html','<meta charset=utf-8><style>'+font+'</style><body style="margin:0;background:#12226a;display:grid;grid-template-columns:repeat(4,480px);gap:8px;color:#fff;font:600 16px Vazirmatn,sans-serif">'+t.names.map(n=>`<div style="position:relative;height:444px;background:radial-gradient(#2c48ac,#12226a);overflow:hidden">${t(n).svg}<b style="position:absolute;left:8px;top:4px">${n}</b></div>`).join(''));
let out='';try{out=readFileSync(O+'/page.html','utf8')}catch{}
if(out){const icon=k=>`<svg class="sign" viewBox="0 0 32 32"><path d="${SIGNS[k]??ICONS[k]}"/></svg>`;
const mark=readFileSync(R+'build.js','utf8').match(/const MARK = '(.*?)';/)[1];
const js=readFileSync(R+'src/tree.js','utf8').replace(/^export /gm,'');
writeFileSync(O+'/index.html',out.replace('/*FONT*/',()=>font).replace('/*TREE*/',()=>js+`\nconst FROM=${JSON.stringify(from).replaceAll('</','<\\/')};const SIGN=${JSON.stringify(Object.fromEntries(Object.entries({...ICONS,...SIGNS})))};`).replaceAll('%mark%',()=>mark).replace(/%s:(\w+)%/g,(_,k)=>icon(k)));}
