const $=s=>document.querySelector(s), edit=$('textarea'), modal=$('dialog')
const icons={map:'M3 5l6-3 6 3 6-3v17l-6 3-6-3-6 3z M9 2v17M15 5v17',book:'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',left:'M15 6l-6 6 6 6',right:'M9 6l6 6-6 6',code:'M6 7l-5 5 5 5m12-10 5 5-5 5M15 3L9 21',pad:'M7 6h10q4 0 5 12-1 5-6-1H8q-5 6-6 1Q3 6 7 6M6 12h4m-2-2v4m8-3h.1m2 2h.1',play:'M6 4l13 8-13 8z',reset:'M3 11a9 9 0 1 1 2 7M3 4v7h7',bulb:'M9 18c0-5-4-4-4-9a7 7 0 1 1 14 0c0 5-4 4-4 9zM10 22h4',send:'M2 10l20-8-8 20-3-9zM11 13L22 2'}
document.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin','<svg width="21" height="21" viewBox="0 0 24 24" fill="'+(el.id==='run'?'currentColor':'none')+'" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[el.dataset.icon]+'"/></svg>'))
const lessons=[
['¡En marcha!','Haz que el robot avance <b>300 mm</b> en línea recta hasta la meta.',[300], '# Avanza hasta la meta\nrobot.straight(150)','straight significa avanzar. Sustituye 150 por la distancia en milímetros. 300 mm son 30 cm.'],
['Marcha atrás','Retrocede <b>300 mm</b> sin girar.',[-300],'# Prueba un número negativo\nrobot.straight(100)','Coloca un signo menos delante de la distancia.'],
['Giro a la derecha','Avanza 200 mm, gira 90° a la derecha y avanza 150 mm.',[200,'90',150],'robot.straight(200)\nrobot.turn(45)\nrobot.straight(150)','turn recibe grados. Un cuarto de vuelta son 90°.'],
['Hacia la izquierda','Avanza 200 mm, gira 90° a la izquierda y avanza 150 mm.',[200,'-90',150],'robot.straight(200)\nrobot.turn(90)\nrobot.straight(150)','Para girar a la izquierda usa un ángulo negativo.'],
['Tres pasos','Usa un bucle para avanzar <b>3 veces</b> de 100 mm en 100 mm.',[100,100,100],'for i in range(2):\n    robot.straight(100)','El número en range indica cuántas veces se repite la línea con sangría.'],
['El cuadrado','Repite 4 veces un avance de 150 mm y un giro de 90° a la derecha.',[150,'90',150,'90',150,'90',150,'90'],'for i in range(3):\n    robot.straight(150)\n    robot.turn(60)','Un cuadrado tiene cuatro lados iguales. Al terminar debes mirar en la dirección inicial.']]
let n=0,frame,done=JSON.parse(localStorage.ev3done||'[]')
function progress(){
 $('#score').textContent=done.length+' de 6 misiones'
 $('#bars').innerHTML=lessons.map((_,j)=>done.includes(j)?'<i style="background:#20ac80"></i>':'<i></i>').join('')
}
function paint(){
 const parts=edit.value.split('\n')
 $('#lines').textContent=parts.map((_,j)=>j+1).join('\n')+'\n '
 $('#paint').innerHTML=parts.map(l=>l.replaceAll('&','&amp;').replaceAll('<','&lt;').replace(/#.*|\b(straight|turn|for|in|range)\b|-?\d+/g,x=>x.startsWith('#')?'<em>'+x+'</em>':isNaN(x)?'<u>'+x+'</u>':'<mark>'+x+'</mark>')).join('\n')+'\n '
 edit.onscroll()
}
edit.onscroll=()=>{$('#paint').scrollTop=$('#lines').scrollTop=edit.scrollTop;$('#paint').scrollLeft=edit.scrollLeft}
function trace(cmds){
 let x=n===1?400:n===5?175:100,y=[160,160,79,235,160,79][n],a=0
 return [[x,y,a],...cmds.map(c=>{
 if(typeof c==='string')a+=Number(c)
 else{x+=Math.cos(a*Math.PI/180)*c;y+=Math.sin(a*Math.PI/180)*c}
 return [x,y,a]})]
}
function move([x,y,a]){$('#bot').setAttribute('transform','translate('+x+' '+y+') rotate('+a+')')}
function status(msg,bad=false){$('#status').textContent=msg;$('#status').className=bad?'error':''}
function stop(){cancelAnimationFrame(frame);move(trace([])[0]);status('Listo para ejecutar');$('#run').disabled=false}
function load(j){
 n=j;modal.close();stop()
 const [title,goal,cmds,starter,hint]=lessons[n]
 $('#number').textContent='MISIÓN 0'+(n+1)+' / 06'
 $('h1').textContent=title;$('#goal').innerHTML=goal;$('#hint').textContent=hint;$('details').open=false
 $('#prev').disabled=!n;$('#next').disabled=n===5
 edit.value=localStorage['ev3code'+n]??starter;paint()
 const path=trace(cmds), [x,y]=path.at(-1)
 $('#route').setAttribute('d','M'+path.map(p=>p.slice(0,2).join(' ')).join(' L'))
 $('#flag').setAttribute('transform','translate('+x+' '+y+')')
 $('#length').setAttribute('x',250);$('#length').setAttribute('y',130)
 $('#length').textContent=[0,1,4].includes(n)?'300 mm':''
 progress()
}
edit.oninput=()=>{stop();paint();localStorage['ev3code'+n]=edit.value}
$('#prev').onclick=()=>load(n-1);$('#next').onclick=()=>load(n+1)
$('#reset').onclick=()=>{edit.value=lessons[n][3];edit.oninput()}
$('#rewind').onclick=stop
function parse(){
 let cmds=[],body=[],count=0
 function flush(){if(count&&!body.length)throw Error('Añade una instrucción con sangría al bucle.');while(count>0){cmds.push(...body);count--}body=[]}
 edit.value.split('\n').forEach((raw,i)=>{
 const l=raw.split('#')[0].trimEnd()
 if(!l)return
 if(!/^\s/.test(l))flush()
 const loop=l.match(/^for i in range\(([1-9])\):$/)
 if(loop){count=+loop[1];return}
 const m=l.match(/^( *)(?:robot\.)(straight|turn)\((-?(?:0|[1-9]\d{0,2}))\)$/)
 if(!m||m[1].length!==(count?4:0))throw Error('Revisa la línea '+(i+1)+' y su sangría. Consulta la guía.')
 ;(count?body:cmds).push(m[2]==='turn'?m[3]:+m[3])
 })
 flush()
 if(!cmds.length||cmds.length>20)throw Error('Escribe entre 1 y 20 movimientos.')
 return cmds
}
$('#run').onclick=()=>{
 stop()
 let cmds
 try{cmds=parse()}catch(e){return status(e.message,true)}
 const path=trace(cmds),fits=JSON.stringify(cmds)===JSON.stringify(lessons[n][2])&&(n<4||/^for /m.test(edit.value))
 $('#run').disabled=true;status('En movimiento…')
 let j=0,start=performance.now()
 function animate(t){
 const p=path[j],q=path[j+1],f=Math.min(1,Math.max(0,(t-start)/(250+Math.abs(+cmds[j])*4)))
 const pos=p.map((v,k)=>v+(q[k]-v)*f)
 move(pos)
 if(pos[0]<38||pos[0]>462||pos[1]<40||pos[1]>280){$('#run').disabled=false;return status('Fuera de pista. Revisa la distancia y el giro.',true)}
 if(f===1){start=t;j++}
 if(j<cmds.length)frame=requestAnimationFrame(animate)
 else{
 $('#run').disabled=false
 if(fits){if(!done.includes(n))done.push(n);localStorage.ev3done=JSON.stringify(done);progress();status('¡Misión completada!')}
 else status(n<2&&cmds.length===1&&typeof cmds[0]==='number'?'Has recorrido '+cmds[0]+' mm. El objetivo es '+lessons[n][2][0]+' mm.':'Revisa los pasos de la misión. Prueba la pista.',true)
 }}
 frame=requestAnimationFrame(animate)
}
function show(html){$('#content').innerHTML=html;modal.showModal()}
$('#close').onclick=()=>modal.close()
$('#missions').onclick=()=>{show('<h2>Misiones</h2>'+lessons.map(([title],j)=>'<button>0'+(j+1)+' · '+title+(done.includes(j)?' ✓':'')+'</button>').join(''));document.querySelectorAll('#content button').forEach((b,j)=>b.onclick=()=>load(j))}
const setup='#!/usr/bin/env pybricks-micropython\nfrom pybricks.ev3devices import Motor\nfrom pybricks.parameters import Port\nfrom pybricks.robotics import DriveBase\nrobot = DriveBase(Motor(Port.B), Motor(Port.C), 56, 114)\n'
$('#guide').onclick=()=>show('<h2>Guía Python</h2><p>El editor admite estas instrucciones de Pybricks para EV3, con números enteros y comentarios que empiezan por #.</p><pre>robot.straight(100)  # 10 cm adelante\nrobot.straight(-50)  # 5 cm atrás\nrobot.turn(90)       # derecha\nrobot.turn(-90)      # izquierda</pre><p>Un bucle repite las instrucciones con cuatro espacios de sangría. Prueba a cambiar el 2 por un 4.</p><pre>for i in range(2):\n    robot.straight(100)\n    robot.turn(90)</pre><p>Admite de 1 a 9 repeticiones y hasta 20 movimientos. Para completar cada misión sigue los pasos en el orden indicado.</p><b>Configuración automática</b><p>Motor izquierdo B, derecho C, ruedas de 56 mm y separación entre centros de 114 mm.</p><pre>'+setup+'</pre><p><a href="https://docs.pybricks.com/en/v2.0/robotics.html" target="_blank">Documentación de Pybricks</a></p>')
load(0)
