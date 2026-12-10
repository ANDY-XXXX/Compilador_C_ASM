# ASM Studio

Escribe C/C++ y ve el **ensamblador**, el **codigo maquina (hex)** y el **binario** para x86-64, RISC-V 32/64, ARM 32/64 y MIPS.
Inspirado en la arquitectura de [Compiler Explorer](https://github.com/compiler-explorer/compiler-explorer) (BSD-2): el navegador envia el codigo a un servidor que ejecuta compiladores reales y devuelve la salida ya procesada. Interfaz y codigo son propios.

## Ejecutar (opcion A, la mas facil: Docker)
1. Instala Docker Desktop.
2. En esta carpeta: `docker compose up --build`
3. Abre http://localhost:3000

## Ejecutar (opcion B: Linux o WSL en Windows)
```
sudo apt update
sudo apt install nodejs python3 default-jdk-headless gcc g++ binutils gcc-riscv64-linux-gnu g++-riscv64-linux-gnu libc6-dev-riscv64-cross gcc-arm-linux-gnueabihf g++-arm-linux-gnueabihf libc6-dev-armhf-cross gcc-mips-linux-gnu g++-mips-linux-gnu libc6-dev-mips-cross gcc-aarch64-linux-gnu g++-aarch64-linux-gnu libc6-dev-arm64-cross
npm start
```
Abre http://localhost:3000. Las arquitecturas sin compilador instalado aparecen deshabilitadas.


