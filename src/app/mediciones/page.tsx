"use client";

import { useEffect, useRef, useState } from "react";
import {
  areaCirculo, areaCirculoDesdeDiametro, areaRectangulo, caja3D, circunferencia,
  escalaDesdeReferencia, fundaSofa, margenErrorEstimado, medidaDesdePixeles,
  pendienteGrados, pendientePorcentaje, volumenCilindro, volumenPrisma,
  type ResultadoFundaSofa,
} from "@/lib/autonomo360/measurements";

type Point = { x: number; y: number };
type Entry = { id: string; name: string; distance: number; unit: string; date: string };
export type MedidaFoto = { id: string; etiqueta: string; cm: number };
const STORAGE = "electricista360.mediciones.v1";
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const fmt = (n: number, d = 1) => n.toLocaleString("es-ES", { maximumFractionDigits: d });
const num = (s: string) => Number(s.replace(",", "."));
const cls = "w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-slate-900 dark:bg-slate-800 dark:text-white";
const btn = "rounded-xl border px-4 py-3 font-semibold disabled:opacity-40";
const ETIQUETAS = ["Ancho", "Alto", "Largo", "Fondo", "Diámetro", "Diagonal", "Otra"];
const REFERENCIAS: Array<[string, number]> = [
  ["Folio A4 (lado largo, 29,7 cm)", 29.7],
  ["Folio A4 (lado corto, 21 cm)", 21],
  ["Tarjeta bancaria (8,56 cm)", 8.56],
  ["Metro / cinta métrica (100 cm)", 100],
  ["Otra medida conocida…", 0],
];

/** Medidor sobre una foto: 2 puntos de referencia + pares de puntos por medida. */
function MedidorFoto({ titulo, guia, onMedidas }: {
  titulo: string; guia: string; onMedidas?: (m: MedidaFoto[]) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [points, setPoints] = useState<Point[]>([]);
  const [refIdx, setRefIdx] = useState(0);
  const [refCustom, setRefCustom] = useState("10");
  const [etiqueta, setEtiqueta] = useState("Ancho");
  const [nombreLibre, setNombreLibre] = useState("");
  const [medidas, setMedidas] = useState<MedidaFoto[]>([]);
  const [hasPhoto, setHasPhoto] = useState(false);
  const [error, setError] = useState("");

  const refCm = REFERENCIAS[refIdx][1] || num(refCustom);
  const refPx = points.length >= 2 ? dist(points[0], points[1]) : 0;
  const escala = refPx > 0 && refCm > 0 ? escalaDesdeReferencia(refCm, refPx) : NaN;

  useEffect(() => { onMedidas?.(medidas); }, [medidas, onMedidas]);

  useEffect(() => {
    const img = imgRef.current, canvas = canvasRef.current;
    if (!img || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    for (let i = 0; i + 1 < points.length; i += 2) {
      ctx.beginPath();
      ctx.moveTo(points[i].x, points[i].y);
      ctx.lineTo(points[i + 1].x, points[i + 1].y);
      ctx.strokeStyle = i === 0 ? "#16a34a" : "#dc2626";
      ctx.lineWidth = Math.max(3, canvas.width / 160);
      ctx.stroke();
    }
    points.forEach((p, i) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(6, canvas.width / 110), 0, Math.PI * 2);
      ctx.fillStyle = i < 2 ? "#16a34a" : "#dc2626";
      ctx.fill();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke();
    });
  }, [points, hasPhoto]);

  async function loadPhoto(file?: File) {
    if (!file) return;
    setError("");
    if (!file.type.startsWith("image/")) { setError("Selecciona una fotografía."); return; }
    const url = URL.createObjectURL(file);
    const img = new Image();
    try {
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("no"));
        img.src = url;
      });
      const canvas = canvasRef.current;
      if (!canvas) return;
      const scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      imgRef.current = img;
      setPoints([]); setMedidas([]); setHasPhoto(true);
    } catch { setError("La fotografía no se pudo leer."); } finally { URL.revokeObjectURL(url); }
  }

  function mark(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!hasPhoto) return;
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const p = {
      x: (e.clientX - rect.left) * e.currentTarget.width / rect.width,
      y: (e.clientY - rect.top) * e.currentTarget.height / rect.height,
    };
    const next = [...points, p];
    setPoints(next);
    // Cada par completo tras la referencia = una medida etiquetada.
    if (next.length > 2 && next.length % 2 === 0 && Number.isFinite(escala)) {
      const cm = medidaDesdePixeles(dist(next[next.length - 2], next[next.length - 1]), escala);
      const nombre = etiqueta === "Otra" ? (nombreLibre.trim() || "Medida") : etiqueta;
      setMedidas((prev) => [...prev.filter((m) => m.etiqueta !== nombre),
        { id: crypto.randomUUID(), etiqueta: nombre, cm }]);
    }
  }

  return (
    <div className="space-y-3 rounded-2xl border p-4">
      <h3 className="text-lg font-bold">{titulo}</h3>
      <p className="text-sm text-slate-600 dark:text-slate-300">{guia}</p>
      <label className="block font-semibold">1. Foto (con la referencia visible, junto al objeto)
        <input className="mt-2 block w-full text-sm" type="file" accept="image/*" capture="environment"
          aria-label={`Fotografía: ${titulo}`} onChange={(e) => { void loadPhoto(e.target.files?.[0]); }} />
      </label>
      <label className="block font-semibold">2. Referencia de tamaño conocido
        <select className={cls + " mt-2"} value={refIdx} onChange={(e) => setRefIdx(Number(e.target.value))}>
          {REFERENCIAS.map(([label], i) => <option key={label} value={i}>{label}</option>)}
        </select>
      </label>
      {REFERENCIAS[refIdx][1] === 0 && (
        <label className="block font-semibold">Longitud real de tu referencia (cm)
          <input className={cls + " mt-2"} inputMode="decimal" value={refCustom}
            onChange={(e) => setRefCustom(e.target.value)} />
        </label>
      )}
      <div className="grid grid-cols-2 gap-2">
        <label className="block font-semibold">3. Qué vas a medir
          <select className={cls + " mt-2"} value={etiqueta} onChange={(e) => setEtiqueta(e.target.value)}>
            {ETIQUETAS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        {etiqueta === "Otra" && (
          <label className="block font-semibold">Nombre
            <input className={cls + " mt-2"} value={nombreLibre} maxLength={60}
              placeholder="Ej. alto del brazo" onChange={(e) => setNombreLibre(e.target.value)} />
          </label>
        )}
      </div>
      <p className="text-sm font-semibold">
        {points.length < 2
          ? `Toca los 2 extremos de la referencia (verde). ${points.length}/2`
          : `Referencia marcada. Ahora toca los 2 extremos de «${etiqueta === "Otra" ? (nombreLibre || "la medida") : etiqueta}» (rojo). Puedes repetir con otra etiqueta sobre la misma foto.`}
      </p>
      <canvas ref={canvasRef} onPointerDown={mark}
        aria-label="Fotografía para marcar referencia y medidas"
        className="h-auto w-full touch-none rounded-xl border border-slate-400"
        style={{ display: hasPhoto ? "block" : "none", cursor: "crosshair" }} />
      {!hasPhoto && <p className="rounded-xl border p-4 text-sm text-slate-500">La fotografía aparecerá aquí.</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" className={btn} disabled={!points.length}
          onClick={() => setPoints((p) => p.slice(0, -1))}>Deshacer punto</button>
        <button type="button" className={btn} disabled={!points.length}
          onClick={() => { setPoints([]); setMedidas([]); }}>Empezar de nuevo</button>
      </div>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      {medidas.length > 0 && (
        <div className="space-y-2">
          {medidas.map((m) => (
            <div key={m.id} className="flex items-center justify-between rounded-xl border p-3">
              <span><strong>{m.etiqueta}</strong>: {fmt(m.cm)} cm
                {m.etiqueta === "Diámetro" && <> · circunferencia ≈ {fmt(circunferencia(m.cm))} cm
                  · área ≈ {fmt(areaCirculoDesdeDiametro(m.cm), 0)} cm²</>}
              </span>
              <button type="button" className={btn}
                onClick={() => setMedidas((prev) => prev.filter((x) => x.id !== m.id))}>Quitar</button>
            </div>
          ))}
          <p className="text-xs text-slate-500">
            Estimación con margen orientativo de ±{margenErrorEstimado(refPx)}% según el tamaño de la
            referencia en la foto. Cuanto más grande y de frente se vea la referencia, mejor.
          </p>
        </div>
      )}
    </div>
  );
}

function Campo({ label, value, set }: { label: string; value: string; set: (v: string) => void }) {
  return (
    <label className="block font-semibold">{label}
      <input className={cls + " mt-1"} inputMode="decimal" value={value}
        onChange={(e) => set(e.target.value)} />
    </label>
  );
}

export default function MedicionesPage() {
  const [modo, setModo] = useState<"foto" | "3d" | "sofa" | "calc">("foto");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [msg, setMsg] = useState("");
  const [frente, setFrente] = useState<MedidaFoto[]>([]);
  const [lateral, setLateral] = useState<MedidaFoto[]>([]);
  const [arriba, setArriba] = useState<MedidaFoto[]>([]);
  // Sofá (cm, editables a mano)
  const [sofa, setSofa] = useState({ anchoTotal: "", fondo: "", altoRespaldo: "", altoAsiento: "", anchoBrazo: "", altoBrazo: "", fondoAsiento: "" });
  const [holgura, setHolgura] = useState("3");
  const [anchoTela, setAnchoTela] = useState("140");
  // Calculadoras
  const [calc, setCalc] = useState({ a: "", b: "", c: "", radio: "", desnivel: "", distancia: "" });

  useEffect(() => {
    try {
      const data: unknown = JSON.parse(localStorage.getItem(STORAGE) || "[]");
      if (Array.isArray(data)) setEntries(data.filter((v): v is Entry =>
        !!v && typeof v.id === "string" && typeof v.name === "string" &&
        typeof v.distance === "number" && Number.isFinite(v.distance) &&
        typeof v.unit === "string" && typeof v.date === "string"));
    } catch { setMsg("No se pudo leer el historial de este dispositivo."); }
  }, []);

  function persist(next: Entry[]) {
    try { localStorage.setItem(STORAGE, JSON.stringify(next)); setEntries(next); }
    catch { setMsg("No se pudo guardar en este dispositivo."); }
  }
  function guardarMedidas(lista: MedidaFoto[], prefijo: string) {
    if (!lista.length) return;
    const nuevas = lista.map((m) => ({
      id: crypto.randomUUID(), name: `${prefijo} — ${m.etiqueta}`,
      distance: Math.round(m.cm * 10) / 10, unit: "cm", date: new Date().toISOString(),
    }));
    persist([...nuevas, ...entries]);
    setMsg(`${nuevas.length} medida(s) guardadas en el historial de este dispositivo.`);
  }
  function exportCsv() {
    const rows = [["Nombre", "Distancia", "Unidad", "Fecha"],
      ...entries.map((e) => [e.name, String(e.distance), e.unit, e.date])];
    const csv = rows.map((r) => r.map((v) => '"' + v.replace(/"/g, '""') + '"').join(";")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url; a.download = "mediciones360.csv"; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const busca = (lista: MedidaFoto[], ...nombres: string[]) =>
    lista.find((m) => nombres.includes(m.etiqueta))?.cm;
  const ancho3d = busca(frente, "Ancho") ?? busca(arriba, "Ancho");
  const alto3d = busca(frente, "Alto");
  const fondo3d = busca(lateral, "Fondo", "Largo") ?? busca(arriba, "Fondo", "Largo");
  const caja = ancho3d && alto3d && fondo3d ? caja3D(ancho3d, alto3d, fondo3d) : null;

  let funda: ResultadoFundaSofa | null = null;
  let fundaError = "";
  try {
    funda = fundaSofa({
      anchoTotal: num(sofa.anchoTotal), fondo: num(sofa.fondo),
      altoRespaldo: num(sofa.altoRespaldo), altoAsiento: num(sofa.altoAsiento),
      anchoBrazo: num(sofa.anchoBrazo), altoBrazo: num(sofa.altoBrazo),
      fondoAsiento: num(sofa.fondoAsiento) || undefined,
    }, num(holgura) || 0, num(anchoTela) || 140);
  } catch (e) { fundaError = e instanceof Error ? e.message : ""; }

  const setS = (k: keyof typeof sofa) => (v: string) => setSofa((s) => ({ ...s, [k]: v }));
  const setC = (k: keyof typeof calc) => (v: string) => setCalc((s) => ({ ...s, [k]: v }));
  const modos: Array<[typeof modo, string]> = [
    ["foto", "📷 Foto"], ["3d", "🧊 Objeto 3D"], ["sofa", "🛋️ Funda de sofá"], ["calc", "🧮 Calculadoras"],
  ];

  return (
    <section className="mx-auto max-w-3xl space-y-4 pb-10">
      <h1 className="text-2xl font-bold">Mediciones 360</h1>
      <p className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
        Una foto sola, sin escala, <strong>no puede dar medidas exactas</strong>: nadie sabe si el objeto
        mide 20 cm o 2 m. Por eso aquí siempre pones una <strong>referencia de tamaño conocido</strong> en
        la foto (un folio A4, una tarjeta o un metro) y marcas sus extremos. El resultado es una
        estimación muy útil si la referencia está junto al objeto y la foto es de frente; para cortar
        tela o material caro, confirma las medidas clave con cinta métrica.
      </p>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Modo de medición">
        {modos.map(([m, label]) => (
          <button key={m} type="button" role="tab" aria-selected={modo === m}
            className={btn + (modo === m ? " bg-blue-700 text-white" : "")}
            onClick={() => setModo(m)}>{label}</button>
        ))}
      </div>
      {msg && <p role="status" className="text-sm font-semibold">{msg}</p>}

      {modo === "foto" && (
        <>
          <MedidorFoto titulo="Medir sobre una foto"
            guia="Pon un folio A4 (o un metro) pegado al objeto, haz la foto de frente, marca la referencia y luego mide ancho, alto, largo o diámetro. Puedes sacar varias medidas de la misma foto cambiando la etiqueta."
            onMedidas={setFrente} />
          <button type="button" className={btn + " bg-blue-700 text-white"} disabled={!frente.length}
            onClick={() => guardarMedidas(frente, "Foto")}>Guardar medidas en el historial</button>
        </>
      )}

      {modo === "3d" && (
        <>
          <p className="text-sm">Para el 3D hacen falta <strong>dos fotos</strong> (frente y lateral), cada una
            con su referencia. La de arriba es opcional y confirma ancho y fondo. Así obtienes
            ancho × alto × fondo y el volumen aproximado de la caja que ocuparía el objeto.</p>
          <MedidorFoto titulo="1. Foto de frente" guia="Referencia junto al objeto. Mide «Ancho» y «Alto»."
            onMedidas={setFrente} />
          <MedidorFoto titulo="2. Foto lateral" guia="Desde el lado, con referencia. Mide «Fondo» (o «Largo») y, si quieres, «Alto» otra vez para comprobar."
            onMedidas={setLateral} />
          <MedidorFoto titulo="3. Foto desde arriba (opcional)" guia="Confirma «Ancho» y «Fondo» vistos desde arriba."
            onMedidas={setArriba} />
          {caja ? (
            <div className="rounded-2xl border p-4">
              <h3 className="text-lg font-bold">Objeto 3D (estimación)</h3>
              <p className="text-2xl font-bold">{fmt(caja.ancho)} × {fmt(caja.alto)} × {fmt(caja.fondo)} cm</p>
              <p>Ancho × alto × fondo · Volumen de la caja envolvente ≈ {fmt(caja.volumen / 1000, 1)} litros
                ({fmt(caja.volumen / 1e6, 3)} m³) · Superficie ≈ {fmt(caja.superficie / 10000, 2)} m²</p>
              <button type="button" className={btn + " mt-2 bg-blue-700 text-white"}
                onClick={() => guardarMedidas([
                  { id: "a", etiqueta: "Ancho", cm: caja.ancho },
                  { id: "b", etiqueta: "Alto", cm: caja.alto },
                  { id: "c", etiqueta: "Fondo", cm: caja.fondo },
                ], "Objeto 3D")}>Guardar en el historial</button>
            </div>
          ) : (
            <p className="rounded-xl border p-4 text-sm">Falta alguna medida: ancho y alto en la foto de
              frente, y fondo en la lateral. En cuanto estén, aquí verás el 3D completo.</p>
          )}
        </>
      )}

      {modo === "sofa" && (
        <>
          <p className="text-sm">Mide el sofá en el modo <strong>Objeto 3D</strong> (frente: ancho total y alto
            de respaldo; lateral: fondo) o con cinta, y completa aquí las medidas en cm. Puedes corregir
            cualquier número a mano. La funda se calcula por piezas con la holgura que elijas.</p>
          {(ancho3d || alto3d || fondo3d) && (
            <button type="button" className={btn}
              onClick={() => setSofa((s) => ({
                ...s,
                anchoTotal: ancho3d ? String(Math.round(ancho3d)) : s.anchoTotal,
                altoRespaldo: alto3d ? String(Math.round(alto3d)) : s.altoRespaldo,
                fondo: fondo3d ? String(Math.round(fondo3d)) : s.fondo,
              }))}>Rellenar con las medidas de las fotos</button>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Campo label="Ancho total (brazo a brazo, cm)" value={sofa.anchoTotal} set={setS("anchoTotal")} />
            <Campo label="Fondo total (cm)" value={sofa.fondo} set={setS("fondo")} />
            <Campo label="Alto de respaldo (cm)" value={sofa.altoRespaldo} set={setS("altoRespaldo")} />
            <Campo label="Alto de asiento (cm)" value={sofa.altoAsiento} set={setS("altoAsiento")} />
            <Campo label="Ancho de cada brazo (cm)" value={sofa.anchoBrazo} set={setS("anchoBrazo")} />
            <Campo label="Alto de cada brazo (cm)" value={sofa.altoBrazo} set={setS("altoBrazo")} />
            <Campo label="Fondo del asiento (cm, opcional)" value={sofa.fondoAsiento} set={setS("fondoAsiento")} />
            <Campo label="Holgura por lado (cm)" value={holgura} set={setHolgura} />
            <Campo label="Ancho de la tela (cm)" value={anchoTela} set={setAnchoTela} />
          </div>
          {funda ? (
            <div className="space-y-2 rounded-2xl border p-4">
              <h3 className="text-lg font-bold">Piezas de tela (con holgura incluida)</h3>
              {funda.piezas.map((p) => (
                <div key={p.nombre} className="flex justify-between rounded-xl border p-3">
                  <span>{p.nombre}{p.cantidad > 1 ? ` ×${p.cantidad}` : ""}</span>
                  <strong>{fmt(p.anchoCm, 0)} × {fmt(p.altoCm, 0)} cm</strong>
                </div>
              ))}
              <p>Ancho interior entre brazos: {fmt(funda.anchoInteriorCm, 0)} cm ·
                Tela total ≈ <strong>{fmt(funda.areaTotalM2, 2)} m²</strong>, unos{" "}
                <strong>{fmt(funda.metrosTela, 1)} metros lineales</strong> de tela de {anchoTela} cm de
                ancho (incluye 15% de desperdicio de corte).</p>
              <p className="text-xs text-slate-500">Antes de cortar, confirma ancho total, fondo y alto de
                respaldo con cinta métrica: la foto estima, la cinta manda.</p>
              <button type="button" className={btn + " bg-blue-700 text-white"}
                onClick={() => guardarMedidas([
                  { id: "s1", etiqueta: "Ancho total sofá", cm: num(sofa.anchoTotal) },
                  { id: "s2", etiqueta: "Fondo sofá", cm: num(sofa.fondo) },
                  { id: "s3", etiqueta: "Alto respaldo sofá", cm: num(sofa.altoRespaldo) },
                ], "Funda de sofá")}>Guardar medidas del sofá</button>
            </div>
          ) : (
            <p className="rounded-xl border p-4 text-sm">{fundaError || "Completa las medidas del sofá."}</p>
          )}
        </>
      )}

      {modo === "calc" && (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <Campo label="Largo / ancho (cm)" value={calc.a} set={setC("a")} />
            <Campo label="Ancho / alto (cm)" value={calc.b} set={setC("b")} />
            <Campo label="Fondo (cm)" value={calc.c} set={setC("c")} />
          </div>
          {num(calc.a) > 0 && num(calc.b) > 0 && (
            <p className="rounded-xl border p-3">Área rectángulo: <strong>
              {fmt(areaRectangulo(num(calc.a), num(calc.b)) / 10000, 2)} m²</strong>
              {num(calc.c) > 0 && <> · Volumen caja: <strong>
                {fmt(volumenPrisma(num(calc.a), num(calc.b), num(calc.c)) / 1000, 1)} litros</strong></>}
            </p>
          )}
          <Campo label="Radio de un círculo / cilindro (cm)" value={calc.radio} set={setC("radio")} />
          {num(calc.radio) > 0 && (
            <p className="rounded-xl border p-3">Diámetro: <strong>{fmt(num(calc.radio) * 2)} cm</strong> ·
              Circunferencia: <strong>{fmt(circunferencia(num(calc.radio) * 2))} cm</strong> ·
              Área: <strong>{fmt(areaCirculo(num(calc.radio)), 0)} cm²</strong>
              {num(calc.c) > 0 && <> · Volumen cilindro (alto = fondo): <strong>
                {fmt(volumenCilindro(num(calc.radio), num(calc.c)) / 1000, 1)} litros</strong></>}
            </p>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Campo label="Desnivel (cm)" value={calc.desnivel} set={setC("desnivel")} />
            <Campo label="Distancia horizontal (cm)" value={calc.distancia} set={setC("distancia")} />
          </div>
          {num(calc.distancia) > 0 && (
            <p className="rounded-xl border p-3">Pendiente: <strong>
              {fmt(pendientePorcentaje(num(calc.desnivel), num(calc.distancia)), 2)}%</strong> (
              {fmt(pendienteGrados(num(calc.desnivel), num(calc.distancia)), 2)}°)</p>
          )}
        </div>
      )}

      <div className="space-y-2">
        <h2 className="text-lg font-bold">Historial ({entries.length})</h2>
        <p className="text-xs text-slate-500">Se guarda solo en este navegador/dispositivo (todavía no se
          sincroniza entre dispositivos ni se asocia a clientes o partes). Exporta el CSV para conservarlo.</p>
        <button type="button" className={btn} disabled={!entries.length} onClick={exportCsv}>Exportar CSV</button>
        {entries.map((e) => (
          <div key={e.id} className="flex flex-wrap items-center gap-2 rounded-xl border p-3">
            <input className="min-w-40 flex-1 rounded-lg border px-2 py-2 dark:bg-slate-800" value={e.name}
              aria-label="Nombre de la medición" maxLength={120}
              onChange={(ev) => persist(entries.map((x) => x.id === e.id ? { ...x, name: ev.target.value } : x))} />
            <strong>{fmt(e.distance, 2)} {e.unit}</strong>
            <span className="text-xs text-slate-500">{new Date(e.date).toLocaleDateString("es-ES")}</span>
            <button type="button" className={btn}
              onClick={() => persist(entries.filter((x) => x.id !== e.id))}>Borrar</button>
          </div>
        ))}
      </div>
    </section>
  );
}
