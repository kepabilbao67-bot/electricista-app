/**
 * MEDICIONES 360 — Modelo de datos y cálculos deterministas
 *
 * Módulo reutilizable para cualquier oficio/profesión.
 * Todas las funciones son puras y sin efectos secundarios.
 * Unidad base interna: milímetros (para enteros y evitar errores de coma flotante).
 */

// --- Unidades ---

export type LengthUnit = "mm" | "cm" | "m";
export type AreaUnit = "mm2" | "cm2" | "m2";
export type VolumeUnit = "mm3" | "cm3" | "m3";

// --- Conversiones de longitud ---

const MM_PER: Record<LengthUnit, number> = { mm: 1, cm: 10, m: 1000 };

/**
 * Convierte una longitud de una unidad a otra.
 */
export function convertLength(value: number, from: LengthUnit, to: LengthUnit): number {
  if (from === to) return value;
  const mm = value * MM_PER[from];
  return mm / MM_PER[to];
}

/**
 * Convierte a milímetros.
 */
export function toMm(value: number, unit: LengthUnit): number {
  return value * MM_PER[unit];
}

/**
 * Convierte desde milímetros.
 */
export function fromMm(mm: number, unit: LengthUnit): number {
  return mm / MM_PER[unit];
}

// --- Cálculos geométricos ---

/**
 * Perímetro de un rectángulo.
 * @param largo - longitud del lado mayor
 * @param ancho - longitud del lado menor
 * @returns perímetro en la misma unidad
 */
export function perimetroRectangulo(largo: number, ancho: number): number {
  if (largo < 0 || ancho < 0) throw new Error("Las dimensiones no pueden ser negativas.");
  return 2 * (largo + ancho);
}

/**
 * Área de un rectángulo.
 */
export function areaRectangulo(largo: number, ancho: number): number {
  if (largo < 0 || ancho < 0) throw new Error("Las dimensiones no pueden ser negativas.");
  return largo * ancho;
}

/**
 * Área de un triángulo (base × altura / 2).
 */
export function areaTriangulo(base: number, altura: number): number {
  if (base < 0 || altura < 0) throw new Error("Las dimensiones no pueden ser negativas.");
  return (base * altura) / 2;
}

/**
 * Área de un círculo.
 */
export function areaCirculo(radio: number): number {
  if (radio < 0) throw new Error("El radio no puede ser negativo.");
  return Math.PI * radio * radio;
}

/**
 * Volumen de un prisma rectangular (largo × ancho × alto).
 */
export function volumenPrisma(largo: number, ancho: number, alto: number): number {
  if (largo < 0 || ancho < 0 || alto < 0) throw new Error("Las dimensiones no pueden ser negativas.");
  return largo * ancho * alto;
}

/**
 * Volumen de un cilindro.
 */
export function volumenCilindro(radio: number, alto: number): number {
  if (radio < 0 || alto < 0) throw new Error("Las dimensiones no pueden ser negativas.");
  return Math.PI * radio * radio * alto;
}

// --- Pendiente y caída ---

/**
 * Calcula la pendiente en porcentaje.
 * @param desnivel - diferencia de altura (vertical)
 * @param distanciaHorizontal - distancia horizontal
 * @returns pendiente en % (ej: 2.5 significa 2.5%)
 */
export function pendientePorcentaje(desnivel: number, distanciaHorizontal: number): number {
  if (distanciaHorizontal === 0) throw new Error("La distancia horizontal no puede ser cero.");
  return (desnivel / distanciaHorizontal) * 100;
}

/**
 * Calcula la pendiente en grados.
 */
export function pendienteGrados(desnivel: number, distanciaHorizontal: number): number {
  if (distanciaHorizontal === 0) throw new Error("La distancia horizontal no puede ser cero.");
  return Math.atan(desnivel / distanciaHorizontal) * (180 / Math.PI);
}

/**
 * Caída por metro lineal dado un porcentaje de pendiente.
 * @param pendientePct - pendiente en % (ej: 2 = 2%)
 * @returns caída en la misma unidad que la distancia (por cada metro)
 */
export function caidaPorMetro(pendientePct: number): number {
  return pendientePct / 100;
}

// --- Modelo de medición persistible ---

export interface Measurement {
  id: string;
  /** Tipo de medición */
  type: "length" | "area" | "volume" | "angle" | "slope";
  /** Descripción libre */
  description: string;
  /** Valores numéricos capturados */
  values: MeasurementValues;
  /** Resultado calculado */
  result: number;
  /** Unidad del resultado */
  resultUnit: string;
  /** Asociaciones opcionales */
  clientId?: string;
  budgetId?: string;
  workOrderId?: string;
  /** Metadatos */
  createdAt: string;
  updatedAt: string;
  /** Notas adicionales */
  notes?: string;
  /** Referencia a fotografía (ruta o id, no el binario) */
  photoRef?: string;
}

export interface MeasurementValues {
  largo?: number;
  ancho?: number;
  alto?: number;
  profundidad?: number;
  radio?: number;
  base?: number;
  altura?: number;
  desnivel?: number;
  distanciaHorizontal?: number;
  angulo?: number;
  unit?: LengthUnit;
}

// --- Conversiones de área y volumen ---

/**
 * Convierte un valor de área entre unidades.
 */
export function convertArea(value: number, from: AreaUnit, to: AreaUnit): number {
  const factors: Record<AreaUnit, number> = { mm2: 1, cm2: 100, m2: 1_000_000 };
  const baseMm2 = value * factors[from];
  return baseMm2 / factors[to];
}

/**
 * Convierte un valor de volumen entre unidades.
 */
export function convertVolume(value: number, from: VolumeUnit, to: VolumeUnit): number {
  const factors: Record<VolumeUnit, number> = { mm3: 1, cm3: 1000, m3: 1_000_000_000 };
  const baseMm3 = value * factors[from];
  return baseMm3 / factors[to];
}

// --- Medición sobre foto con referencia conocida ---

/** Escala (unidad real por píxel) a partir de una referencia de tamaño conocido. */
export function escalaDesdeReferencia(longitudRealReferencia: number, pixelesReferencia: number): number {
  if (!(longitudRealReferencia > 0) || !(pixelesReferencia > 0)) {
    throw new Error("La referencia debe ser mayor que cero.");
  }
  return longitudRealReferencia / pixelesReferencia;
}

/** Convierte una distancia en píxeles a longitud real usando la escala calibrada. */
export function medidaDesdePixeles(pixeles: number, escala: number): number {
  if (pixeles < 0 || !(escala > 0)) throw new Error("Medida no válida.");
  return pixeles * escala;
}

/**
 * Margen de error orientativo (%) según lo grande que se vea la referencia.
 * Es una estimación honesta, no una garantía: la perspectiva manda.
 */
export function margenErrorEstimado(pixelesReferencia: number): number {
  if (pixelesReferencia >= 400) return 2;
  if (pixelesReferencia >= 200) return 5;
  if (pixelesReferencia >= 80) return 10;
  return 20;
}

// --- Objetos redondos ---

export function circunferencia(diametro: number): number {
  if (diametro < 0) throw new Error("El diámetro no puede ser negativo.");
  return Math.PI * diametro;
}

export function diametroDesdeCircunferencia(circ: number): number {
  if (circ < 0) throw new Error("La circunferencia no puede ser negativa.");
  return circ / Math.PI;
}

export function areaCirculoDesdeDiametro(diametro: number): number {
  if (diametro < 0) throw new Error("El diámetro no puede ser negativo.");
  return Math.PI * (diametro / 2) ** 2;
}

// --- Objeto 3D (caja envolvente) ---

export interface Caja3D { ancho: number; alto: number; fondo: number; volumen: number; superficie: number }

export function caja3D(ancho: number, alto: number, fondo: number): Caja3D {
  if (!(ancho > 0) || !(alto > 0) || !(fondo > 0)) throw new Error("Ancho, alto y fondo deben ser mayores que cero.");
  return {
    ancho, alto, fondo,
    volumen: ancho * alto * fondo,
    superficie: 2 * (ancho * alto + ancho * fondo + alto * fondo),
  };
}

// --- Funda de sofá ---

export interface MedidasSofa {
  /** Ancho total de brazo a brazo (cm) */
  anchoTotal: number;
  /** Fondo total, de delante a la pared (cm) */
  fondo: number;
  /** Alto total hasta arriba del respaldo (cm) */
  altoRespaldo: number;
  /** Alto del asiento desde el suelo (cm) */
  altoAsiento: number;
  /** Ancho de cada brazo (cm) */
  anchoBrazo: number;
  /** Alto de cada brazo desde el suelo (cm) */
  altoBrazo: number;
  /** Fondo útil del asiento (cm). Si no se indica, 65% del fondo total. */
  fondoAsiento?: number;
}

export interface PiezaFunda { nombre: string; cantidad: number; anchoCm: number; altoCm: number; areaM2: number }

export interface ResultadoFundaSofa {
  piezas: PiezaFunda[];
  areaTotalM2: number;
  /** Metros lineales de tela del ancho indicado, con 15% de desperdicio de corte. */
  metrosTela: number;
  anchoInteriorCm: number;
}

/**
 * Calcula las piezas de tela de una funda de sofá.
 * holguraCm se añade a cada lado de cada pieza (para que entre y se pueda coser).
 */
export function fundaSofa(m: MedidasSofa, holguraCm = 3, anchoTelaCm = 140): ResultadoFundaSofa {
  const campos: Array<[string, number]> = [
    ["ancho total", m.anchoTotal], ["fondo", m.fondo], ["alto de respaldo", m.altoRespaldo],
    ["alto de asiento", m.altoAsiento], ["ancho de brazo", m.anchoBrazo], ["alto de brazo", m.altoBrazo],
  ];
  for (const [nombre, v] of campos) {
    if (!(v > 0)) throw new Error(`La medida «${nombre}» debe ser mayor que cero.`);
  }
  if (holguraCm < 0) throw new Error("La holgura no puede ser negativa.");
  if (!(anchoTelaCm > 0)) throw new Error("El ancho de tela debe ser mayor que cero.");
  const interior = m.anchoTotal - 2 * m.anchoBrazo;
  if (!(interior > 0)) throw new Error("Los brazos ocupan todo el ancho: revisa ancho total y ancho de brazo.");
  if (!(m.altoRespaldo > m.altoAsiento)) throw new Error("El alto de respaldo debe superar el alto de asiento.");
  const fondoAsiento = m.fondoAsiento && m.fondoAsiento > 0 ? m.fondoAsiento : m.fondo * 0.65;
  const h = 2 * holguraCm;
  const defs: Array<[string, number, number, number]> = [
    ["Espalda trasera", 1, m.anchoTotal, m.altoRespaldo],
    ["Respaldo delantero", 1, interior, m.altoRespaldo - m.altoAsiento],
    ["Asiento", 1, interior, fondoAsiento],
    ["Frontal bajo asiento", 1, interior, m.altoAsiento],
    ["Lateral de brazo", 2, m.fondo, m.altoBrazo],
    ["Parte superior de brazo", 2, m.anchoBrazo, m.fondo],
    ["Frontal de brazo", 2, m.anchoBrazo, m.altoBrazo],
  ];
  const piezas: PiezaFunda[] = defs.map(([nombre, cantidad, a, b]) => {
    const anchoCm = a + h;
    const altoCm = b + h;
    return { nombre, cantidad, anchoCm, altoCm, areaM2: (anchoCm * altoCm * cantidad) / 10000 };
  });
  const areaTotalM2 = piezas.reduce((s, p) => s + p.areaM2, 0);
  const metrosTela = (areaTotalM2 / (anchoTelaCm / 100)) * 1.15;
  return { piezas, areaTotalM2, metrosTela, anchoInteriorCm: interior };
}
