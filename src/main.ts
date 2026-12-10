import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";

const TOTAL_FILAS = 8;
const TOTAL_COLUMNAS = 10;
// Cambia este valor (0–80) para fijar cuántos asientos aparecen ocupados al iniciar.
// Los asientos ocupados se eligen al azar; el resto queda libre.
const ASIENTOS_OCUPADOS_INICIALES = 40;

/** Crea una sala de 8x10 e inicializa la cantidad configurada como ocupada. */
export function inicializarSala(): number[][] {
  if (ASIENTOS_OCUPADOS_INICIALES < 0 || ASIENTOS_OCUPADOS_INICIALES > TOTAL_FILAS * TOTAL_COLUMNAS) {
    throw new Error("ASIENTOS_OCUPADOS_INICIALES debe estar entre 0 y 80.");
  }

  const sala: number[][] = [];
  const posiciones = Array.from(
    { length: TOTAL_FILAS * TOTAL_COLUMNAS },
    (_valor, indice) => indice,
  );

  // Mezcla las posiciones para que la ocupación inicial quede distribuida al azar.
  for (let indice = posiciones.length - 1; indice > 0; indice -= 1) {
    const indiceAleatorio = Math.floor(Math.random() * (indice + 1));
    const temporal = posiciones[indice];
    posiciones[indice] = posiciones[indiceAleatorio];
    posiciones[indiceAleatorio] = temporal;
  }

  for (let fila = 0; fila < TOTAL_FILAS; fila += 1) {
    const asientosDeFila: number[] = [];
    for (let columna = 0; columna < TOTAL_COLUMNAS; columna += 1) {
      asientosDeFila.push(0);
    }
    sala.push(asientosDeFila);
  }

  for (let indice = 0; indice < ASIENTOS_OCUPADOS_INICIALES; indice += 1) {
    const posicion = posiciones[indice];
    const fila = Math.floor(posicion / TOTAL_COLUMNAS);
    const columna = posicion % TOTAL_COLUMNAS;
    sala[fila][columna] = 1;
  }

  return sala;
}

/** Imprime la sala con sus índices y muestra L para libre y X para ocupado. */
export function mostrarSala(sala: number[][]): void {
  let encabezado = "Fila/Columna ";
  for (let columna = 0; columna < TOTAL_COLUMNAS; columna += 1) {
    encabezado += `${columna} `;
  }
  console.log(encabezado);

  for (let fila = 0; fila < TOTAL_FILAS; fila += 1) {
    let linea = `${fila}             `;
    for (let columna = 0; columna < TOTAL_COLUMNAS; columna += 1) {
      if (sala[fila][columna] === 0) {
        linea += "L ";
      } else {
        linea += "X ";
      }
    }
    console.log(linea);
  }
}

/** Valida los índices y reserva el asiento solo si todavía está libre. */
export function reservarAsiento(sala: number[][], fila: number, columna: number): string {
  if (fila < 0 || fila >= TOTAL_FILAS || columna < 0 || columna >= TOTAL_COLUMNAS) {
    return `Error: la posición (${fila}, ${columna}) está fuera del rango de la sala.`;
  } else if (sala[fila][columna] === 1) {
    return `Error: el asiento (${fila}, ${columna}) ya está ocupado.`;
  } else {
    sala[fila][columna] = 1;
    return `Éxito: se reservó el asiento (${fila}, ${columna}).`;
  }
}

/** Cuenta los asientos ocupados y libres; devuelve [ocupados, disponibles]. */
export function contarAsientos(sala: number[][]): number[] {
  let ocupados = 0;
  let disponibles = 0;

  for (let fila = 0; fila < TOTAL_FILAS; fila += 1) {
    for (let columna = 0; columna < TOTAL_COLUMNAS; columna += 1) {
      if (sala[fila][columna] === 1) {
        ocupados += 1;
      } else {
        disponibles += 1;
      }
    }
  }

  return [ocupados, disponibles];
}

/** Devuelve como [[fila, columna], [fila, columna]] el primer par libre horizontal. */
export function buscarParContiguo(sala: number[][]): number[][] {
  for (let fila = 0; fila < TOTAL_FILAS; fila += 1) {
    for (let columna = 0; columna < TOTAL_COLUMNAS - 1; columna += 1) {
      if (sala[fila][columna] === 0 && sala[fila][columna + 1] === 0) {
        return [[fila, columna], [fila, columna + 1]];
      }
    }
  }

  return [];
}

/** Solicita y valida un índice numérico para fila o columna. */
async function solicitarIndice(terminal: ReturnType<typeof createInterface>, etiqueta: string, limite: number): Promise<number> {
  const respuesta = await terminal.question(`${etiqueta} (0-${limite - 1}): `);
  const indice = Number(respuesta);

  if (!Number.isInteger(indice) || indice < 0 || indice >= limite) {
    console.log(`Error: escribe un número entero entre 0 y ${limite - 1}.`);
    return -1;
  } else {
    return indice;
  }
}

/** Libera un asiento ocupado; valida límites y estado antes de actualizarlo. */
function liberarAsiento(sala: number[][], fila: number, columna: number): string {
  if (fila < 0 || fila >= TOTAL_FILAS || columna < 0 || columna >= TOTAL_COLUMNAS) {
    return `Error: la posición (${fila}, ${columna}) está fuera del rango de la sala.`;
  } else if (sala[fila][columna] === 0) {
    return `Error: el asiento (${fila}, ${columna}) ya está libre.`;
  } else {
    sala[fila][columna] = 0;
    return `Éxito: se liberó el asiento (${fila}, ${columna}).`;
  }
}

/** Imprime el número de asientos libres y ocupados. */
function mostrarConteo(sala: number[][]): void {
  const conteo = contarAsientos(sala);
  console.log(`Ocupados: ${conteo[0]} | Libres: ${conteo[1]}`);
}

/** Muestra las opciones que el usuario puede ejecutar en el menú interactivo. */
function mostrarMenu(): void {
  console.log("\nOpciones:");
  console.log("1. Reservar un asiento");
  console.log("2. Liberar un asiento");
  console.log("3. Mostrar sala");
  console.log("4. Buscar par de asientos libres contiguos");
  console.log("0. Salir");
}

/** Muestra el primer par contiguo encontrado o informa que no hay ninguno. */
function mostrarParContiguo(sala: number[][]): void {
  const par = buscarParContiguo(sala);
  if (par.length === 0) {
    console.log("No hay dos asientos libres contiguos horizontalmente.");
  } else {
    console.log(`Primer par libre (fila, columna): ${JSON.stringify(par)}`);
  }
}

/** Inicia la sesión CLI y mantiene los cambios hasta que el usuario elige salir. */
async function iniciarTerminal(): Promise<void> {
  const terminal = createInterface({ input: stdin, output: stdout });
  const sala = inicializarSala();
  let continuar = true;

  console.log("=== Sistema de reserva de asientos ===");
  console.log("L = libre | X = ocupado");
  mostrarSala(sala);
  mostrarConteo(sala);

  while (continuar) {
    mostrarMenu();
    const opcion = (await terminal.question("Elige una opción: ")).trim();

    if (opcion === "1" || opcion === "2") {
      const fila = await solicitarIndice(terminal, "Fila", TOTAL_FILAS);
      if (fila !== -1) {
        const columna = await solicitarIndice(terminal, "Columna", TOTAL_COLUMNAS);
        if (columna !== -1) {
          if (opcion === "1") {
            console.log(reservarAsiento(sala, fila, columna));
          } else {
            console.log(liberarAsiento(sala, fila, columna));
          }
          mostrarSala(sala);
          mostrarConteo(sala);
        }
      }
    } else if (opcion === "3") {
      mostrarSala(sala);
    } else if (opcion === "4") {
      mostrarParContiguo(sala);
    } else if (opcion === "0") {
      continuar = false;
      console.log("Sesión finalizada.");
    } else {
      console.log("Opción no válida. Elige una opción del menú.");
    }
  }

  terminal.close();
}

void iniciarTerminal();

