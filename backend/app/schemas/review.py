from pydantic import BaseModel, Field, model_validator

from app.models.enums import ReviewDecision


class ReviewCreate(BaseModel):
    decision: ReviewDecision
    final_impression: str = Field(min_length=1, max_length=5000)
    disagree_reason: str | None = Field(default=None, max_length=2000)

    @model_validator(mode="after")
    def _reason_required_on_disagree(self) -> "ReviewCreate":
        if self.decision == ReviewDecision.DISAGREE and not (self.disagree_reason or "").strip():
            raise ValueError("disagree_reason_required")
        return self
