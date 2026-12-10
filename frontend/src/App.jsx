
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Panel from "./pages/Panel";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />

        <Route
          path="/estudiante"
          element={<Panel rol="estudiante" />}
        />

        <Route
          path="/docente"
          element={<Panel rol="docente" />}
        />

        <Route
          path="/administrador"
          element={<Panel rol="administrador" />}
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
