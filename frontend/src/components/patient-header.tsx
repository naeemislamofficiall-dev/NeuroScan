import { messages } from "@/constants/messages";
import { formatDate } from "@/lib/utils";

interface PatientHeaderProps {
  name: string;
  patientCode: string;
  age: number;
  gender: string;
  scanDate: string;
}

const m = messages.scan;

/** Sticky bar so the patient identity stays visible while scrolling a result. */
export function PatientHeader({ name, patientCode, age, gender, scanDate }: PatientHeaderProps) {
  const genderLabel = messages.enums.gender[gender as keyof typeof messages.enums.gender] ?? gender;
  const items: [string, string][] = [
    [m.patientName, name],
    [m.patientId, patientCode],
    [m.age, String(age)],
    [m.gender, genderLabel],
    [m.scanDate, formatDate(scanDate)],
  ];
  return (
    <div className="sticky top-0 z-10 -mx-4 mb-4 border-b border-border bg-surface px-4 py-2">
      <dl className="flex flex-wrap gap-x-6 gap-y-1">
        {items.map(([label, value]) => (
          <div key={label} className="flex gap-1.5">
            <dt className="text-muted-foreground">{label}:</dt>
            <dd className="font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
