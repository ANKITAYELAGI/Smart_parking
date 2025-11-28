import { Navigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export default function UserOnlyRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) return null;

  // ❌ If not logged in → send to login
  if (!user) return <Navigate to="/login" replace />;

  // ❌ If admin tries to access user dashboard → block
  if (user.role === "admin") return <Navigate to="/admin" replace />;

  // ✔ Normal user → allow
  return children;
}
