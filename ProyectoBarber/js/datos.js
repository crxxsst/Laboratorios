// Catálogo temporal (datos de ejemplo). Cuando existan las tablas en Supabase,
// reemplazar por consultas: supabase.from('barbero').select() / from('servicio').select()
const BARBEROS = {
  carlos:  { nombre: "Carlos Rodríguez", especialidad: "Cortes clásicos" },
  andres:  { nombre: "Andrés Vargas",    especialidad: "Degradados" },
  daniel:  { nombre: "Daniel Mora",      especialidad: "Barba y cabello" }
};

const SERVICIOS = {
  clasico:    { nombre: "Corte clásico",   categoria: "Cortes para hombre", precio: 4000, minutos: 30, descripcion: "Un corte tradicional y elegante para cualquier ocasión." },
  degradado:  { nombre: "Degradado",       categoria: "Cortes para hombre", precio: 5000, minutos: 40, descripcion: "Corte moderno con transiciones suaves y acabado preciso." },
  mujer:      { nombre: "Corte de cabello",categoria: "Cortes para mujer",  precio: 6000, minutos: 45, descripcion: "Corte personalizado según tu estilo." },
  infantil:   { nombre: "Corte infantil",  categoria: "Cortes para niños",  precio: 3000, minutos: 25, descripcion: "Un corte cómodo para los más pequeños." }
};

const colones = (n) => "₡" + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
