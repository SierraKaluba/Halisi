from datetime import datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, StringConstraints
from typing_extensions import Annotated

Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=160)]


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class UserCreate(BaseModel):
    email: EmailStr
    full_name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]


class UserRead(ORMModel):
    id: int
    email: EmailStr
    full_name: str
    created_at: datetime


class ProjectCreate(BaseModel):
    owner_id: int = Field(gt=0)
    name: Name
    description: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=5000)]
    sector: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
    amount: Decimal = Field(default=0, ge=0, max_digits=12, decimal_places=2)


class ProjectRead(ORMModel):
    id: int
    owner_id: int
    name: str
    description: str
    sector: str
    amount: Decimal
    created_at: datetime


class FundingRequestCreate(BaseModel):
    applicant_id: int = Field(gt=0)
    project_id: int = Field(gt=0)
    amount: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    currency: Annotated[str, StringConstraints(pattern=r"^[A-Z]{3}$")] = "USD"
    purpose: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)]
    risk_level: Literal["low", "medium", "high"] = "medium"
    interest_rate: Annotated[str, StringConstraints(max_length=30)] = "—"


class FundingRequestRead(ORMModel):
    id: int
    applicant_id: int
    project_id: int
    amount: Decimal
    currency: str
    purpose: str
    risk_level: Literal["low", "medium", "high"]
    interest_rate: str
    status: Literal["pending", "under_review", "approved", "rejected"]
    created_at: datetime


class FundingRequestStatusUpdate(BaseModel):
    status: Literal["under_review", "approved", "rejected"]
