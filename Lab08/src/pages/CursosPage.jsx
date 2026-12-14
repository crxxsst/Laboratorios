import { useState, useEffect } from "react";
import {
  obtenerCursos,
  guardarCurso,
  eliminarCurso,
} from "../service/cursosService";
import BuscarCurso from "../components/cursos/BuscarCurso";
import FormCurso from "../components/cursos/FormCurso";



const initialForm = {
  id: "",
  codigo: "",
  nombre: "",
  creditos: "",
};

function CursosPage() {
  // Estado del formulario
  const [form, setForm] = useState(initialForm);

  // Estado de la lista de cursos
  const [courses, setCourses] = useState([]);

  // Estado del texto de búsqueda
  const [search, setSearch] = useState("");

  // Estado para mostrar carga
  const [loading, setLoading] = useState(true);

  /*
    ------------------------------------------------------------
    Cargar cursos
    ------------------------------------------------------------
  */
  const loadCourses = async (searchText = "") => {
    try {
      setLoading(true);
      const data = await obtenerCursos(searchText);
      setCourses(data);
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
    Se ejecuta una vez al cargar la página.
  */
  useEffect(() => {
    let activo = true;

    obtenerCursos()
      .then((data) => {
        if (activo) setCourses(data);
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
    Guardar curso
    ------------------------------------------------------------
    Si el formulario tiene id, actualiza.
    Si no tiene id, crea un nuevo registro.
  */
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      if (!form.codigo.trim() || !form.nombre.trim() || form.creditos === "") {
        alert("Debe completar código, nombre y créditos");
        return;
      }

      if (Number(form.creditos) < 0) {
        alert("Los créditos no pueden ser negativos");
        return;
      }

      await guardarCurso(form);
      setForm(initialForm);
      await loadCourses(search);
    } catch (error) {
      console.error(error);
      alert(error.message);
    }
  };

  /*
    ------------------------------------------------------------
    Editar curso
    ------------------------------------------------------------
    Carga los datos de la fila seleccionada en el formulario.
  */
  const handleEdit = (course) => {
    setForm({
      id: course.id || "",
      codigo: course.codigo || "",
      nombre: course.nombre || "",
      creditos: course.creditos ?? "",
    });
  };

  /*
    ------------------------------------------------------------
    Eliminar curso
    ------------------------------------------------------------
  */
  const handleDelete = async (id) => {
    const ok = confirm("¿Desea eliminar este curso?");
    if (!ok) return;

    try {
      await eliminarCurso(id);
      await loadCourses(search);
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
    Buscar cursos
    ------------------------------------------------------------
  */
  const handleSearch = async () => {
    await loadCourses(search);
  };

  /*
    ------------------------------------------------------------
    Limpiar búsqueda
    ------------------------------------------------------------
  */
  const handleClearSearch = async () => {
    setSearch("");
    await loadCourses("");
  };

  return (
    <div>
      <FormCurso
        form={form}
        handleChange={handleChange}
        handleSubmit={handleSubmit}
        handleCancel={handleCancel}
      />

      <hr />

      <BuscarCurso
        search={search}
        setSearch={setSearch}
        courses={courses}
        loading={loading}
        handleSearch={handleSearch}
        handleClearSearch={handleClearSearch}
        handleEdit={handleEdit}
        handleDelete={handleDelete}
      />
    </div>
  );
}

export default CursosPage;
