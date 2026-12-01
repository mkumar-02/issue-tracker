
from pydantic import BaseModel, Field, field_validator


class CommentCreate(BaseModel):
    content: str = Field(min_length=1, max_length=1000)

    @field_validator("content")
    @classmethod
    def validate_content(cls, value):
        if not value.strip():
            raise ValueError("Comment cannot be blank")
        return value.strip()


class CommentResponse(BaseModel):
    id: int
    content: str
    issue_id: int
    user_id: int

    model_config = {"from_attributes": True}
