import { chromium } from 'playwright'; import sharp from 'sharp'; import fs from 'fs';
export const ouvrir=()=>chromium.launch({channel:'chrome'});
export async function tel(b,[w,h],opt={}){const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,isMobile:true,hasTouch:true,...opt});const p=await c.newPage();p.err=[];p.on('pageerror',e=>p.err.push('PAGE '+e.message));p.on('console',m=>m.type()=='error'&&p.err.push(m.text()));p.cdp=await c.newCDPSession(p);
 p.t=(type,pts)=>p.cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y],i)=>({x,y,id:i}))});
 p.doigt=async(x,y,ms=40)=>{await p.t('touchStart',[[x,y]]);await p.waitForTimeout(ms);await p.t('touchEnd',[])};
 p.glisse=async(pts,ms=160,lacher=true)=>{await p.t('touchStart',[pts[0]]);for(let i=1;i<pts.length;i++){const [x0,y0]=pts[i-1],[x1,y1]=pts[i];for(let k=1;k<=6;k++){await p.t('touchMove',[[x0+(x1-x0)*k/6,y0+(y1-y0)*k/6]]);await p.waitForTimeout(ms/6)}}if(lacher)await p.t('touchEnd',[])};
 p.tape=async(sel,o={})=>{const l=typeof sel==='string'?p.locator(sel).first():sel.first();await l.waitFor({timeout:o.timeout??8000});await l.scrollIntoViewIfNeeded();const r=await l.boundingBox();await p.doigt(r.x+r.width/2,r.y+r.height/2)};
 return p}
export const mesure=p=>p.evaluate(()=>{const v=e=>{const r=e.getBoundingClientRect();const s=getComputedStyle(e);return r.width>1&&r.height>1&&s.visibility!='hidden'&&+s.opacity>0};
 const cache=e=>{for(let x=e;x;x=x.parentElement)if(getComputedStyle(x).clipPath==='inset(50%)')return true;return false};
 const feuille=document.querySelector('.feuille')||document;
 const cib=[...feuille.querySelectorAll('button,a,input,select,summary,[role=button]')].filter(v).filter(e=>!e.closest('[aria-hidden=true]')&&!cache(e)&&!e.closest('.en-ligne-droite'));
 const nom=e=>(e.ariaLabel||e.innerText||e.id||e.className.baseVal||e.className||e.tagName).toString().replace(/\s+/g,' ').slice(0,36);
 const petites=[],dehors=[],couverts=[];
 for(const e of cib){let r=e.getBoundingClientRect();const autre=e.closest('.couloir .casier:not(.devant)')&&!matchMedia('(min-width:700px)').matches;if(autre)continue;
  if(r.width<43.5||r.height<43.5)petites.push(nom(e)+` ${Math.round(r.width)}x${Math.round(r.height)}`);
  if(r.left<-0.5||r.right>innerWidth+0.5)dehors.push(nom(e));
  const x=r.left+r.width/2,y=r.top+r.height/2;if(x>0&&x<innerWidth&&y>0&&y<innerHeight){const q=document.elementFromPoint(x,y);if(q&&!e.contains(q)&&!q.contains(e))couverts.push(nom(e)+' <- '+nom(q))}}
 const textes=[];const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);while(w.nextNode()){const n=w.currentNode,e=n.parentElement;if(!n.textContent.trim()||!e||e.closest('script,style,[aria-hidden=true]')||!v(e)||cache(e))continue;const f=parseFloat(getComputedStyle(e).fontSize);if(f<13.9)textes.push(n.textContent.trim().slice(0,24)+' '+f.toFixed(1))}
 const el=document.querySelector('.ecran');
 return {large:Math.max(document.documentElement.scrollWidth-innerWidth,el?el.scrollWidth-el.clientWidth:0),haut:el&&!el.matches('.table')?el.scrollHeight-el.clientHeight:0,page:scrollY,petites,dehors,couverts,textes:[...new Set(textes)]}});
export const dire=(n,m,err=[])=>{const l=[];if(m.large>0)l.push('LARGE '+m.large);if(m.haut>0)l.push('defile '+m.haut);if(m.page)l.push('page bougee '+m.page);for(const k of['petites','dehors','couverts','textes'])if(m[k].length)l.push(k+': '+m[k].join(' | '));if(err.length)l.push('ERR '+[...new Set(err)].join(' | ').slice(0,400));console.log((l.length?'KO ':'OK ')+n+(l.length?'\n    '+l.join('\n    '):''))};
export async function planche(fichiers,sortie,h=844,parLigne=99){const lignes=[];for(let i=0;i<fichiers.length;i+=parLigne)lignes.push(fichiers.slice(i,i+parLigne));const comp=[];let y=0,W=0;for(const l of lignes){let x=0;for(const f of l){if(!fs.existsSync(f))continue;const im=await sharp(f).resize({height:h}).toBuffer({resolveWithObject:true});comp.push({input:im.data,left:x,top:y});x+=im.info.width+12}W=Math.max(W,x);y+=h+12}await sharp({create:{width:W,height:y,channels:3,background:'#fff'}}).composite(comp).jpeg({quality:86}).toFile(sortie)}
