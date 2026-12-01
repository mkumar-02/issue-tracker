# Error Cases

All API errors use a consistent response format:

```json
{
  "detail": "Error description",
  "code": "ERROR_CODE"
}
```

## HTTP Status Codes

| Status | Meaning |
|---|---|
| 400 | Invalid business operation |
| 401 | Authentication required or invalid token |
| 403 | Permission denied |
| 404 | Resource not found |
| 409 | Duplicate or conflicting resource |
| 422 | Request validation failed |
| 500 | Unexpected server error |

## Common Error Cases

| Scenario | Error Code |
|---|---|
| Invalid login credentials | INVALID_CREDENTIALS |
| Duplicate email registration | EMAIL_ALREADY_EXISTS |
| Invalid or expired token | INVALID_TOKEN |
| User lacks admin permissions | ADMIN_REQUIRED |
| Project not found | PROJECT_NOT_FOUND |
| User is not a project member | NOT_PROJECT_MEMBER |
| Duplicate project member | MEMBER_ALREADY_EXISTS |
| Project contains issues | PROJECT_HAS_ISSUES |
| Issue not found | ISSUE_NOT_FOUND |
| Invalid issue priority | INVALID_PRIORITY |
| Invalid status transition | INVALID_STATUS_TRANSITION |
| Invalid assignee | INVALID_ASSIGNEE |
| Closed issue modification | ISSUE_CLOSED |
| Comment not found | COMMENT_NOT_FOUND |
| Editing another user's comment | COMMENT_UPDATE_FORBIDDEN |
| Invalid request data | VALIDATION_ERROR |

## Security
- Passwords are stored as hashes.
- JWT authentication protects private endpoints.
- Internal exception details and stack traces are not returned to clients.
- Unexpected server errors return a safe error response.