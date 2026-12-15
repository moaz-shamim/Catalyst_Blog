import AuthShell from "../components/auth/AuthShell";
import { Signup as SignupComponent } from "../components";

function Signup() {
  return (
    <AuthShell>
      <SignupComponent />
    </AuthShell>
  );
}

export default Signup;
