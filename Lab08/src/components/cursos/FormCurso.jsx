function FormCurso({ form, handleChange, handleSubmit, handleCancel }) {
  return (
    <div>
      <h2>{form.id ? "Editar curso" : "Agregar curso"}</h2>

      <form onSubmit={handleSubmit}>
        <div style={{ display: "grid", gap: "10px", marginBottom: "20px" }}>
          <input
            type="text"
            name="codigo"
            placeholder="Código (ej. INF-101)"
            value={form.codigo}
            onChange={handleChange}
          />

          <input
            type="text"
            name="nombre"
            placeholder="Nombre del curso"
            value={form.nombre}
            onChange={handleChange}
          />

          <input
            type="number"
            name="creditos"
            placeholder="Créditos"
            min="0"
            value={form.creditos}
            onChange={handleChange}
          />
        </div>

        <div style={{ display: "flex", gap: "10px", marginBottom: "20px" }}>
          <button type="submit">{form.id ? "Actualizar" : "Agregar"}</button>
          <button type="button" onClick={handleCancel}>
            Cancelar
          </button>
        </div>
      </form>
    </div>
  );
}

export default FormCurso;
