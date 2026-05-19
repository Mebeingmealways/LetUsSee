import { Link } from "react-router-dom";
import { useNation } from "@/features/theme/useNation";
import { NATION_META } from "@/features/theme/nations";

export function Placeholder({ title, body }: { title: string; body: string }) {
  const { nation } = useNation();
  const meta = NATION_META[nation];
  return (
    <div className={`relative min-h-dvh ${meta.particles}`}>
      <div className="relative z-10 mx-auto flex min-h-dvh max-w-lg flex-col items-center justify-center px-6 py-10 text-center">
        <div className="title mb-2 text-3xl">{title}</div>
        <p className="subtle mb-8">{body}</p>
        <Link to="/" className="btn btn-primary">
          Back home
        </Link>
      </div>
    </div>
  );
}
