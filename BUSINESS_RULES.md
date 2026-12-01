# Business Rules

## 1. User Roles

- The first registered user is assigned the admin role.
- Subsequent registered users receive the member role.
- Only admins can access admin-only operations.
- Users must log in to access protected resources.

## 2. Projects

- Only authenticated users can access projects.
- Project visibility is restricted to project members and authorized admins.
- Project admins can add and remove project members.
- A user must be a project member to create or access its issues.
- A project cannot be deleted if it contains issues.

## 3. Issues

- Every issue belongs to a project.
- Issue numbers must be unique within their project.
- Issue titles cannot be blank.
- Priority must be low, medium, or high.
- An assignee must be a member of the same project.
- Issues can be assigned or unassigned.

## 4. Issue Workflow

Allowed workflow:

- Open → In Progress
- In Progress → In Review
- In Review → Done
- Issues can be closed.
- Only the assignee, project admin, or global admin can change issue status.
- A closed issue cannot be edited or commented on.
- Only closed issues can be reopened.
- Reopening changes the status to Open.

## 5. Comments

- Only project members can comment on issues.
- Comments cannot contain blank text.
- Users can edit or delete their own comments.
- Closed issues do not accept new comments.
