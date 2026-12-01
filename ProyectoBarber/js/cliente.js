// Cliente registrado en este navegador. Usa localStorage (sobrevive a pestañas nuevas y reinicios).
const K = "cliente";

export function getCliente() {
  try {
    let v = JSON.parse(localStorage.getItem(K));
    if (!v) { v = JSON.parse(sessionStorage.getItem(K)); if (v) localStorage.setItem(K, JSON.stringify(v)); }
    return v && v.nombre && v.correo ? v : null;
  } catch (e) { return null; }
}
export function setCliente(c) { try { localStorage.setItem(K, JSON.stringify(c)); } catch (e) {} }
export function borrarCliente() { try { localStorage.removeItem(K); sessionStorage.removeItem(K); } catch (e) {} }

// Muestra "Hola, Nombre" en la barra de navegación de las páginas públicas
function pintarSaludo() {
  const nav = document.querySelector(".navbar-nav");
  if (!nav || document.getElementById("cerrar-sesion") || document.getElementById("nav-cliente")) return;
  const c = getCliente();
  if (!c) return;
  const a = document.createElement("a");
  a.className = "nav-link";
  a.id = "nav-cliente";
  a.href = "index.html";
  a.title = "Ver o cambiar mis datos";
  a.textContent = "Hola, " + c.nombre.split(" ")[0];
  nav.append(a);
}
pintarSaludo();