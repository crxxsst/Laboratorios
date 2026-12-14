// src/service/cursosService.js

// Importamos el cliente de Supabase ya configurado
import { supabase } from "../supabaseClient";

/*
  ============================================================
  cursosService.js
  ============================================================

  Propósito:
  Centralizar todas las operaciones de base de datos
  relacionadas con la tabla "cursos".

  Sigue exactamente el mismo formato que estudianteService.js.
*/

/*
  ------------------------------------------------------------
  Nombre de la tabla y columnas
  ------------------------------------------------------------
*/
const TABLA_NOMBRE = "cursos";
const COLUMNAS_MOSTRAR = "id, codigo, nombre, creditos";

/*
  ------------------------------------------------------------
  mapCursoPayload
  ------------------------------------------------------------
  Recibe un objeto curso y devuelve solo los campos
  necesarios para la base de datos.

  - Limpia los textos (trim)
  - Convierte créditos a número (el input devuelve texto,
    y de la base de datos llega como número, por eso no se
    puede usar trim() directamente)
*/
const mapCursoPayload = (curso) => ({
  codigo: String(curso.codigo ?? "").trim(),
  nombre: String(curso.nombre ?? "").trim(),
  creditos:
    curso.creditos === "" || curso.creditos == null
      ? null
      : Number(curso.creditos),
});

/*
  ------------------------------------------------------------
  Obtener cursos
  ------------------------------------------------------------
  Parámetro opcional:
  - search: texto para filtrar por nombre o código
*/
export const obtenerCursos = async (search = "") => {
  let query = supabase
    .from(TABLA_NOMBRE)
    .select(COLUMNAS_MOSTRAR)
    .order("id", { ascending: true });

  const term = search.trim();

  if (term) {
    query = query.or(`nombre.ilike.%${term}%,codigo.ilike.%${term}%`);
  }

  const { data, error } = await query;

  if (error) {
    console.error("Error al cargar cursos:", error);
    throw new Error("No se pudieron cargar los cursos");
  }

  return data;
};

/*
  ------------------------------------------------------------
  Obtener curso por ID
  ------------------------------------------------------------
*/
export const obtenerCursoPorId = async (id) => {
  const { data, error } = await supabase
    .from(TABLA_NOMBRE)
    .select(COLUMNAS_MOSTRAR)
    .eq("id", id)
    .single();

  if (error) {
    console.error("Error al obtener curso:", error);
    throw new Error("No se pudo obtener el curso");
  }

  return data;
};

/*
  ------------------------------------------------------------
  Crear curso
  ------------------------------------------------------------
*/
export const crearCurso = async (curso) => {
  const payload = mapCursoPayload(curso);

  const { data, error } = await supabase
    .from(TABLA_NOMBRE)
    .insert([payload])
    .select(COLUMNAS_MOSTRAR)
    .single();

  if (error) {
    console.error("Error al crear curso:", error);
    throw new Error("No se pudo crear el curso");
  }

  return data;
};

/*
  ------------------------------------------------------------
  Actualizar curso
  ------------------------------------------------------------
*/
export const actualizarCurso = async (id, curso) => {
  const payload = mapCursoPayload(curso);

  const { data, error } = await supabase
    .from(TABLA_NOMBRE)
    .update(payload)
    .eq("id", id)
    .select(COLUMNAS_MOSTRAR)
    .single();

  if (error) {
    console.error("Error al actualizar curso:", error);
    throw new Error("No se pudo actualizar el curso");
  }

  return data;
};

/*
  ------------------------------------------------------------
  Eliminar curso
  ------------------------------------------------------------
*/
export const eliminarCurso = async (id) => {
  const { error } = await supabase.from(TABLA_NOMBRE).delete().eq("id", id);

  if (error) {
    console.error("Error al eliminar curso:", error);
    throw new Error("No se pudo eliminar el curso");
  }

  return true;
};

/*
  ------------------------------------------------------------
  Guardar curso (create o update)
  ------------------------------------------------------------
  Decide automáticamente si:
  - Crear (si no tiene id)
  - Actualizar (si ya tiene id)
*/
export const guardarCurso = async (curso) => {
  if (curso.id) {
    return await actualizarCurso(curso.id, curso);
  }

  return await crearCurso(curso);
};
