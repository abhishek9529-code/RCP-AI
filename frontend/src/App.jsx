import { BrowserRouter, Routes, Route } from "react-router-dom";

import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Tasks from "./pages/Tasks";
import Goals from "./pages/Goals";
import Calendar from "./pages/Calendar";
import Files from "./pages/Files";
import Notes from "./pages/Notes";
import Communication from "./pages/Communication";

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Landing */}
        <Route
          path="/"
          element={<Landing />}
        />

        {/* Authentication */}
        <Route
          path="/login"
          element={<Login />}
        />

        <Route
          path="/register"
          element={<Register />}
        />

        {/* Main Dashboard */}
        <Route
          path="/dashboard"
          element={<Dashboard />}
        />

        {/* Workspace Modules */}
        <Route
          path="/tasks"
          element={<Tasks />}
        />

        <Route
          path="/goals"
          element={<Goals />}
        />

        <Route
          path="/calendar"
          element={<Calendar />}
        />

        <Route
          path="/files"
          element={<Files />}
        />

        <Route
          path="/notes"
          element={<Notes />}
        />

        {/* Communication */}
        <Route
          path="/communication"
          element={<Communication />}
        />

      </Routes>
    </BrowserRouter>
  );
}

export default App;