import AuthShell from "../components/auth/AuthShell";
import { Login as LoginComponent } from "../components";

function Login() {
  return (
    <AuthShell>
      <LoginComponent />
    </AuthShell>
  );
}

export default Login;
