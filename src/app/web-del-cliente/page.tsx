import { Breadcrumbs } from "@/components/Breadcrumbs";

const PUBLIC_PATH = "/s-h-electricas";

export default function WebDelClientePage() {
  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-12">
      <Breadcrumbs items={[{ label: "Web del cliente", href: "/web-del-cliente" }]} />
      <h1 className="text-2xl font-bold text-slate-900">Web del cliente · S&amp;H Eléctricas</h1>
      <p className="text-slate-600">
        Web comercial pública (negro y amarillo). Se abre sin iniciar sesión y no da acceso a la gestión interna.
      </p>
      <div className="flex flex-wrap gap-3">
        <a href={PUBLIC_PATH} target="_blank" rel="noopener noreferrer"
           className="rounded-lg bg-yellow-400 px-5 py-3 font-bold text-black hover:bg-yellow-300">
          Abrir web comercial
        </a>
      </div>
      <p className="text-sm text-slate-500">
        Enlace público: <code>{PUBLIC_PATH}</code> (añade tu dominio delante para compartirlo).
        Datos de contacto mostrados en la web (teléfono/WhatsApp 609 421 750, Bizkaia): pendientes de confirmación por el titular.
      </p>
    </div>
  );
}
