// Mantiene la selección (barbero y servicio) a lo largo del flujo de reserva
// usando parámetros de la URL: ?barbero=carlos&servicio=clasico
const params = new URLSearchParams(location.search);
const barberoId  = BARBEROS[params.get("barbero")]  ? params.get("barbero")  : null;
const servicioId = SERVICIOS[params.get("servicio")] ? params.get("servicio") : null;

function conSeleccion(url, extra = {}) {
  const p = new URLSearchParams();
  if (barberoId)  p.set("barbero", barberoId);
  if (servicioId) p.set("servicio", servicioId);
  for (const [k, v] of Object.entries(extra)) p.set(k, v);
  const q = p.toString();
  return q ? `${url}?${q}` : url;
}

// Enlaces marcados con data-flujo se reescriben con la selección actual
document.querySelectorAll("a[data-flujo]").forEach((a) => {
  const extra = a.dataset.servicio ? { servicio: a.dataset.servicio } : {};
  a.href = conSeleccion(a.dataset.flujo, extra);
});

// Aviso de barbero elegido (si existe un <p id="barbero-elegido">)
const aviso = document.getElementById("barbero-elegido");
if (aviso) {
  aviso.textContent = barberoId
    ? "Barbero elegido: " + BARBEROS[barberoId].nombre
    : "Aún no has elegido barbero.";
}
