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

## Como funciona (para tu exposicion)
`gcc -S` genera el ensamblador (se limpia y se mapea cada instruccion a su linea de C con las directivas `.loc`) -> `gcc -c` genera el objeto -> `objdump -d -l` entrega direcciones y bytes -> el servidor convierte hex a binario -> el frontend lo dibuja en tres pestañas.

## Seguridad
Solo se compila, nunca se ejecuta. Limite de 10 s y 50 KB, bloqueo de `#include` de rutas del sistema, `#embed` y `.incbin`, y el servidor corre en Docker sin privilegios. No lo expongas a internet sin mas aislamiento.

## Estructura
`backend/server.js` (API y pipeline) · `frontend/index.html` (interfaz) · `Dockerfile` · `docker-compose.yml`

## Publicarlo con un link (GitHub + Render)
GitHub Pages solo sirve archivos estaticos y este proyecto necesita un servidor con compiladores, asi que se usa **Render** (gratis, corre el Dockerfile).
1. Sube la carpeta a un repositorio de GitHub (`git init`, `git add .`, `git commit`, `git push`).
2. En render.com: New > Web Service > conecta el repo > Runtime **Docker** > Instance **Free** (o New > Blueprint, que lee `render.yaml`).
3. Al terminar el build tendras `https://TU-SERVICIO.onrender.com`: ese es el link para compartir. Cada `git push` lo redespliega.
4. En el plan gratis el servicio se duerme tras 15 min sin uso; la primera visita tarda un poco en despertar.

Opcional: para que el frontend viva en GitHub Pages, pon la URL de Render en `frontend/config.js` (`window.API_URL`), activa Settings > Pages > Source: GitHub Actions y haz push; el workflow `.github/workflows/pages.yml` lo publica.

## Estructura del codigo
`backend/config` (arquitecturas) · `backend/compilers` (C/C++, Python, Java) · `backend/parsers` (asm, objdump, javap) · `backend/utils` (run, bits y campos) · `frontend/css`, `frontend/js`

## Exportar para el procesador (VHDL)
Con destino RISC-V, la pestaña **Procesador (VHDL)** genera `MemoriaPrograma.vhd` (hex + comentario por instruccion), marca lo que el procesador no soporta y puede convertir `ret` en HALT. El conjunto soportado se edita en `frontend/js/vhdl.js`.

La casilla **Adaptar para el procesador** cambia `jal x0` por `beq x0,x0` (mismo salto, tipo B) y `ret` por HALT.
