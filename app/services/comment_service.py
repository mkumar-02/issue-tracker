
from sqlalchemy.orm import Session

from app.models import Comment, Issue, ProjectMember, User
from app.schemas.comments import CommentCreate
from app.core.exceptions import AppException


def add_comment(db: Session, issue_id: int, data: CommentCreate, current_user: User):
    issue = db.query(Issue).filter(Issue.id == issue_id).first()

    if not issue:
        raise AppException("Issue not found", "ISSUE_NOT_FOUND", 404)

    if issue.status == "closed":
        raise AppException("Cannot comment on a closed issue", "ISSUE_CLOSED", 400)

    membership = db.query(ProjectMember).filter(
        ProjectMember.project_id == issue.project_id,
        ProjectMember.user_id == current_user.id
    ).first()

    if current_user.role != "admin" and not membership:
        raise AppException("You are not a member of this project", "NOT_PROJECT_MEMBER", 403)

    if not data.content.strip():
        raise AppException("Comment cannot be blank", "COMMENT_BLANK", 422)

    comment = Comment(
        content=data.content.strip(),
        issue_id=issue_id,
        user_id=current_user.id
    )

    db.add(comment)
    db.commit()
    db.refresh(comment)

    return comment


def get_issue_comments(db: Session, issue_id: int, current_user: User):
    issue = db.query(Issue).filter(Issue.id == issue_id).first()

    if not issue:
        raise AppException("Issue not found", "ISSUE_NOT_FOUND", 404)

    membership = db.query(ProjectMember).filter(
        ProjectMember.project_id == issue.project_id,
        ProjectMember.user_id == current_user.id
    ).first()

    if current_user.role != "admin" and not membership:
        raise AppException("You are not a member of this project", "NOT_PROJECT_MEMBER", 403)

    return db.query(Comment).filter(
        Comment.issue_id == issue_id
    ).order_by(Comment.created_at.asc(), Comment.id.asc()).all()


def update_comment(db: Session, comment_id: int, data: CommentCreate, current_user: User):
    comment = db.query(Comment).filter(Comment.id == comment_id).first()

    if not comment:
        raise AppException("Comment not found", "COMMENT_NOT_FOUND", 404)

    if comment.user_id != current_user.id:
        raise AppException("You can only edit your own comments", "COMMENT_UPDATE_FORBIDDEN", 403)

    if not data.content.strip():
        raise AppException("Comment cannot be blank", "COMMENT_BLANK", 422)

    comment.content = data.content.strip()

    db.commit()
    db.refresh(comment)

    return comment


def delete_comment(db: Session, comment_id: int, current_user: User):
    comment = db.query(Comment).filter(Comment.id == comment_id).first()

    if not comment:
        raise AppException("Comment not found", "COMMENT_NOT_FOUND", 404)

    if comment.user_id != current_user.id:
        raise AppException("You can only delete your own comments", "COMMENT_DELETE_FORBIDDEN", 403)

    db.delete(comment)
    db.commit()

    return {"message": "Comment deleted successfully"}
