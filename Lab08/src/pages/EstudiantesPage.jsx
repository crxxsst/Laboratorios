import { useState, useEffect } from "react";
import {
  obtenerEstudiantes,
  guardarEstudiante,
  eliminarEstudiante,
} from "../service/estudianteService";
import BuscarEstudiante from "../components/estudiante/BuscarEstudiante";
import FormEstudiante from "../components/estudiante/FormEstudiante";

/*
  ============================================================
  EstudiantesPage.jsx
  ============================================================

  Página del CRUD de estudiantes.

  Aquí React se encarga de:
  - manejar estado
  - capturar eventos
  - renderizar la interfaz (usando los componentes)

  El service se encarga de:
  - consultar la base de datos
  - insertar
  - actualizar
  - eliminar
*/

const initialForm = {
  id: "",
  nombre: "",
  apellido: "",
  correo: "",
  carrera: "",
  fechaNac: "",
};

function EstudiantesPage() {
  // Estado del formulario
  const [form, setForm] = useState(initialForm);

  // Estado de la lista de estudiantes
  const [students, setStudents] = useState([]);

  // Estado del texto de búsqueda
  const [search, setSearch] = useState("");

  // Estado para mostrar carga
  const [loading, setLoading] = useState(true);

  /*
    ------------------------------------------------------------
    Cargar estudiantes
    ------------------------------------------------------------
    Consulta los datos usando el service y actualiza el estado.
  */
  const loadStudents = async (searchText = "") => {
    try {
      setLoading(true);
      const data = await obtenerEstudiantes(searchText);
      setStudents(data);
    } catch (error) {
      console.error(error);
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  /*
    ------------------------------------------------------------
    useEffect
    ------------------------------------------------------------
    Se ejecuta una vez al cargar la página para traer
    los estudiantes al inicio.
  */
  useEffect(() => {
    let activo = true;

    obtenerEstudiantes()
      .then((data) => {
        if (activo) setStudents(data);
      })
      .catch((error) => {
        console.error(error);
        alert(error.message);
      })
      .finally(() => {
        if (activo) setLoading(false);
      });

    // Evita actualizar el estado si el componente ya se desmontó
    return () => {
      activo = false;
    };
  }, []);

  /*
    ------------------------------------------------------------
    Manejar cambios del formulario
    ------------------------------------------------------------
    Sirve para todos los inputs: toma el name del control
    y actualiza esa propiedad.
  */
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  /*
    ------------------------------------------------------------
    Guardar estudiante
    ------------------------------------------------------------
    Si el formulario tiene id, actualiza.
    Si no tiene id, crea un nuevo registro.
  */
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      if (
        !form.nombre.trim() ||
        !form.apellido.trim() ||
        !form.correo.trim() ||
        !form.carrera.trim()
      ) {
        alert("Debe completar nombre, apellido, correo y carrera");
        return;
      }

      await guardarEstudiante(form);
      setForm(initialForm);
      await loadStudents(search);
    } catch (error) {
      console.error(error);
      alert(error.message);
    }
  };

  /*
    ------------------------------------------------------------
    Editar estudiante
    ------------------------------------------------------------
    Carga los datos de la fila seleccionada en el formulario.
  */
  const handleEdit = (student) => {
    setForm({
      id: student.id || "",
      nombre: student.nombre || "",
      apellido: student.apellido || "",
      correo: student.correo || "",
      carrera: student.carrera || "",
      fechaNac: student.fechaNac || "",
    });
  };

  /*
    ------------------------------------------------------------
    Eliminar estudiante
    ------------------------------------------------------------
    Elimina por id y vuelve a cargar la tabla.
  */
  const handleDelete = async (id) => {
    const ok = confirm("¿Desea eliminar este estudiante?");
    if (!ok) return;

    try {
      await eliminarEstudiante(id);
      await loadStudents(search);
    } catch (error) {
      console.error(error);
      alert(error.message);
    }
  };

  /*
    ------------------------------------------------------------
    Limpiar formulario
    ------------------------------------------------------------
  */
  const handleCancel = () => {
    setForm(initialForm);
  };

  /*
    ------------------------------------------------------------
    Buscar estudiantes
    ------------------------------------------------------------
  */
  const handleSearch = async () => {
    await loadStudents(search);
  };

  /*
    ------------------------------------------------------------
    Limpiar búsqueda
    ------------------------------------------------------------
    Borra el texto y recarga todos los registros.
  */
  const handleClearSearch = async () => {
    setSearch("");
    await loadStudents("");
  };

  return (
    <div>
      <FormEstudiante
        form={form}
        handleChange={handleChange}
        handleSubmit={handleSubmit}
        handleCancel={handleCancel}
      />

      <hr />

      <BuscarEstudiante
        search={search}
        setSearch={setSearch}
        students={students}
        loading={loading}
        handleSearch={handleSearch}
        handleClearSearch={handleClearSearch}
        handleEdit={handleEdit}
        handleDelete={handleDelete}
      />
    </div>
  );
}

export default EstudiantesPage;
