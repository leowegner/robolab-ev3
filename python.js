const setup='#!/usr/bin/env pybricks-micropython\nfrom pybricks.ev3devices import Motor\nfrom pybricks.parameters import Port\nfrom pybricks.robotics import DriveBase\nrobot = DriveBase(Motor(Port.B), Motor(Port.C), 56, 114)\n'
function parse(source=edit.value){
 let cmds=[],body=[],count=0
 function flush(){if(count&&!body.length)throw Error('Añade una instrucción con sangría al bucle.');while(count>0){cmds.push(...body);count--}body=[]}
 source.split('\n').forEach((raw,i)=>{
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
