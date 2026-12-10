FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y nodejs python3 default-jdk-headless gcc g++ binutils \
    gcc-riscv64-linux-gnu g++-riscv64-linux-gnu libc6-dev-riscv64-cross \
    gcc-arm-linux-gnueabihf g++-arm-linux-gnueabihf libc6-dev-armhf-cross \
    gcc-mips-linux-gnu g++-mips-linux-gnu libc6-dev-mips-cross \
    gcc-aarch64-linux-gnu g++-aarch64-linux-gnu libc6-dev-arm64-cross \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY . .
RUN useradd -m app
USER app
EXPOSE 3000
CMD ["node","backend/server.js"]
