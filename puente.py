"""Puente de RoboLab para EV3 con MicroPython. Ejecutar en el portátil."""
import ast
import base64
import getpass
import hashlib
import json
import os
import secrets
import sys
import time

import paramiko
import requests
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

HEADER = """#!/usr/bin/env pybricks-micropython
from pybricks.ev3devices import Motor
from pybricks.parameters import Port
from pybricks.robotics import DriveBase
robot = DriveBase(Motor(Port.B), Motor(Port.C), 56, 114)
"""


def program(source):
    # Rebuild from permitted syntax only. Never run or forward arbitrary code.
    steps = 0

    def render(nodes, repeat=1, indent=''):
        nonlocal steps
        result = ''
        for node in nodes:
            if isinstance(node, ast.For) and not indent and not node.orelse:
                if not isinstance(node.target, ast.Name) or node.target.id != 'i':
                    raise ValueError()
                call = node.iter
                if not isinstance(call, ast.Call) or not isinstance(call.func, ast.Name) or call.func.id != 'range' or call.keywords:
                    raise ValueError()
                arg, = call.args
                count = ast.literal_eval(arg)
                if type(count) is not int or not 1 <= count <= 9:
                    raise ValueError()
                result += f'for i in range({count}):\n' + render(node.body, count, '    ')
            elif isinstance(node, ast.Expr) and isinstance(node.value, ast.Call):
                call = node.value
                func = call.func
                if not isinstance(func, ast.Attribute) or not isinstance(func.value, ast.Name) or func.value.id != 'robot' or func.attr not in ('straight', 'turn') or call.keywords:
                    raise ValueError()
                arg, = call.args
                value = ast.literal_eval(arg)
                if type(value) is not int or abs(value) > 999:
                    raise ValueError()
                steps += repeat
                result += f'{indent}robot.{func.attr}({value})\n'
            else:
                raise ValueError()
        return result

    body = render(ast.parse(source).body)
    if not 1 <= steps <= 20:
        raise ValueError()
    return HEADER + body


def listen(save):
    key = secrets.token_hex(10)
    digest = lambda s: hashlib.sha256(s.encode()).digest()
    cipher = AESGCM(digest(key))
    topic = 'https://ntfy.sh/ev3-' + digest('topic' + key).hex()[:32]
    seen = set()
    print('Clave de clase:', key, flush=True)
    while True:
        try:
            with requests.get(topic + '/json?since=30s', stream=True, timeout=70) as stream:
                stream.raise_for_status()
                for line in stream.iter_lines(chunk_size=1):
                    event = json.loads(line)
                    if event.get('event') != 'message':
                        continue
                    try:
                        data = base64.b64decode(event['message'])
                        nonce = data[:12]
                        source = cipher.decrypt(nonce, data[12:], b'code').decode()
                        if nonce in seen:
                            continue
                        seen.add(nonce)
                        code = program(source)
                    except Exception:
                        continue
                    try:
                        save(code)
                        answer = b'ok'
                        print('Guardado en RoboLab/main.py', flush=True)
                    except Exception as error:
                        print('Error de transferencia:', error)
                        answer = b'error'
                    iv = os.urandom(12)
                    reply = iv + cipher.encrypt(iv, answer, nonce)
                    requests.post(topic + '-ack', data=base64.b64encode(reply), timeout=10).raise_for_status()
        except requests.RequestException as error:
            print('Reconectando:', error)
            time.sleep(5)


def main():
    host = sys.argv[1] if len(sys.argv) > 1 else 'ev3dev.local'
    with paramiko.SSHClient() as client:
        client.load_system_host_keys()
        client.connect(host, username='robot', password=getpass.getpass('Contraseña del EV3: '), timeout=12, look_for_keys=False, allow_agent=False)
        client.get_transport().set_keepalive(20)
        with client.open_sftp() as sftp:
            folder = '/home/robot/RoboLab'
            try:
                sftp.stat(folder)
            except FileNotFoundError:
                sftp.mkdir(folder)

            def save(code):
                tmp = folder + '/.upload-' + secrets.token_hex(6)
                with sftp.open(tmp, 'w') as script:
                    script.write(code)
                sftp.chmod(tmp, 0o755)
                sftp.posix_rename(tmp, folder + '/main.py')

            listen(save)


if __name__ == '__main__':
    main()
