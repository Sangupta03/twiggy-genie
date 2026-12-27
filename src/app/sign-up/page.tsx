import { AuthForm } from "../auth-form";
import { FrontDoor } from "../front-door";

export default function SignUpPage() {
  return (
    <FrontDoor>
      <AuthForm mode="sign-up" />
    </FrontDoor>
  );
}
