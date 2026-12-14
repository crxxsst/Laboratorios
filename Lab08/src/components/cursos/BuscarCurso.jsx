import CursosTabla from "./CursosTabla";

function BuscarCurso({
  search,
  setSearch,
  handleSearch,
  handleClearSearch,
  loading,
  courses,
  handleEdit,
  handleDelete,
}) {
  return (
    <div>
      <h2>Consulta de cursos</h2>

      <div style={{ display: "flex", gap: "10px", marginBottom: "20px" }}>
        <input
          type="text"
          placeholder="Buscar por nombre o código"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSearch()}
        />

        <button onClick={handleSearch} className="btn btn-primary">
          Buscar
        </button>
        <button onClick={handleClearSearch} className="btn btn-secondary">
          Limpiar
        </button>
      </div>

      {loading ? (
        <p>Cargando cursos...</p>
      ) : (
        <CursosTabla
          courses={courses}
          handleEdit={handleEdit}
          handleDelete={handleDelete}
        />
      )}
    </div>
  );
}

export default BuscarCurso;
