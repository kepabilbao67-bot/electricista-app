import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  convertLength,
  toMm,
  fromMm,
  perimetroRectangulo,
  areaRectangulo,
  areaTriangulo,
  areaCirculo,
  volumenPrisma,
  volumenCilindro,
  pendientePorcentaje,
  pendienteGrados,
  caidaPorMetro,
  convertArea,
  convertVolume,
  escalaDesdeReferencia,
  medidaDesdePixeles,
  margenErrorEstimado,
  circunferencia,
  diametroDesdeCircunferencia,
  areaCirculoDesdeDiametro,
  caja3D,
  fundaSofa,
} from "../autonomo360/measurements";

// --- Conversiones de longitud ---

describe("measurements: convertLength", () => {
  test("mm a cm", () => {
    assert.equal(convertLength(10, "mm", "cm"), 1);
  });

  test("cm a m", () => {
    assert.equal(convertLength(100, "cm", "m"), 1);
  });

  test("m a mm", () => {
    assert.equal(convertLength(1, "m", "mm"), 1000);
  });

  test("misma unidad devuelve mismo valor", () => {
    assert.equal(convertLength(42, "cm", "cm"), 42);
  });

  test("mm a m", () => {
    assert.equal(convertLength(1500, "mm", "m"), 1.5);
  });
});

describe("measurements: toMm / fromMm", () => {
  test("toMm desde cm", () => {
    assert.equal(toMm(5, "cm"), 50);
  });

  test("fromMm a m", () => {
    assert.equal(fromMm(2500, "m"), 2.5);
  });
});

// --- Geometría ---

describe("measurements: perímetro", () => {
  test("rectángulo 3x4 = 14", () => {
    assert.equal(perimetroRectangulo(3, 4), 14);
  });

  test("cuadrado 5x5 = 20", () => {
    assert.equal(perimetroRectangulo(5, 5), 20);
  });

  test("dimensión negativa lanza error", () => {
    assert.throws(() => perimetroRectangulo(-1, 5), /negativas/);
  });
});

describe("measurements: área", () => {
  test("rectángulo 3x4 = 12", () => {
    assert.equal(areaRectangulo(3, 4), 12);
  });

  test("triángulo base=6 altura=4 = 12", () => {
    assert.equal(areaTriangulo(6, 4), 12);
  });

  test("círculo radio=1 ≈ π", () => {
    const area = areaCirculo(1);
    assert.ok(Math.abs(area - Math.PI) < 0.0001);
  });

  test("dimensión negativa lanza error", () => {
    assert.throws(() => areaRectangulo(-2, 3), /negativas/);
    assert.throws(() => areaCirculo(-1), /negativo/);
  });
});

describe("measurements: volumen", () => {
  test("prisma 2x3x4 = 24", () => {
    assert.equal(volumenPrisma(2, 3, 4), 24);
  });

  test("cilindro radio=1 alto=1 ≈ π", () => {
    const vol = volumenCilindro(1, 1);
    assert.ok(Math.abs(vol - Math.PI) < 0.0001);
  });

  test("dimensión negativa lanza error", () => {
    assert.throws(() => volumenPrisma(-1, 2, 3), /negativas/);
    assert.throws(() => volumenCilindro(-1, 2), /negativas/);
  });
});

// --- Pendiente ---

describe("measurements: pendiente", () => {
  test("pendiente 1m desnivel en 100m horizontal = 1%", () => {
    assert.equal(pendientePorcentaje(1, 100), 1);
  });

  test("pendiente 2m en 100m = 2%", () => {
    assert.equal(pendientePorcentaje(2, 100), 2);
  });

  test("pendiente 45 grados = desnivel igual a horizontal", () => {
    const grados = pendienteGrados(1, 1);
    assert.ok(Math.abs(grados - 45) < 0.0001);
  });

  test("distancia horizontal cero lanza error", () => {
    assert.throws(() => pendientePorcentaje(1, 0), /cero/);
    assert.throws(() => pendienteGrados(1, 0), /cero/);
  });

  test("caída por metro con 2% = 0.02", () => {
    assert.equal(caidaPorMetro(2), 0.02);
  });
});

// --- Conversiones de área y volumen ---

describe("measurements: convertArea", () => {
  test("1 m2 = 10000 cm2", () => {
    assert.equal(convertArea(1, "m2", "cm2"), 10000);
  });

  test("100 cm2 = 0.01 m2", () => {
    const result = convertArea(100, "cm2", "m2");
    assert.ok(Math.abs(result - 0.01) < 0.000001);
  });
});

describe("measurements: convertVolume", () => {
  test("1 m3 = 1000000000 mm3", () => {
    assert.equal(convertVolume(1, "m3", "mm3"), 1_000_000_000);
  });

  test("1000 cm3 = 1000000 mm3", () => {
    assert.equal(convertVolume(1000, "cm3", "mm3"), 1_000_000);
  });
});

// --- Valores especiales ---

describe("measurements: edge cases", () => {
  test("cero es válido en dimensiones", () => {
    assert.equal(areaRectangulo(0, 5), 0);
    assert.equal(volumenPrisma(0, 3, 4), 0);
    assert.equal(perimetroRectangulo(0, 0), 0);
  });

  test("valores decimales", () => {
    const area = areaRectangulo(2.5, 4.2);
    assert.ok(Math.abs(area - 10.5) < 0.0001);
  });
});

// --- Mediciones 360: foto, redondos, 3D y funda de sofá ---

describe("measurements: foto con referencia", () => {
  test("folio A4 de 297 px = 29,7 cm => 0,1 cm/px", () => {
    const escala = escalaDesdeReferencia(29.7, 297);
    assert.ok(Math.abs(medidaDesdePixeles(2000, escala) - 200) < 1e-9);
  });
  test("referencia inválida lanza error", () => {
    assert.throws(() => escalaDesdeReferencia(0, 100));
    assert.throws(() => escalaDesdeReferencia(10, 0));
  });
  test("margen menor cuanto mayor la referencia", () => {
    assert.ok(margenErrorEstimado(500) < margenErrorEstimado(50));
  });
});

describe("measurements: objetos redondos", () => {
  test("circunferencia y vuelta al diámetro", () => {
    assert.ok(Math.abs(circunferencia(10) - 31.4159) < 0.001);
    assert.ok(Math.abs(diametroDesdeCircunferencia(circunferencia(37)) - 37) < 1e-9);
  });
  test("área desde diámetro", () => {
    assert.ok(Math.abs(areaCirculoDesdeDiametro(20) - Math.PI * 100) < 1e-9);
  });
});

describe("measurements: caja 3D", () => {
  test("volumen y superficie", () => {
    const c = caja3D(200, 90, 95);
    assert.equal(c.volumen, 200 * 90 * 95);
    assert.equal(c.superficie, 2 * (200 * 90 + 200 * 95 + 90 * 95));
  });
  test("dimensión cero lanza error", () => assert.throws(() => caja3D(0, 1, 1)));
});

describe("measurements: funda de sofá", () => {
  const sofa = { anchoTotal: 200, fondo: 95, altoRespaldo: 90, altoAsiento: 45, anchoBrazo: 20, altoBrazo: 65 };
  test("piezas con holgura y total de tela", () => {
    const r = fundaSofa(sofa, 3, 140);
    assert.equal(r.anchoInteriorCm, 160);
    const espalda = r.piezas.find((p) => p.nombre === "Espalda trasera")!;
    assert.equal(espalda.anchoCm, 206);
    assert.equal(espalda.altoCm, 96);
    assert.ok(r.areaTotalM2 > 5 && r.areaTotalM2 < 12);
    assert.ok(r.metrosTela > r.areaTotalM2 / 1.4); // incluye desperdicio
  });
  test("más holgura = más tela", () => {
    assert.ok(fundaSofa(sofa, 6).areaTotalM2 > fundaSofa(sofa, 0).areaTotalM2);
  });
  test("brazos imposibles lanzan error", () => {
    assert.throws(() => fundaSofa({ ...sofa, anchoBrazo: 120 }));
  });
});
