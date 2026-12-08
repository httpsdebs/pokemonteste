'use strict';

const source=fragmentHeader+`
uniform vec2 uTilt;
void main(){
  vec2 uv=gl_FragCoord.xy/uResolution;
  float micro=sin(uv.x*140.+uv.y*90.)*cos(uv.y*140.-uv.x*90.);
  float phase=uv.x*.44-uv.y*.35+dot(uTilt,vec2(.24,.39))+micro*.035;
  vec3 rainbow = 0.5 + 0.5 * cos(6.28318 * (phase + vec3(0.0, 0.33, 0.67)));
  vec2 cells=uv*vec2(79.,110.);
  float seed=hash(floor(cells));
  float glitter=step(.91,seed)*(1.-smoothstep(.04,.24,length(fract(cells)-.5)));
  glitter*=pow(.5+.5*sin(seed*81.+dot(uTilt,vec2(9.,12.))+uTime*.85),5.);
  float diagonal=uv.x+uv.y*.81-.91-dot(uTilt,vec2(.55,-.38));
  float specular=1.-smoothstep(.02,.22,abs(diagonal));
  float age=uTime-uClick.z;
  float flash=exp(-age*4.-distance(uv,uClick.xy)*7.);
  float vignette=1.-smoothstep(.25,.72,distance(uv,uPointer));
  vec3 col=vec3(.025,.044,.078)+rainbow*(.19+.37*specular+.08*micro)*(.75+.25*vignette);
  col+=glitter*vec3(1.,.91,.63)+specular*.15+flash*.13;
  fragColor=vec4(col,1.);
}`;

const creatures=[
  [1,'Bulbasaur',['Planta','Veneno'],null,[45,49,49,65,65,45]],
  [2,'Ivysaur',['Planta','Veneno'],'pokemon-ivysaur.gif',[60,62,63,80,80,60]],
  [3,'Venusaur',['Planta','Veneno'],null,[80,82,83,100,100,80]],
  [4,'Charmander',['Fogo'],'gratis-png-charmander-pixel-art-pokemon-digital-art-pyssla-pokemon-thumbnail.png',[39,52,43,60,50,65]],
  [5,'Charmeleon',['Fogo'],null,[58,64,58,80,65,80]],
  [6,'Charizard',['Fogo','Voador'],null,[78,84,78,109,85,100]],
  [25,'Pikachu',['Elétrico'],'260s_25.jpg',[35,55,40,50,50,90]],
  [26,'Raichu',['Elétrico'],null,[60,90,55,90,80,110]],
  [133,'Eevee',['Normal'],'133.png',[55,55,50,45,65,55]],
  [143,'Snorlax',['Normal'],'687-6878838_pokmon-black-2-and-white-2-gif-snorlax.png',[160,110,65,65,110,30]],
  [150,'Mewtwo',['Psíquico'],'3.jpg',[106,110,90,154,90,130]],
  [151,'Mew',['Psíquico'],'6590f6e00ca8ae7957c2542099303153.gif',[100,100,100,100,100,100]],
  [376,'Metagross',['Aço','Psíquico'],'1.jpg',[80,135,130,95,90,70]]
];
const colors={'Planta':'#79e7a4','Fogo':'#ff9c59','Elétrico':'#ffe45c','Normal':'#e5c4a5','Psíquico':'#f5a4ff','Aço':'#96ccfd'};
const get=id=>document.getElementById(id);
const card=get('card'), filter=get('filter'), collection=get('collection');
const elements=get('elements'), elementCtx=elements.getContext('2d');
const dialog=get('dialog'), second=get('second');
let active=0, tilt=[0,0], orientation=null;
const artwork={
  1:'<path fill="#5cb873" d="M58 91Q57 54 92 28q18 22 28 22 14-8 33-10-1 34-29 51Z"/><path fill="#60d1b7" d="M43 128q-12-24 11-41l9-15 18 13q26-5 45 10l15-9 7 20q15 21 0 42l-6 12h-18l-2-15H76l-4 15H54l-5-20Z"/><path fill="#305f61" d="m69 112 9-6 7 11Zm57 3 10-6 4 11Z"/>',
  3:'<path fill="#66b884" d="M28 130q8-49 66-47 65 0 77 46l-13 31h-22l-9-16H69l-6 16H39Z"/><path fill="#fb91a7" d="M100 90Q57 88 42 56q35-14 51 13-8-35 16-49 21 22 5 50 22-23 54-12-15 31-58 33Z"/><circle cx="105" cy="76" r="13" fill="#ffe07d"/>',
  5:'<path fill="#ff7559" d="M66 61 111 39l-5 22q21 15 9 40l-11 17 8 27q28-3 46-22l12 12q-21 24-59 27H60l5-25-22-11 8-14 23 10 7-20q-31-8-23-30Z"/><path fill="#ffe28b" d="M157 130q-10-14 1-29l5 12 8-21q22 23-1 42Z"/>',
  6:'<path fill="#587baf" d="m94 104-58-56 8 40-21 38 41-10 26 25Zm18 0 48-62-4 44 24 29-34-5-26 34Z"/><path fill="#ffa66b" d="m83 69 9-29 14 19 21 10-5 22-17 10 16 43 32-14 8 10-39 23H72l6-26 13-35-20-15Z"/><path fill="#ffe17c" d="m151 134 1-21 10 8 9-14 3 20-15 14Z"/>',
  26:'<path fill="#f5aa50" d="m70 76-16-35 27 19 33-1 25-21-12 39q29 19 18 47-6 13-16 18l11 19h-31l-11-16-15 16H54l11-23q-22-20-14-42Z"/><path fill="#fff28c" d="m138 141 23-26-13 1 10-27 6 13 20-8-7 29-12-3-20 25Z"/><circle cx="66" cy="106" r="8" fill="#ffd354"/><circle cx="128" cy="106" r="8" fill="#ffd354"/>'
};
function vector(creature){
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 200 180');
  svg.setAttribute('aria-hidden','true');
  svg.innerHTML=artwork[creature[0]]||'<path fill="#87d5dc" d="M100 25 153 52 177 111 145 151 55 151 23 111 47 52Z"/><path fill="#132d49" d="M100 52 149 84 131 135 69 135 51 84Z"/><circle fill="#f9cf70" cx="100" cy="95" r="15"/>';
  return svg;
}
function showArt(creature){
  const art=get('art');
  art.replaceChildren();
  const file=creature[3];
  if (!file) {art.append(vector(creature));return;}
  const img=new Image();
  img.alt=creature[1];
  img.addEventListener('error',()=>{if(img.isConnected)img.replaceWith(vector(creature));});
  img.addEventListener('load',()=>{
    if(!img.isConnected || !file.endsWith('.gif') || !reduced.matches) return;
    const still=document.createElement('canvas');
    still.width=img.naturalWidth;
    still.height=img.naturalHeight;
    still.getContext('2d').drawImage(img,0,0);
    still.style.cssText='width:100%;height:100%;min-height:0;object-fit:contain';
    still.setAttribute('role','img');
    still.setAttribute('aria-label',creature[1]);
    img.replaceWith(still);
  });
  img.src='./exercicio3/img/'+encodeURIComponent(file);
  art.append(img);
}
function select(index){
  active=index;
  const creature=creatures[index];
  get('number').textContent='#'+String(creature[0]).padStart(3,'0');
  get('name').textContent=creature[1];
  get('types').textContent=creature[2].join(' / ');
  showArt(creature);
  collection.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.value)===active)));
  scene.redraw();
}
function list(){
  collection.replaceChildren();
  creatures.forEach((creature,index)=>{
    if(filter.value && !creature[2].includes(filter.value)) return;
    const item=document.createElement('li'), button=document.createElement('button');
    button.textContent=creature[1];
    button.value=index;
    button.setAttribute('aria-pressed',String(index===active));
    button.addEventListener('click',()=>select(index));
    item.append(button);
    collection.append(item);
  });
}
const scene=createScene({
  surface:card,sources:[source],
  update(state,dt){
    const target=orientation||state.pointer.map(value=>(value-.5)*2);
    tilt=tilt.map((value,i)=>reduced.matches?0:value+(target[i]-value)*(1-Math.exp(-12*dt)));
    state.uniforms.uTilt=tilt;
    card.style.setProperty('--rx',tilt[1]*13+'deg');
    card.style.setProperty('--ry',tilt[0]*15+'deg');
    fitCanvas(elements);
    const w=elements.width,h=elements.height;
    elementCtx.clearRect(0,0,w,h);
    elementCtx.fillStyle=colors[creatures[active][2][0]];
    for(let i=0;i<46;i++){
      const x=((i*73%199)/199+.017*Math.sin(i+state.time*.7))*w;
      const y=((i*47%163/163-state.time*(.012+.004*(i%4)))%1+1)%1*h;
      elementCtx.globalAlpha=.16+i%5*.085;
      elementCtx.fillRect(x,y,1.5+i%4,1.5+i%4);
    }
  },
  fallback(ctx,w,h,state){
    const gradient=ctx.createLinearGradient(0,0,w,h);
    gradient.addColorStop(0,'#16264a');
    gradient.addColorStop(.45,'#704772');
    gradient.addColorStop(1,'#184e64');
    ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
    glow(ctx,w*(.5+tilt[0]*.35),h*(.5-tilt[1]*.35),w*.65,'#efc67699');
    for(let i=0;i<80;i++) {
      ctx.fillStyle=i%3===0?'#fff6dca8':'#91e8fd59';
      ctx.fillRect((i*83%317)/317*w,(i*71%229)/229*h,2,2);
    }
  }
});
[...new Set(creatures.flatMap(creature=>creature[2]))].sort().forEach(type=>filter.add(new Option(type,type)));
filter.addEventListener('change',()=>{
  list();
  if(filter.value&&!creatures[active][2].includes(filter.value)){
    select(creatures.findIndex(c=>c[2].includes(filter.value)));
  }
});
list();
function fromHash(){
  const requested=creatures.findIndex(c=>c[1].toLowerCase()===location.hash.slice(1).toLowerCase());
  if(requested>=0){filter.value='';list();select(requested);}
  else select(active);
}
window.addEventListener('hashchange',fromHash);
reduced.addEventListener('change',()=>{showArt(creatures[active]);scene.redraw();});
fromHash();

function motion(event){
  if(event.beta==null || event.gamma==null) return;
  orientation=[clamp(event.gamma/32,-1,1),clamp((32-event.beta)/36,-1,1)];
  scene.redraw();
}
get('motion').addEventListener('click',async()=>{
  const button=get('motion'), note=get('note');
  if(button.getAttribute('aria-pressed')==='true'){
    window.removeEventListener('deviceorientation',motion);
    orientation=null;
    button.setAttribute('aria-pressed','false');
    button.textContent='Ativar inclinação do aparelho';
    note.textContent='Mova o ponteiro ou arraste sobre a carta.';
    scene.redraw();
    return;
  }
  try{
    const sensor=window.DeviceOrientationEvent;
    if(!sensor || (typeof sensor.requestPermission==='function' && await sensor.requestPermission()!=='granted')) throw Error();
    window.addEventListener('deviceorientation',motion);
    button.setAttribute('aria-pressed','true');
    button.textContent='Desativar inclinação do aparelho';
    note.textContent='Incline o aparelho para mover a carta.';
  }catch{
    note.textContent='Sensor indisponível. Use o ponteiro ou toque.';
  }
});
const labels=['PS','Ataque','Defesa','Ataque especial','Defesa especial','Velocidade'];
function bars(){
  const first=creatures[active], other=creatures[Number(second.value)];
  get('primary').textContent='Carta selecionada: '+first[1];
  get('stats').replaceChildren(...labels.map((label,index)=>{
    const entry=document.createElement('div');
    entry.className='stat';
    const heading=document.createElement('strong');
    heading.textContent=label;
    entry.append(heading);
    for(const creature of [first,other]){
      const value=creature[4][index];
      const text=document.createElement('span');
      text.textContent=creature[1]+' · '+value;
      const track=document.createElement('div'), bar=document.createElement('b');
      track.className='track';
      track.setAttribute('aria-hidden','true');
      bar.style.width=value/255*100+'%';
      track.append(bar);
      entry.append(text,track);
    }
    return entry;
  }));
}
second.addEventListener('change',bars);
get('compare').addEventListener('click',()=>{
  second.replaceChildren(...creatures.flatMap((creature,index)=>index===active?[]:[new Option(creature[1],index)]));
  bars();
  dialog.showModal();
});
