
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Registro from "./pages/Registro";
import EstudianteCatalogo from "./pages/EstudianteCatalogo";
import DocentePanel from "./pages/DocentePanel";
import AdministradorPanel from "./pages/AdministradorPanel";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/registro" element={<Registro />} />

        <Route path="/estudiante" element={<EstudianteCatalogo />} />
        <Route path="/estudiante/mis-matriculas" element={<EstudianteCatalogo />} />

        <Route path="/docente" element={<DocentePanel />} />

        <Route path="/administrador" element={<AdministradorPanel />} />
        <Route path="/administrador/cursos" element={<AdministradorPanel />} />
        <Route path="/administrador/categorias" element={<AdministradorPanel />} />
        <Route path="/administrador/clases" element={<AdministradorPanel />} />
        <Route path="/administrador/usuarios" element={<AdministradorPanel />} />
        <Route path="/administrador/matriculas" element={<AdministradorPanel />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

