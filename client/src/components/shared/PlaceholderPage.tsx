import { useEffect, useState } from "react";

type PlaceholderPageProps = {
  title: string;
  description: string;
};

export function PlaceholderPage({ title, description }: PlaceholderPageProps) {
  const [health, setHealth] = useState<"checking" | "connected" | "unavailable">("checking");

  useEffect(() => {
    fetch("/api/health")
      .then((response) => {
        if (!response.ok) throw new Error("Health check failed");
        setHealth("connected");
      })
      .catch(() => setHealth("unavailable"));
  }, []);

  return (
    <main className="page">
      <div className="page-heading">
        <p className="eyebrow">Immortal Cultivation</p>
        <h1>{title}</h1>
      </div>
      <section className="content-card">
        <p>{description}</p>
        {title === "Dashboard" && (
          <div className="status-line" role="status">
            <span className={`status-dot status-${health}`} />
            Backend: {health === "checking" ? "checking..." : health}
          </div>
        )}
      </section>
    </main>
  );
}
