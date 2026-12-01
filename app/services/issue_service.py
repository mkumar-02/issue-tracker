
from sqlalchemy.orm import Session

from app.models import Issue, Project, ProjectMember, User
from app.schemas.issues import IssueCreate, IssueUpdate, IssueAssign
from app.core.exceptions import AppException


def create_issue(db: Session, project_id: int, issue_data: IssueCreate, current_user: User):
    project = db.query(Project).filter(Project.id == project_id).first()

    if not project:
        raise AppException("Project not found", "PROJECT_NOT_FOUND", 404)

    membership = db.query(ProjectMember).filter(
        ProjectMember.project_id == project_id,
        ProjectMember.user_id == current_user.id
    ).first()

    if current_user.role != "admin" and not membership:
        raise AppException("You are not a member of this project", "NOT_PROJECT_MEMBER", 403)

    if issue_data.priority not in ["low", "medium", "high"]:
        raise AppException("Invalid priority", "INVALID_PRIORITY", 400)

    last_issue = db.query(Issue).filter(
        Issue.project_id == project_id
    ).order_by(Issue.issue_number.desc()).first()

    issue_number = last_issue.issue_number + 1 if last_issue else 1

    issue = Issue(
        title=issue_data.title.strip(),
        description=issue_data.description,
        priority=issue_data.priority,
        labels=issue_data.labels,
        project_id=project_id,
        created_by_id=current_user.id,
        issue_number=issue_number
    )

    db.add(issue)
    db.commit()
    db.refresh(issue)

    return issue



def get_project_issues(
    db: Session,
    project_id: int,
    current_user: User,
    status_filter: str | None = None,
    priority: str | None = None,
    assignee_id: int | None = None,
    skip: int = 0,
    limit: int = 10
):
    project = db.query(Project).filter(Project.id == project_id).first()

    if not project:
        raise AppException("Project not found", "PROJECT_NOT_FOUND", 404)

    membership = db.query(ProjectMember).filter(
        ProjectMember.project_id == project_id,
        ProjectMember.user_id == current_user.id
    ).first()

    if current_user.role != "admin" and not membership:
        raise AppException("You are not a member of this project", "NOT_PROJECT_MEMBER", 403)

    valid_statuses = ["open", "in_progress", "in_review", "done", "closed"]

    if status_filter and status_filter not in valid_statuses:
        raise AppException("Invalid issue status filter", "INVALID_STATUS", 400)

    if priority and priority not in ["low", "medium", "high"]:
        raise AppException("Invalid priority filter", "INVALID_PRIORITY", 400)

    query = db.query(Issue).filter(Issue.project_id == project_id)

    if status_filter:
        query = query.filter(Issue.status == status_filter)

    if priority:
        query = query.filter(Issue.priority == priority)

    if assignee_id is not None:
        query = query.filter(Issue.assignee_id == assignee_id)

    return query.order_by(Issue.issue_number).offset(skip).limit(limit).all()

def get_issue(db: Session, issue_id: int, current_user: User):
    issue = db.query(Issue).filter(Issue.id == issue_id).first()

    if not issue:
        raise AppException("Issue not found", "ISSUE_NOT_FOUND", 404)

    membership = db.query(ProjectMember).filter(
        ProjectMember.project_id == issue.project_id,
        ProjectMember.user_id == current_user.id
    ).first()

    if current_user.role != "admin" and not membership:
        raise AppException("You are not a member of this project", "NOT_PROJECT_MEMBER", 403)

    return {
        "id": issue.id,
        "issue_number": issue.issue_number,
        "title": issue.title,
        "description": issue.description,
        "priority": issue.priority,
        "status": issue.status,
        "labels": issue.labels,
        "project_id": issue.project_id,
        "created_by_id": issue.created_by_id,
        "assignee_id": issue.assignee_id,
        "comments": [
            {
                "id": comment.id,
                "content": comment.content,
                "user_id": comment.user_id,
                "created_at": comment.created_at
            }
            for comment in issue.comments
        ]
    }


def assign_issue(db: Session, issue_id: int, data: IssueAssign, current_user: User):
    issue = db.query(Issue).filter(Issue.id == issue_id).first()

    if not issue:
        raise AppException("Issue not found", "ISSUE_NOT_FOUND", 404)

    if issue.status == "closed":
        raise AppException("Reopen the issue before modifying it", "ISSUE_CLOSED", 400)

    membership = db.query(ProjectMember).filter(
        ProjectMember.project_id == issue.project_id,
        ProjectMember.user_id == current_user.id
    ).first()

    if current_user.role != "admin" and not membership:
        raise AppException("You are not a member of this project", "NOT_PROJECT_MEMBER", 403)

    if data.assignee_id is not None:
        assignee_membership = db.query(ProjectMember).filter(
            ProjectMember.project_id == issue.project_id,
            ProjectMember.user_id == data.assignee_id
        ).first()

        if not assignee_membership:
            raise AppException("Assignee must be a member of this project", "INVALID_ASSIGNEE", 400)

    issue.assignee_id = data.assignee_id
    db.commit()
    db.refresh(issue)

    return {
        "message": "Issue assigned successfully" if data.assignee_id else "Issue unassigned successfully",
        "issue_id": issue.id,
        "assignee_id": issue.assignee_id
    }


def update_issue(db: Session, issue_id: int, data: IssueUpdate, current_user: User):
    issue = db.query(Issue).filter(Issue.id == issue_id).first()

    if not issue:
        raise AppException("Issue not found", "ISSUE_NOT_FOUND", 404)

    membership = db.query(ProjectMember).filter(
        ProjectMember.project_id == issue.project_id,
        ProjectMember.user_id == current_user.id
    ).first()

    if current_user.role != "admin" and not membership:
        raise AppException("You are not a member of this project", "NOT_PROJECT_MEMBER", 403)

    if issue.status == "closed":
        raise AppException("Reopen the issue before updating it", "ISSUE_CLOSED", 400)

    updates = data.model_dump(exclude_unset=True)

    if "priority" in updates and updates["priority"] not in ["low", "medium", "high"]:
        raise AppException("Invalid priority", "INVALID_PRIORITY", 400)

    for key, value in updates.items():
        if key == "title":
            value = value.strip()
        setattr(issue, key, value)

    db.commit()
    db.refresh(issue)

    return issue


def update_issue_status(db: Session, issue_id: int, new_status: str, current_user: User):
    issue = db.query(Issue).filter(Issue.id == issue_id).first()

    if not issue:
        raise AppException("Issue not found", "ISSUE_NOT_FOUND", 404)

    membership = db.query(ProjectMember).filter(
        ProjectMember.project_id == issue.project_id,
        ProjectMember.user_id == current_user.id
    ).first()

    if current_user.role != "admin" and not membership:
        raise AppException("You are not a member of this project", "NOT_PROJECT_MEMBER", 403)

    is_project_admin = membership and membership.project_role == "admin"
    is_assignee = current_user.id == issue.assignee_id

    if current_user.role != "admin" and not is_project_admin and not is_assignee:
        raise AppException("Only the assignee or project admin can change issue status", "STATUS_CHANGE_FORBIDDEN", 403)

    transitions = {
        "open": "in_progress",
        "in_progress": "in_review",
        "in_review": "done",
        "done": "closed"
    }

    if issue.status == "closed":
        raise AppException("Reopen the issue before changing its status", "ISSUE_CLOSED", 400)

    if transitions.get(issue.status) != new_status:
        raise AppException(
            f"Invalid transition from {issue.status} to {new_status}",
            "INVALID_STATUS_TRANSITION",
            400
        )

    issue.status = new_status
    db.commit()
    db.refresh(issue)

    return {"message": "Issue status updated successfully", "status": issue.status}


def reopen_issue(db: Session, issue_id: int, current_user: User):
    issue = db.query(Issue).filter(Issue.id == issue_id).first()

    if not issue:
        raise AppException("Issue not found", "ISSUE_NOT_FOUND", 404)

    membership = db.query(ProjectMember).filter(
        ProjectMember.project_id == issue.project_id,
        ProjectMember.user_id == current_user.id
    ).first()

    if current_user.role != "admin" and not membership:
        raise AppException("You are not a member of this project", "NOT_PROJECT_MEMBER", 403)

    is_project_admin = membership and membership.project_role == "admin"
    is_assignee = current_user.id == issue.assignee_id

    if current_user.role != "admin" and not is_project_admin and not is_assignee:
        raise AppException("Only the assignee or project admin can reopen an issue", "REOPEN_FORBIDDEN", 403)

    if issue.status != "closed":
        raise AppException("Only closed issues can be reopened", "ISSUE_NOT_CLOSED", 400)

    issue.status = "open"
    db.commit()
    db.refresh(issue)

    return {"message": "Issue reopened successfully", "status": issue.status}
