const C = {
  'Fibonacci (10 primeros)': `// Guarda los primeros 10 numeros de Fibonacci en memoria
void fibonacci(void) {
    volatile int *mem = (volatile int *)0;
    int a = 0, b = 1;
    for (int i = 0; i < 10; i++) {
        mem[i] = a;
        int t = a + b;
        a = b;
        b = t;
    }
}
`,
  'Numeros pares (1 al 20)': `// Guarda los pares del 1 al 20 (AND con 1 indica si es impar)
void pares(void) {
    volatile int *mem = (volatile int *)0;
    int k = 0;
    for (int i = 1; i <= 20; i++) {
        if ((i & 1) == 0) {
            mem[k] = i;
            k++;
        }
    }
}
`,
  'Factorial de 5 (suma repetida)': `// Factorial de 5 sin multiplicar: cada producto es una suma repetida
void factorial(void) {
    volatile int *mem = (volatile int *)0;
    int fact = 1;
    for (int n = 2; n <= 5; n++) {
        int suma = 0;
        for (int j = 0; j < n; j++) {
            suma = suma + fact;
        }
        fact = suma;
    }
    mem[0] = fact;
}
`,
  'Collatz (3n+1)': `// Collatz: si n es par -> n/2; si es impar -> 3n+1; termina en 1
// Guarda cuantos pasos necesita n = 7
void collatz(void) {
    volatile int *mem = (volatile int *)0;
    int n = 7, pasos = 0;
    while (n != 1) {
        if (n & 1) {
            n = (n << 1) + n + 1;
        } else {
            n = n >> 1;
        }
        pasos++;
    }
    mem[0] = pasos;
}
`,
  'MCD por restas (Euclides)': `// Maximo comun divisor de mem[0] y mem[1], sin dividir
void mcd(void) {
    volatile int *mem = (volatile int *)0;
    int a = mem[0], b = mem[1];
    while (a != b) {
        if (a > b) {
            a = a - b;
        } else {
            b = b - a;
        }
    }
    mem[2] = a;
}
`,
  'Contar bits en 1': `// Cuenta cuantos bits valen 1 en el numero 45
void bits_en_uno(void) {
    volatile int *mem = (volatile int *)0;
    int n = 45, cuenta = 0;
    while (n != 0) {
        cuenta = cuenta + (n & 1);
        n = n >> 1;
    }
    mem[0] = cuenta;
}
`,
  'Maximo de tres numeros': `// Lee tres numeros de memoria y guarda el mayor en mem[3]
void maximo(void) {
    volatile int *mem = (volatile int *)0;
    int a = mem[0], b = mem[1], c = mem[2];
    int m = a;
    if (b > m) m = b;
    if (c > m) m = c;
    mem[3] = m;
}
`
};

const EX = {
  c: C,
  cpp: C,
  python: {
    'Fibonacci (10 primeros)': `def fibonacci():
    a, b = 0, 1
    serie = []
    for i in range(10):
        serie.append(a)
        a, b = b, a + b
    return serie
`,
    'Collatz (3n+1)': `def collatz(n):
    pasos = 0
    while n != 1:
        if n % 2 == 0:
            n = n // 2
        else:
            n = 3 * n + 1
        pasos += 1
    return pasos
`,
    'Numeros pares (1 al 20)': `def pares():
    return [i for i in range(1, 21) if i % 2 == 0]
`
  },
  java: {
    'Fibonacci (10 primeros)': `public class Main {
    static int[] fibonacci() {
        int[] serie = new int[10];
        int a = 0, b = 1;
        for (int i = 0; i < 10; i++) {
            serie[i] = a;
            int t = a + b;
            a = b;
            b = t;
        }
        return serie;
    }
}
`,
    'Collatz (3n+1)': `public class Main {
    static int collatz(int n) {
        int pasos = 0;
        while (n != 1) {
            n = (n % 2 == 0) ? n / 2 : 3 * n + 1;
            pasos++;
        }
        return pasos;
    }
}
`
  }
};