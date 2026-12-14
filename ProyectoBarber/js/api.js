import { supabase } from "../supabase.js";
export { supabase };

export { getCliente, setCliente, borrarCliente } from "./cliente.js";

const num = (v) => (/^\d+$/.test(v ?? "") ? Number(v) : null);
export const params = new URLSearchParams(location.search);
export const barberoId = num(params.get("barbero"));
export const servicioId = num(params.get("servicio"));

// al seleccionar barbero y servicio se gauradn al navegat en otras paginas
export function conSeleccion(url, extra = {}) {
  const p = new URLSearchParams();
  if (barberoId) p.set("barbero", barberoId);
  if (servicioId) p.set("servicio", servicioId);
  for (const [k, v] of Object.entries(extra)) p.set(k, v);
  const q = p.toString();
  return q ? `${url}?${q}` : url;
}

// datos para recibir sinpes
export const SINPE = { numero: "8888-8888", nombre: "Barber Shop" };

export const colones = (n) => "₡" + String(Math.round(Number(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
export const nombreCompleto = (b) => [b.nombre, b.apellidos].filter(Boolean).join(" ");

//crea elemetos html mas facil
export function el(tag, props = {}, ...hijos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") e.className = v;
    else if (k === "text") e.textContent = v;
    else e.setAttribute(k, v);
  }
  e.append(...hijos.filter((h) => h != null));
  return e;
}

const SVG_BARBERO = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg>';
const SVG_CORTE = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12"/></svg>';

//garda una foto, si no hay crea u n svg como icino
export function foto(url, tipo, alt) {
  const clase = tipo === "barbero" ? "foto-barbero" : "foto-corte";
  if (url) return el("img", { src: url, class: clase, alt, loading: "lazy" });
  const d = el("div", { class: clase });
  d.innerHTML = tipo === "barbero" ? SVG_BARBERO : SVG_CORTE; // constantes propias, no datos externos
  return d;
}

export function mensaje(contenedor, texto) {
  contenedor.replaceChildren(el("p", { class: "vacio", text: texto }));
}