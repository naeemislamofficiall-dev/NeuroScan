import { Card } from "./card";

export function StatCard({ label, value }: { label: string; value: number | null }) {
  return (
    <Card>
      <p className="text-muted-foreground">{label}</p>
      <p className="text-3xl font-bold">{value ?? "-"}</p>
    </Card>
  );
}
