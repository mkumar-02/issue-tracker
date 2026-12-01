
from pydantic import BaseModel, Field, field_validator
from typing import Literal


class IssueCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str | None = None
    priority: Literal["low", "medium", "high"] = "medium"
    labels: list[str] = Field(default_factory=list)

    @field_validator("title")
    @classmethod
    def validate_title(cls, value):
        if not value.strip():
            raise ValueError("Title cannot be blank")
        return value.strip()


class IssueUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = None
    priority: Literal["low", "medium", "high"] | None = None
    labels: list[str] | None = None

    @field_validator("title")
    @classmethod
    def validate_title(cls, value):
        if value is not None and not value.strip():
            raise ValueError("Title cannot be blank")
        return value.strip() if value is not None else value


class IssueResponse(BaseModel):
    id: int
    issue_number: int
    title: str
    description: str | None
    priority: str
    status: str
    labels: list[str]
    project_id: int
    created_by_id: int
    assignee_id: int | None

    model_config = {"from_attributes": True}


class IssueAssign(BaseModel):
    assignee_id: int | None
