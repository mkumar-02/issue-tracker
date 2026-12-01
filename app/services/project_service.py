
from sqlalchemy.orm import Session

from app.models import Project, ProjectMember, User, Issue
from app.schemas.projects import ProjectCreate, ProjectMemberAdd
from app.core.exceptions import AppException


def check_project_admin(project_id: int, db: Session, current_user: User):
    if current_user.role == "admin":
        return

    membership = db.query(ProjectMember).filter(
        ProjectMember.project_id == project_id,
        ProjectMember.user_id == current_user.id
    ).first()

    if not membership or membership.project_role != "admin":
        raise AppException("Project admin access required", "PROJECT_ADMIN_REQUIRED", 403)


def create_project(db: Session, project_data: ProjectCreate, current_admin: User):
    new_project = Project(
        name=project_data.name,
        description=project_data.description,
        created_by_id=current_admin.id
    )

    db.add(new_project)
    db.commit()
    db.refresh(new_project)

    membership = ProjectMember(
        project_id=new_project.id,
        user_id=current_admin.id,
        project_role="admin"
    )

    db.add(membership)
    db.commit()

    return new_project


def get_my_projects(db: Session, current_user: User):
    if current_user.role == "admin":
        return db.query(Project).all()

    return db.query(Project).join(ProjectMember).filter(
        ProjectMember.user_id == current_user.id
    ).all()


def add_project_member(db: Session, project_id: int, member_data: ProjectMemberAdd, current_user: User):
    project = db.query(Project).filter(Project.id == project_id).first()

    if not project:
        raise AppException("Project not found", "PROJECT_NOT_FOUND", 404)

    check_project_admin(project_id, db, current_user)

    user = db.query(User).filter(User.id == member_data.user_id).first()

    if not user:
        raise AppException("User not found", "USER_NOT_FOUND", 404)

    existing = db.query(ProjectMember).filter(
        ProjectMember.project_id == project_id,
        ProjectMember.user_id == user.id
    ).first()

    if existing:
        raise AppException("User is already a project member", "MEMBER_ALREADY_EXISTS", 409)

    membership = ProjectMember(
        project_id=project_id,
        user_id=user.id,
        project_role="member"
    )

    db.add(membership)
    db.commit()

    return {"message": "Project member added successfully"}


def remove_project_member(db: Session, project_id: int, user_id: int, current_user: User):
    project = db.query(Project).filter(Project.id == project_id).first()

    if not project:
        raise AppException("Project not found", "PROJECT_NOT_FOUND", 404)

    check_project_admin(project_id, db, current_user)

    membership = db.query(ProjectMember).filter(
        ProjectMember.project_id == project_id,
        ProjectMember.user_id == user_id
    ).first()

    if not membership:
        raise AppException("Project member not found", "MEMBER_NOT_FOUND", 404)

    if membership.project_role == "admin":
        raise AppException("Cannot remove the project admin", "CANNOT_REMOVE_PROJECT_ADMIN", 400)

    db.delete(membership)
    db.commit()

    return {"message": "Project member removed successfully"}


def get_project_details(db: Session, project_id: int, current_user: User):
    project = db.query(Project).filter(Project.id == project_id).first()

    if not project:
        raise AppException("Project not found", "PROJECT_NOT_FOUND", 404)

    if current_user.role != "admin" and not db.query(ProjectMember).filter(
        ProjectMember.project_id == project_id,
        ProjectMember.user_id == current_user.id
    ).first():
        raise AppException("You are not a member of this project", "NOT_PROJECT_MEMBER", 403)

    members = db.query(User).join(ProjectMember).filter(
        ProjectMember.project_id == project_id
    ).all()

    return {
        "id": project.id,
        "name": project.name,
        "description": project.description,
        "created_by_id": project.created_by_id,
        "members": [
            {"id": member.id, "name": member.name, "email": member.email}
            for member in members
        ]
    }


def delete_project(db: Session, project_id: int, current_user: User):
    project = db.query(Project).filter(Project.id == project_id).first()

    if not project:
        raise AppException("Project not found", "PROJECT_NOT_FOUND", 404)

    check_project_admin(project_id, db, current_user)

    if db.query(Issue).filter(Issue.project_id == project_id).first():
        raise AppException("Cannot delete a project that contains issues", "PROJECT_HAS_ISSUES", 409)

    db.query(ProjectMember).filter(
        ProjectMember.project_id == project_id
    ).delete()

    db.delete(project)
    db.commit()

    return {"message": "Project deleted successfully"}
