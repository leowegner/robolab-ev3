# RoboLab para EV3

[Entrar al aula](https://leowegner.github.io/robolab-ev3/). Prueba las seis misiones en el simulador sin instalar nada. El progreso se guarda por navegador. El simulador representa movimientos ideales y reconoce un subconjunto de Python.

## Preparar el portátil del profesor

Necesitas un EV3 arrancado con la [microSD de EV3 MicroPython](https://docs.pybricks.com/en/v2.0/startbrick.html), Python 3.11 o posterior en el portátil e internet en ambos dispositivos de clase (iPad y portátil). El firmware original de LEGO por sí solo no ejecuta estos programas. Conecta el motor izquierdo a B y el derecho a C. El modelo usa ruedas de 56 mm y 114 mm entre centros.

1. Conecta el puerto USB del EV3 al portátil mediante un cable de datos. El EV3 debe aparecer como interfaz de red. Consulta [las instrucciones de red de ev3dev](https://www.ev3dev.org/docs/networking/) si no lo detecta.
2. [Descarga el proyecto](https://github.com/leowegner/robolab-ev3/archive/refs/heads/main.zip), descomprime el ZIP y abre una terminal en la carpeta que contiene puente.py.
3. En macOS o Linux, ejecuta una vez los siguientes comandos. Comprueba que identificas el robot antes de aceptar su clave SSH. Cierra la sesión con `exit`. Si el nombre no se resuelve, sustituye ev3dev.local por la IP USB del robot en ambos comandos de conexión.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install paramiko requests cryptography
ssh robot@ev3dev.local
```

En Windows usa `py -m venv .venv` y sustituye `.venv/bin/python` por `.venv\Scripts\python.exe`.

4. Al empezar cada clase ejecuta el puente e introduce la contraseña del robot en la terminal. Mantén la ventana abierta.

```sh
.venv/bin/python puente.py ev3dev.local
```

## Enviar desde el iPad o el portátil

1. Pulsa **Ejecutar** para simular. Revisa la distancia y despeja el recorrido.
2. Pulsa **Enviar al EV3**, introduce la clave que aparece en el portátil y pulsa **Subir programa**. El navegador recuerda la clave durante la sesión. Cada envío reemplaza `/home/robot/RoboLab/main.py`. Organiza turnos por robot y espera la confirmación. Si se pierde la respuesta, comprueba el archivo antes de volver a enviar.
3. En el EV3 abre **File Browser → RoboLab → main.py** y pulsa el botón central. El puente solo copia el programa. Si falla la conexión USB, vuelve a iniciar el puente.
4. Pulsa Ctrl+C en el portátil para cerrar la sesión. Cada inicio genera una clave nueva. No compartas la clave fuera del grupo.

El puente usa [ntfy.sh](https://docs.ntfy.sh/subscribe/api/) como intermediario externo. El servicio puede ver metadatos de conexión y almacenar temporalmente mensajes cifrados con AES-GCM. Evita datos personales en los ejercicios. La clave de clase y la contraseña SSH no se envían a ntfy. El puente admite solo avances, giros y bucles acotados, reconstruye el programa sin comentarios y lo transfiere por SFTP. No permite ejecutar Python arbitrario. La descarga local conserva los comentarios.
