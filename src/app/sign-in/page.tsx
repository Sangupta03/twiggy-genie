import { AuthForm } from "../auth-form";
import { FrontDoor } from "../front-door";

export default function SignInPage() {
  return (
    <FrontDoor>
      <AuthForm mode="sign-in" />
    </FrontDoor>
  );
}
