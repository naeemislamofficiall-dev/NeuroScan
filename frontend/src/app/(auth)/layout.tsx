import { BrainIntro } from "@/components/brain-intro";
import "./login.css";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="login-stage">
      <BrainIntro />
      <div className="login-content">{children}</div>
    </div>
  );
}