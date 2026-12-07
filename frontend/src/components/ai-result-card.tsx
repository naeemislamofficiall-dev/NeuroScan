import { CLASS_KEYS } from "@/constants/app-config";
import { messages } from "@/constants/messages";
import type { PredictionOut } from "@/lib/api-types";
import { formatScore } from "@/lib/utils";
import { Card, CardTitle } from "./card";
import { StatusBadge } from "./status-badge";

const m = messages.scan;

function suggestion(prediction: PredictionOut): string {
  if (prediction.predicted_class === "no_tumor") return m.aiSuggestionNone;
  return m.aiSuggestion(messages.enums.predictedClass[prediction.predicted_class]);
}

/** Read-only. The AI result is never editable. */
export function AiResultCard({ prediction }: { prediction: PredictionOut }) {
  return (
    <Card aria-label={m.aiResult}>
      <CardTitle>{m.aiResult}</CardTitle>
      <dl className="space-y-3">
        <div>
          <dt className="text-muted-foreground">{m.detection}</dt>
          <dd>
            <StatusBadge kind={prediction.detection} />
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">{m.possibleType}</dt>
          <dd className="font-medium">{suggestion(prediction)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">{m.modelScoreLabel}</dt>
          <dd className="text-4xl font-bold">{formatScore(prediction.score)}</dd>
        </div>
      </dl>
      <h3 className="mb-2 mt-4 font-medium">{m.classScores}</h3>
      <ul className="space-y-2">
        {CLASS_KEYS.map((key) => (
          <li key={key}>
            <div className="flex justify-between">
              <span>{messages.enums.predictedClass[key]}</span>
              <span>{formatScore(prediction.class_scores[key])}</span>
            </div>
            <div className="h-2 rounded bg-muted" aria-hidden>
              <div
                className="h-2 rounded bg-primary"
                style={{ width: `${prediction.class_scores[key] * 100}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-muted-foreground">
        {m.modelVersion}: {prediction.model_version}
      </p>
      <p className="mt-1 text-muted-foreground">{m.aiNotEditable}</p>
    </Card>
  );
}
