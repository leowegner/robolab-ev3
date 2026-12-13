const $=s=>document.querySelector(s),edit=$('textarea'),slot=$('#slot'),side=$('#side'),target=$('#target')
const names=['Dron','Semillas explosivas','Roca','Hojas','Raíces','Hormigas cortadoras','Hongo gigante','Enredo','Plataforma de investigación','Microhábitats','Ventana al pasado','Árbol veterano','Especie clave','Nuevas semillas','Arquitectura biocéntrica']
const fixed=[[329,392],[277,295],[162,267],[175,201],[226,186],[463,186],[489,186],[256,186],[281,186],[308,195],[374,247],[440,283],[549,249]]
const docks=[[543,194],[353,277],[414,390]]
let order=JSON.parse(localStorage.bioDocks||'[13,14,15]'),frame,url
const options=names.map((name,i)=>'<option value="'+(i+1)+'">'+String(i+1).padStart(2,'0')+' · '+name+'</option>')
target.innerHTML=options.join('')
function drawDocks(){
 $('#docks').innerHTML=['Superior derecho','Central','Inferior'].map(name=>'<label>'+name+'<select>'+options.slice(12).join('')+'</select></label>').join('')
 document.querySelectorAll('#docks select').forEach((el,i)=>{
 el.value=order[i]
 el.onchange=()=>{
 const j=order.indexOf(+el.value)
 ;[order[i],order[j]]=[order[j],order[i]]
 localStorage.bioDocks=JSON.stringify(order)
 drawDocks();update()
 }
 })
}
function origin(){return side.selectedIndex?[1962,963,180]:[400,963,0]}
function pinMap(){
 const [x,y]=origin(),dest=[]
 $('#pins').innerHTML=fixed.concat(docks).map(([u,v],i)=>{
 const num=i<10?i+1:i<13?i:order[i-13]
 const px=Math.round(171+(u-141)*2020/425),py=Math.round((v-169)*1143/241)
 const active=num===+target.value
 if(active)dest.push('Δx '+(px-x)+' mm · Δy '+(y-py)+' mm')
 return '<g transform="translate('+px+' '+py+')"><rect x="-51" y="-51" width="102" height="102" rx="'+(i>=13?15:51)+'" fill="'+(active?'#ffbf63':i>=13?'#87e2cc':'#d9faac')+'"/><text y="19">'+String(num).padStart(2,'0')+'</text></g>'
 }).join('')
 $('#distance').textContent='Desde la salida hasta la referencia aproximada · '+dest.join(' / ')
}
function position([x,y,a]){$('#ev').setAttribute('transform','translate('+x+' '+y+') rotate('+a+')')}
const key=()=> 'bioProgram'+slot.selectedIndex
function update(){
 cancelAnimationFrame(frame)
 localStorage[key()]=JSON.stringify([edit.value,side.selectedIndex,target.value])
 pinMap()
 position(origin())
 $('#trail').removeAttribute('d')
 $('#msg').textContent='Edita el programa y simula la salida.'
 URL.revokeObjectURL(url)
 url=URL.createObjectURL(new Blob([setup,edit.value,'\n'],{type:'text/plain'}))
 $('#save').href=url
}
function loadSlot(){
 const [code,s,t]=JSON.parse(localStorage[key()]||'null')??['# Ida y vuelta\nrobot.straight(600)\nrobot.straight(-600)',slot.selectedIndex%2,slot.selectedIndex%2?'15':'1']
 edit.value=code;side.selectedIndex=s;target.value=t;update()
}
slot.onchange=loadSlot
edit.oninput=target.onchange=side.onchange=update
drawDocks();loadSlot()
$('#run').onclick=()=>{
 update()
 let commands
 try{commands=parse(edit.value)}catch(e){$('#msg').textContent=e.message;return}
 let [x,y,a]=origin(),path=[[x,y,a]],length=0
 for(const c of commands){
 if(typeof c==='string')a+=Number(c)
 else{x+=Math.cos(a*Math.PI/180)*c;y+=Math.sin(a*Math.PI/180)*c;length+=Math.abs(c)}
 path.push([x,y,a])
 if(x<0||y<0||x>2362||y>1143){$('#msg').textContent='El eje sale de la mesa en el movimiento '+(path.length-1)+'.';return}
 }
 $('#trail').setAttribute('d','M'+path.map(([x,y])=>x+' '+y).join(' L'))
 let index=0,from=performance.now()
 function animate(t){
 const p=path[index],q=path[index+1],f=Math.max(0,Math.min(1,(t-from)/(180+Math.abs(+commands[index])*1.8)))
 position(p.map((v,k)=>v+(q[k]-v)*f))
 $('#msg').textContent='Movimiento '+(index+1)+' de '+commands.length
 if(f===1){index++;from=t}
 if(index<commands.length)frame=requestAnimationFrame(animate)
 else $('#msg').textContent='Recorrido '+length+' mm · Final en ('+Math.round(x)+', '+Math.round(1143-y)+') mm'
 }
 frame=requestAnimationFrame(animate)
}
let remaining=150000,deadline=0,interval
function tick(){
 if(deadline)remaining=Math.max(0,deadline-Date.now())
 const seconds=Math.ceil(remaining/1000)
 $('#time').textContent=[Math.floor(seconds/60),seconds%60].map(v=>String(v).padStart(2,'0')).join(':')
 if(!remaining){clearInterval(interval);deadline=0;$('#start').textContent='Otra ronda'}
}
$('#start').onclick=()=>{
 if(deadline){tick();clearInterval(interval);deadline=0;if(remaining)$('#start').textContent='Continuar'}
 else{deadline=Date.now()+(remaining||150000);interval=setInterval(tick,200);$('#start').textContent='Pausa';tick()}
}
$('#again').onclick=()=>{clearInterval(interval);deadline=0;remaining=150000;$('#start').textContent='Iniciar ronda';tick()}
