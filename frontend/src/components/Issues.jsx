import {useEffect, useState} from 'react'
import API from '../services/api'

function Issues({issues, projects}) {
    const [selectedProject, setSelectedProject] = useState('all')
    const [selectedStatus, setSelectedStatus] = useState('all')
    const [selectedPriority, setSelectedPriority] = useState('all')
    const [currentPage, setCurrentPage] = useState(1)
    const issuesPerPage = 6
    const [showCreateForm, setShowCreateForm] = useState(false)
    const [updatedIssues, setUpdatedIssues] = useState([])
    const [formData, setFormData] = useState({
        project_id: '',
        title: '',
        description: '',
        priority: 'medium',
        labels: ''
    })

    const [formError, setFormError] = useState('')
    const [formLoading, setFormLoading] = useState(false)
    const [createdIssues, setCreatedIssues] = useState([])
    const [editingIssue, setEditingIssue] = useState(null)
    const [editingLabelsText, setEditingLabelsText] = useState('')
    const [expandedCommentsIssue, setExpandedCommentsIssue] = useState(null)
    const [commentsByIssue, setCommentsByIssue] = useState({})
    const [commentDrafts, setCommentDrafts] = useState({})
    const [commentsLoading, setCommentsLoading] = useState(false)
    const [commentSubmitting, setCommentSubmitting] = useState(false)
    const [currentUserId, setCurrentUserId] = useState(null)
    const [editingComment, setEditingComment] = useState(null)
    const [projectMembers, setProjectMembers] = useState({})
    const [selectedIssueId, setSelectedIssueId] = useState(null)
    useEffect(() => {
        const loadCurrentUser = async () => {
            try {
                const token = localStorage.getItem('access_token')
                const response = await API.get('/users/me', {
                    headers: {Authorization: `Bearer ${token}`}
                })
                setCurrentUserId(response.data.id)
            } catch (err) {
                console.error('Unable to load current user', err)
            }
        }

        loadCurrentUser()
    }, [])

    useEffect(() => {
        const loadProjectMembers = async () => {
            const token = localStorage.getItem('access_token')
            const projectIds = projects.map(project => project.id)

            try {
                const results = await Promise.all(
                    projectIds.map(async projectId => {
                        const response = await API.get(`/projects/${projectId}`, {
                            headers: {Authorization: `Bearer ${token}`}
                        })
                        return [projectId, response.data.members || []]
                    })
                )

                setProjectMembers(previous => ({
                    ...previous,
                    ...Object.fromEntries(results)
                }))
            } catch (err) {
                console.error('Unable to load project members', err)
            }
        }

        if (issues.length > 0) loadProjectMembers()
    }, [projects])

    const allIssues = [...issues, ...createdIssues].map(issue =>
        updatedIssues.find(updated => updated.id === issue.id) || issue
    )

    const filteredIssues = allIssues.filter(issue => {
        const projectMatch = selectedProject === 'all' ||
            issue.project_id === Number(selectedProject)

        const statusMatch = selectedStatus === 'all' ||
            issue.status.toLowerCase() === selectedStatus

        const priorityMatch = selectedPriority === 'all' ||
            issue.priority.toLowerCase() === selectedPriority

        return projectMatch && statusMatch && priorityMatch
    })

    const totalPages = Math.ceil(filteredIssues.length / issuesPerPage)
    const paginatedIssues = filteredIssues.slice(
        (currentPage - 1) * issuesPerPage,
        currentPage * issuesPerPage
    )
    const handleCreateIssue = async (e) => {
        e.preventDefault()
        setFormError('')
        setFormLoading(true)

        try {
            const token = localStorage.getItem('access_token')

            const payload = {
                title: formData.title.trim(),
                description: formData.description,
                priority: formData.priority,
                labels: editingLabelsText.split(',').map(label => label.trim()).filter(Boolean)
            }

            const response = await API.post(
                `/issues/${formData.project_id}`,
                payload,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            )

            setCreatedIssues(previous => [...previous, response.data])
            setShowCreateForm(false)

            setFormData({
                project_id: '',
                title: '',
                description: '',
                priority: 'medium',
                labels: ''
            })
        } catch (err) {
            setFormError(err.response?.data?.detail || 'Unable to create issue')
        } finally {
            setFormLoading(false)
        }
    }

    const handleUpdateIssue = async (e) => {
        e.preventDefault()

        try {
            const token = localStorage.getItem('access_token')

            const payload = {
                title: editingIssue.title,
                description: editingIssue.description,
                priority: editingIssue.priority,
                labels: editingLabelsText.split(',').map(label => label.trim()).filter(Boolean)
            }

            const response = await API.patch(
                `/issues/${editingIssue.id}`,
                payload,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            )

            setUpdatedIssues(previous => [
                ...previous.filter(issue => issue.id !== response.data.id),
                response.data
            ])

            setEditingIssue(null)
        } catch (err) {
            alert(err.response?.data?.detail || 'Unable to update issue')
        }
    }


    const handleStatusChange = async (issueId, newStatus) => {
        try {
            const token = localStorage.getItem('access_token')

            await API.patch(
                `/issues/${issueId}/status`,
                null,
                {
                    params: {new_status: newStatus},
                    headers: {Authorization: `Bearer ${token}`}
                }
            )

            setUpdatedIssues(previous => {
                const currentIssue = allIssues.find(issue => issue.id === issueId)
                if (!currentIssue) return previous

                const updatedIssue = {...currentIssue, status: newStatus}
                return [
                    ...previous.filter(issue => issue.id !== issueId),
                    updatedIssue
                ]
            })
        } catch (err) {
            alert(err.response?.data?.detail || 'Unable to update issue status')
        }
    }


    const handleReopenIssue = async (issueId) => {
        try {
            const token = localStorage.getItem('access_token')
            await API.patch(`/issues/${issueId}/reopen`, null, {
                headers: {Authorization: `Bearer ${token}`}
            })

            setUpdatedIssues(previous => {
                const currentIssue = allIssues.find(issue => issue.id === issueId)
                if (!currentIssue) return previous
                return [
                    ...previous.filter(issue => issue.id !== issueId),
                    {...currentIssue, status: 'open'}
                ]
            })
        } catch (err) {
            alert(err.response?.data?.detail || 'Unable to reopen issue')
        }
    }


    const handleToggleComments = async (issueId) => {
        if (expandedCommentsIssue === issueId) {
            setExpandedCommentsIssue(null)
            return
        }

        setExpandedCommentsIssue(issueId)
        setCommentsLoading(true)

        try {
            const token = localStorage.getItem('access_token')
            const response = await API.get(`/issues/${issueId}/comments`, {
                headers: {Authorization: `Bearer ${token}`}
            })

            setCommentsByIssue(previous => ({
                ...previous,
                [issueId]: response.data
            }))
        } catch (err) {
            alert(err.response?.data?.detail || 'Unable to load comments')
        } finally {
            setCommentsLoading(false)
        }
    }

    const handleAddComment = async (e, issueId) => {
        e.preventDefault()
        const content = (commentDrafts[issueId] || '').trim()

        if (!content) return

        setCommentSubmitting(true)

        try {
            const token = localStorage.getItem('access_token')
            const response = await API.post(
                `/issues/${issueId}/comments`,
                {content},
                {
                    headers: {Authorization: `Bearer ${token}`}
                }
            )

            setCommentsByIssue(previous => ({
                ...previous,
                [issueId]: [...(previous[issueId] || []), response.data]
            }))

            setCommentDrafts(previous => ({
                ...previous,
                [issueId]: ''
            }))
        } catch (err) {
            alert(err.response?.data?.detail || 'Unable to add comment')
        } finally {
            setCommentSubmitting(false)
        }
    }


    const handleUpdateComment = async (e) => {
        e.preventDefault()
        const content = editingComment.content.trim()
        if (!content) return

        try {
            const token = localStorage.getItem('access_token')
            const response = await API.patch(
                `/comments/${editingComment.id}`,
                {content},
                {headers: {Authorization: `Bearer ${token}`}}
            )

            setCommentsByIssue(previous => ({
                ...previous,
                [editingComment.issue_id]: (previous[editingComment.issue_id] || []).map(comment =>
                    comment.id === editingComment.id
                        ? {...comment, ...response.data, content}
                        : comment
                )
            }))
            setEditingComment(null)
        } catch (err) {
            alert(err.response?.data?.detail || 'Unable to update comment')
        }
    }

    const handleDeleteComment = async (comment) => {
        if (!window.confirm('Are you sure you want to delete this comment?')) return

        try {
            const token = localStorage.getItem('access_token')
            await API.delete(`/comments/${comment.id}`, {
                headers: {Authorization: `Bearer ${token}`}
            })

            setCommentsByIssue(previous => ({
                ...previous,
                [comment.issue_id]: (previous[comment.issue_id] || []).filter(item => item.id !== comment.id)
            }))
        } catch (err) {
            alert(err.response?.data?.detail || 'Unable to delete comment')
        }
    }


    const handleAssignIssue = async (issue, assigneeValue) => {
        const assigneeId = assigneeValue === '' ? null : Number(assigneeValue)

        try {
            const token = localStorage.getItem('access_token')
            await API.patch(
                `/issues/${issue.id}/assign`,
                {assignee_id: assigneeId},
                {headers: {Authorization: `Bearer ${token}`}}
            )

            setUpdatedIssues(previous => {
                const currentIssue = allIssues.find(item => item.id === issue.id) || issue
                const updatedIssue = {...currentIssue, assignee_id: assigneeId}
                return [
                    ...previous.filter(item => item.id !== issue.id),
                    updatedIssue
                ]
            })
        } catch (err) {
            alert(err.response?.data?.detail || 'Unable to assign issue')
        }
    }

    return (
        <div className="issues-page">
            <div className="page-heading">
                <h1>All Issues</h1>
                <p>View and track issues across all your projects.</p>
            </div>
            <div className="issues-actions">
                <button
                    className="create-issue-btn"
                    onClick={() => setShowCreateForm(true)}
                >
                    + Create Issue
                </button>
            </div>

            {showCreateForm && (
                <div className="create-issue-form">
                    <h2>Create New Issue</h2>

                    <form onSubmit={handleCreateIssue}>
                        <label>Project</label>
                        <select
                            value={formData.project_id}
                            onChange={e => setFormData({
                                ...formData,
                                project_id: e.target.value
                            })}
                            required
                        >
                            <option value="">Select Project</option>
                            {projects.map(project => (
                                <option key={project.id} value={project.id}>
                                    {project.name}
                                </option>
                            ))}
                        </select>

                        <label>Issue Title</label>
                        <input
                            type="text"
                            placeholder="Enter issue title"
                            value={formData.title}
                            onChange={e => setFormData({
                                ...formData,
                                title: e.target.value
                            })}
                            maxLength={200}
                            required
                        />

                        <label>Description</label>
                        <textarea
                            placeholder="Describe the issue"
                            value={formData.description}
                            onChange={e => setFormData({
                                ...formData,
                                description: e.target.value
                            })}
                        />

                        <label>Priority</label>
                        <select
                            value={formData.priority}
                            onChange={e => setFormData({
                                ...formData,
                                priority: e.target.value
                            })}
                        >
                            <option value="low">Low</option>
                            <option value="medium">Medium</option>
                            <option value="high">High</option>
                        </select>

                        <label>Labels</label>
                        <input
                            type="text"
                            placeholder="bug, frontend, urgent"
                            value={formData.labels}
                            onChange={e => setFormData({
                                ...formData,
                                labels: e.target.value
                            })}
                        />

                        {formError && (
                            <p className="error-message">{formError}</p>
                        )}

                        <button type="submit" disabled={formLoading}>
                            {formLoading ? 'Creating...' : 'Create Issue'}
                        </button>

                        <button
                            type="button"
                            onClick={() => setShowCreateForm(false)}
                        >
                            Cancel
                        </button>
                    </form>
                </div>
            )}

            {editingIssue && (
                <div className="create-issue-form">
                    <h2>Edit Issue</h2>

                    <form onSubmit={handleUpdateIssue}>
                        <label>Issue Title</label>
                        <input
                            type="text"
                            value={editingIssue.title}
                            onChange={e => setEditingIssue({
                                ...editingIssue,
                                title: e.target.value
                            })}
                            maxLength={200}
                            required
                        />

                        <label>Description</label>
                        <textarea
                            value={editingIssue.description || ''}
                            onChange={e => setEditingIssue({
                                ...editingIssue,
                                description: e.target.value
                            })}
                        />

                        <label>Priority</label>
                        <select
                            value={editingIssue.priority}
                            onChange={e => setEditingIssue({
                                ...editingIssue,
                                priority: e.target.value
                            })}
                        >
                            <option value="low">Low</option>
                            <option value="medium">Medium</option>
                            <option value="high">High</option>
                        </select>

                        <label>Labels</label>
                        <input
                            type="text"
                            placeholder="bug, frontend, urgent"
                            value={editingLabelsText}
                            onChange={e => setEditingLabelsText(e.target.value)}
                        />

                        <button type="submit">Save Changes</button>
                        <button type="button" onClick={() => setEditingIssue(null)}>
                            Cancel
                        </button>
                    </form>
                </div>
            )}

            {!selectedIssueId && <div className="filter-section">
                <div className="filter-heading">
                    <h3>Filter Issues</h3>
                    <p>Find issues by project, status or priority.</p>
                </div>

                <div className="filter-controls">

                    <div className="filter-group">
                        <label>Project</label>
                        <select
                            value={selectedProject}
                            onChange={(e) => {
                                setSelectedProject(e.target.value);
                                setCurrentPage(1)
                            }}
                        >
                            <option value="all">All Projects</option>
                            {projects.map(project => (
                                <option key={project.id} value={project.id}>
                                    {project.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="filter-group">
                        <label>Status</label>
                        <select
                            value={selectedStatus}
                            onChange={(e) => {
                                setSelectedStatus(e.target.value);
                                setCurrentPage(1)
                            }}
                        >
                            <option value="all">All Statuses</option>
                            <option value="open">Open</option>
                            <option value="in_progress">In Progress</option>
                            <option value="in_review">In Review</option>
                            <option value="done">Done</option>
                            <option value="closed">Closed</option>
                        </select>
                    </div>

                    <div className="filter-group">
                        <label>Priority</label>
                        <select
                            value={selectedPriority}
                            onChange={(e) => {
                                setSelectedPriority(e.target.value);
                                setCurrentPage(1)
                            }}
                        >
                            <option value="all">All Priorities</option>
                            <option value="low">Low</option>
                            <option value="medium">Medium</option>
                            <option value="high">High</option>
                        </select>
                    </div>
                    <button
                        className="clear-filters-btn"
                        onClick={() => {
                            setSelectedProject('all')
                            setSelectedStatus('all')
                            setSelectedPriority('all')
                            setCurrentPage(1)
                        }}
                    >
                        Clear Filters
                    </button>

                </div>
            </div>}

            <div className="issues-grid">
                {(selectedIssueId ? allIssues.filter(item => item.id === selectedIssueId) : paginatedIssues).map(issue => {
                    const project = projects.find(
                        project => project.id === issue.project_id
                    )

                    return (
                        <div
                            className={`issue-card ${selectedIssueId === issue.id ? 'issue-card-details' : 'issue-card-summary'}`}
                            key={issue.id}>
                            <h3>#{issue.issue_number} - {issue.title}</h3>
                            <p>Project: {project?.name || 'Unknown Project'}</p>

                            {!selectedIssueId && (
                                <button type="button" onClick={() => setSelectedIssueId(issue.id)}>
                                    View Details
                                </button>
                            )}

                            {selectedIssueId === issue.id && (
                                <>
                                    <button type="button" onClick={() => setSelectedIssueId(null)}>
                                        Back to All Issues
                                    </button>
                                    <p>{issue.description || 'No description available'}</p>
                                    <div className="issue-info">
                                        <span>Status: {issue.status.replace('_', ' ')}</span>
                                        <span>Priority: {issue.priority}</span>
                                    </div>
                                    <div className="issue-labels">
                                        <strong>Labels:</strong>
                                        {(Array.isArray(issue.labels) ? issue.labels : []).length > 0 ? (
                                            <div className="issue-label-list">
                                                {issue.labels.map((label, index) => (
                                                    <span className="issue-label"
                                                          key={`${label}-${index}`}>{label}</span>
                                                ))}
                                            </div>
                                        ) : <span>No labels</span>}
                                    </div>

                                    {issue.status !== 'closed' && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setEditingLabelsText(
                                                    Array.isArray(issue.labels) ? issue.labels.join(', ') : ''
                                                )
                                                setEditingIssue({
                                                    ...issue,
                                                    labels: Array.isArray(issue.labels) ? issue.labels : []
                                                })
                                            }}
                                        >
                                            Edit Issue
                                        </button>
                                    )}

                                    <div className="assignee-control">
                                        <label htmlFor={`assignee-${issue.id}`}>Assignee</label>
                                        <select id={`assignee-${issue.id}`} value={issue.assignee_id ?? ''}
                                                onChange={e => handleAssignIssue(issue, e.target.value)}>
                                            <option value="">Unassigned</option>
                                            {(projectMembers[issue.project_id] || []).map(member => (
                                                <option key={member.id} value={member.id}>
                                                    {member.name} ({member.email})
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <label>Change Status</label>
                                    <select value={issue.status} disabled={issue.status === 'closed'}
                                            onChange={e => handleStatusChange(issue.id, e.target.value)}>
                                        <option value="open">Open</option>
                                        <option value="in_progress">In Progress</option>
                                        <option value="in_review">In Review</option>
                                        <option value="done">Done</option>
                                        <option value="closed">Closed</option>
                                    </select>

                                    {issue.status === 'closed' && (
                                        <button className="reopen-issue-btn"
                                                onClick={() => handleReopenIssue(issue.id)}>
                                            Reopen Issue
                                        </button>
                                    )}

                                    <button className="view-comments-btn"
                                            onClick={() => handleToggleComments(issue.id)}>
                                        {expandedCommentsIssue === issue.id ? 'Hide Comments' : 'View Comments'}
                                    </button>

                                    {expandedCommentsIssue === issue.id && (
                                        <div className="comments-section">
                                            <h4>Comments</h4>
                                            {commentsLoading ? <p>Loading comments...</p> : (
                                                <div className="comments-list">
                                                    {(commentsByIssue[issue.id] || []).length === 0 ?
                                                        <p>No comments yet.</p> : (
                                                            (commentsByIssue[issue.id] || []).map(comment => (
                                                                <div className="comment-item" key={comment.id}>
                                                                    {editingComment?.id === comment.id ? (
                                                                        <form onSubmit={handleUpdateComment}>
                                                                        <textarea value={editingComment.content}
                                                                                  onChange={e => setEditingComment({
                                                                                      ...editingComment,
                                                                                      content: e.target.value
                                                                                  })}
                                                                                  required/>
                                                                            <button type="submit">Save</button>
                                                                            <button type="button"
                                                                                    onClick={() => setEditingComment(null)}>Cancel
                                                                            </button>
                                                                        </form>
                                                                    ) : (
                                                                        <>
                                                                            <p>{comment.content}</p>
                                                                            <small>User ID: {comment.user_id}</small>
                                                                            {currentUserId !== null && comment.user_id === currentUserId && (
                                                                                <div className="comment-actions">
                                                                                    <button type="button"
                                                                                            onClick={() => setEditingComment({
                                                                                                ...comment,
                                                                                                issue_id: issue.id
                                                                                            })}>Edit
                                                                                    </button>
                                                                                    <button type="button"
                                                                                            onClick={() => handleDeleteComment({
                                                                                                ...comment,
                                                                                                issue_id: issue.id
                                                                                            })}>Delete
                                                                                    </button>
                                                                                </div>
                                                                            )}
                                                                        </>
                                                                    )}
                                                                </div>
                                                            ))
                                                        )}
                                                </div>
                                            )}
                                            <form onSubmit={e => handleAddComment(e, issue.id)}>
                                                <textarea placeholder="Write a comment..."
                                                          value={commentDrafts[issue.id] || ''}
                                                          onChange={e => setCommentDrafts(previous => ({
                                                              ...previous,
                                                              [issue.id]: e.target.value
                                                          }))}
                                                          required/>
                                                <button type="submit" disabled={commentSubmitting}>
                                                    {commentSubmitting ? 'Adding...' : 'Add Comment'}
                                                </button>
                                            </form>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    )
                })}
            </div>

            {!selectedIssueId && totalPages > 1 && (
                <div className="pagination-controls">
                    <button
                        type="button"
                        onClick={() => setCurrentPage(page => Math.max(page - 1, 1))}
                        disabled={currentPage === 1}
                    >
                        Previous
                    </button>

                    <span>
                        Page {currentPage} of {totalPages}
                    </span>

                    <button
                        type="button"
                        onClick={() => setCurrentPage(page => Math.min(page + 1, totalPages))}
                        disabled={currentPage === totalPages}
                    >
                        Next
                    </button>
                </div>
            )}

            {!selectedIssueId && filteredIssues.length === 0 && (
                <p>No issues found.</p>
            )}
        </div>
    )
}

export default Issues