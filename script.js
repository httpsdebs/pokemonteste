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
  [1,'Bulbasaur',['Planta','Veneno'],[45,49,49,65,65,45]],
  [2,'Ivysaur',['Planta','Veneno'],[60,62,63,80,80,60]],
  [3,'Venusaur',['Planta','Veneno'],[80,82,83,100,100,80]],
  [4,'Charmander',['Fogo'],[39,52,43,60,50,65]],
  [5,'Charmeleon',['Fogo'],[58,64,58,80,65,80]],
  [6,'Charizard',['Fogo','Voador'],[78,84,78,109,85,100]],
  [25,'Pikachu',['Elétrico'],[35,55,40,50,50,90]],
  [26,'Raichu',['Elétrico'],[60,90,55,90,80,110]],
  [133,'Eevee',['Normal'],[55,55,50,45,65,55]],
  [143,'Snorlax',['Normal'],[160,110,65,65,110,30]],
  [150,'Mewtwo',['Psíquico'],[106,110,90,154,90,130]],
  [151,'Mew',['Psíquico'],[100,100,100,100,100,100]],
  [376,'Metagross',['Aço','Psíquico'],[80,135,130,95,90,70]]
];
const colors={'Planta':'#79e7a4','Fogo':'#ff9c59','Elétrico':'#ffe45c','Normal':'#e5c4a5','Psíquico':'#f5a4ff','Aço':'#96ccfd'};
const get=id=>document.getElementById(id);
const card=get('card'), filter=get('filter'), collection=get('collection');
const elements=get('elements'), elementCtx=elements.getContext('2d');
const dialog=get('dialog'), second=get('second');
let active=0, tilt=[0,0], orientation=null;
function showArt(creature){
  const art=get('art');
  const [id,name]=creature;
  const sprite=new Image();
  sprite.alt=name;
  sprite.decoding='async';
  let animated=!reduced.matches;
  sprite.addEventListener('error',()=>{
    if(!sprite.isConnected) return;
    if(animated){
      animated=false;
      sprite.src='./sprites/'+id+'.png';
      return;
    }
    const label=document.createElement('span');
    label.textContent=name;
    art.replaceChildren(label);
  });
  sprite.src='./sprites/'+id+(animated?'.gif':'.png');
  art.replaceChildren(sprite);
}
const labels=['PS','Ataque','Defesa','Ataque especial','Defesa especial','Velocidade'];
const flip=get('flip'), back=get('back');
const turntable=card.parentElement;
function turn(showBack){
  turntable.classList.toggle('flipped',showBack);
  flip.textContent=showBack?'Voltar à frente ↺':'Ver atributos ↻';
  flip.setAttribute('aria-expanded',String(showBack));
  back.inert=!showBack;
  card.inert=showBack;
  back.setAttribute('aria-hidden',String(!showBack));
  card.setAttribute('aria-hidden',String(showBack));
}
flip.addEventListener('click',()=>turn(!card.inert));
let cardReveal;
reduced.addEventListener('change',()=>cardReveal?.cancel());
function select(index){
  if(index!==active && !reduced.matches){
    cardReveal?.cancel();
    cardReveal=card.animate([
      {clipPath:'polygon(0 0,0 0,0 100%,0 100%)'},
      {clipPath:'polygon(0 0,76% 0,38% 100%,0 100%)',offset:.46},
      {clipPath:'polygon(0 0,100% 0,100% 100%,0 100%)'}
    ],{duration:440,easing:'ease-out'});
  }
  turn(false);
  active=index;
  const creature=creatures[index];
  get('number').textContent='#'+String(creature[0]).padStart(3,'0');
  get('name').textContent=creature[1];
  get('types').textContent=creature[2].join(' / ');
  get('back-name').textContent=creature[1];
  get('attributes').replaceChildren(...labels.flatMap((label,i)=>{
    const key=document.createElement('dt'), value=document.createElement('dd');
    key.textContent=label;
    value.textContent=creature[3][i];
    return [key,value];
  }));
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
    note.textContent='Arraste o dedo ou o ponteiro sobre a carta para mudar o reflexo.';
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
      const value=creature[3][index];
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
