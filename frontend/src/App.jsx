import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import { Loading } from './components/ui.jsx';
import { useAuth } from './context/AuthContext.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Dashboard from './pages/student/Dashboard.jsx';
import CoursePage from './pages/student/CoursePage.jsx';
import AssignmentPage from './pages/student/AssignmentPage.jsx';
import Assignments from './pages/student/Assignments.jsx';
import Overview from './pages/admin/Overview.jsx';
import CourseDetail from './pages/admin/CourseDetail.jsx';
import AssignmentDetail from './pages/admin/AssignmentDetail.jsx';

const home = (user) => (user.role === 'admin' ? '/admin' : '/dashboard');

/** Gate a route by login state and (optionally) role. */
function Guard({ role, children }) {
  const { user, ready } = useAuth();
  if (!ready) return <div className="p-10"><Loading /></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to={home(user)} replace />;
  return children;
}

/** Keep signed-in people out of the login and register screens. */
function GuestOnly({ children }) {
  const { user, ready } = useAuth();
  if (!ready) return null;
  return user ? <Navigate to={home(user)} replace /> : children;
}

function RootRedirect() {
  const { user, ready } = useAuth();
  if (!ready) return null;
  return <Navigate to={user ? home(user) : '/login'} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
      <Route path="/register" element={<GuestOnly><Register /></GuestOnly>} />

      <Route
        element={
          <Guard role="student">
            <Layout />
          </Guard>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/courses/:courseId" element={<CoursePage />} />
        <Route path="/assignments" element={<Assignments />} />
        <Route path="/assignments/:id" element={<AssignmentPage />} />
      </Route>

      <Route
        element={
          <Guard role="admin">
            <Layout />
          </Guard>
        }
      >
        <Route path="/admin" element={<Overview />} />
        <Route path="/admin/courses/:courseId" element={<CourseDetail />} />
        <Route path="/admin/assignments/:id" element={<AssignmentDetail />} />
      </Route>

      <Route path="*" element={<RootRedirect />} />
    </Routes>
  );
}
