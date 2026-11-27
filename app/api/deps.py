"""API dependencies and lookup helpers."""

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.db_models import Claim


def get_claim_or_404(db: Session, claim_id_or_number: str) -> Claim:
    """Resolve a claim by UUID or human-readable claim_number."""
    claim = (
        db.query(Claim)
        .filter((Claim.id == claim_id_or_number) | (Claim.claim_number == claim_id_or_number))
        .first()
    )
    if not claim:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Claim '{claim_id_or_number}' not found.",
        )
    return claim
