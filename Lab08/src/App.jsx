import { BrowserRouter, NavLink, Navigate, Route, Routes } from "react-router-dom";
import EstudiantesPage from "./pages/EstudiantesPage";
import CursosPage from "./pages/CursosPage";

/*
  ============================================================
  App.jsx
  ============================================================

  Este componente solo se encarga de:
  - definir la navegación (menú)
  - definir las rutas de la aplicación

  Cada página (EstudiantesPage, CursosPage) maneja su propio
  estado y usa su propio service para hablar con Supabase.
*/

const linkStyle = ({ isActive }) => ({
  marginRight: "16px",
  fontWeight: isActive ? "700" : "400",
});

function App() {
  return (
    /*
      basename toma el valor de "base" en vite.config.js
      (/Laboratorios/Lab08/dist/) para que las rutas funcionen
      también cuando el proyecto se publica en una subcarpeta.
    */
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <div style={{ maxWidth: "1100px", margin: "0 auto", padding: "20px" }}>
        <h1>Laboratorio 8 - React Estudiantes y Cursos</h1>
        <p>Introducción a React con separación de responsabilidades.</p>

        <nav style={{ marginBottom: "20px" }}>
          <NavLink to="/estudiantes" style={linkStyle}>
            Estudiantes
          </NavLink>
          <NavLink to="/cursos" style={linkStyle}>
            Cursos
          </NavLink>
        </nav>

        <Routes>
          <Route path="/" element={<Navigate to="/estudiantes" replace />} />
          <Route path="/estudiantes" element={<EstudiantesPage />} />
          <Route path="/cursos" element={<CursosPage />} />
          <Route path="*" element={<Navigate to="/estudiantes" replace />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;
