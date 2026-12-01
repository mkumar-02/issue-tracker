
import { useState } from 'react'
import API from '../services/api'

function Projects({ projects, onSelectProject, user, onProjectCreated }) {
    const [showForm, setShowForm] = useState(false)
    const [name, setName] = useState('')
    const [description, setDescription] = useState('')
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)

    const [selectedProject, setSelectedProject] = useState(null)
    const [members, setMembers] = useState([])
    const [allUsers, setAllUsers] = useState([])
    const [selectedUserId, setSelectedUserId] = useState('')

    const handleCreateProject = async (e) => {
        e.preventDefault()

        if (loading) return

        const trimmedName = name.trim()

        if (!trimmedName) {
            setError('Project name cannot be empty')
            return
        }

        const duplicate = projects.some(
            project => project.name.trim().toLowerCase() === trimmedName.toLowerCase()
        )

        if (duplicate) {
            setError('A project with this name already exists')
            return
        }

        setError('')
        setLoading(true)

        try {
            await API.post('/projects/', {
                name: trimmedName,
                description: description.trim()
            })

            setName('')
            setDescription('')
            setShowForm(false)

            await onProjectCreated()
        } catch (err) {
            setError(err.response?.data?.detail || 'Unable to create project')
        } finally {
            setLoading(false)
        }
    }

    const handleManageMembers = async (project) => {
        setError('')
        setSelectedProject(project)
        setMembers([])
        setSelectedUserId('')

        try {
            const [projectResponse, usersResponse] = await Promise.all([
                API.get(`/projects/${project.id}`),
                API.get('/users/')
            ])

            setMembers(projectResponse.data.members || [])
            setAllUsers(usersResponse.data)
        } catch (err) {
            setError(err.response?.data?.detail || 'Unable to load project members')
        }
    }

    const handleAddMember = async () => {
        if (!selectedUserId) {
            setError('Please select a user')
            return
        }

        setError('')

        try {
            await API.post(`/projects/${selectedProject.id}/members`, {
                user_id: Number(selectedUserId)
            })

            await handleManageMembers(selectedProject)
        } catch (err) {
            setError(err.response?.data?.detail || 'Unable to add member')
        }
    }

    const handleRemoveMember = async (userId) => {
        setError('')

        try {
            await API.delete(
                `/projects/${selectedProject.id}/members/${userId}`
            )

            await handleManageMembers(selectedProject)
        } catch (err) {
            setError(err.response?.data?.detail || 'Unable to remove member')
        }
    }

    const existingMemberIds = members.map(member => member.id)

    const availableUsers = allUsers.filter(
        person => !existingMemberIds.includes(person.id)
    )

    return (
        <div className="projects-page">
            <div className="page-heading">
                <h1>Projects</h1>
                <p>View all projects available in your workspace.</p>
            </div>

            {user?.role === 'admin' && (
                <button onClick={() => {
                    setShowForm(!showForm)
                    setError('')
                }}>
                    {showForm ? 'Cancel' : '+ Create Project'}
                </button>
            )}

            {showForm && (
                <form onSubmit={handleCreateProject}>
                    <h2>Create New Project</h2>

                    {error && <p className="error-message">{error}</p>}

                    <div className="form-group">
                        <label>Project Name</label>
                        <input
                            type="text"
                            value={name}
                            onChange={e => setName(e.target.value)}
                            placeholder="Enter project name"
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label>Description</label>
                        <textarea
                            value={description}
                            onChange={e => setDescription(e.target.value)}
                            placeholder="Enter project description"
                        />
                    </div>

                    <button type="submit" disabled={loading}>
                        {loading ? 'Creating...' : 'Create Project'}
                    </button>
                </form>
            )}

            <div className="projects-grid">
                {projects.map(project => (
                    <div className="project-card" key={project.id}>
                        <h3>{project.name}</h3>
                        <p>{project.description || 'No description available'}</p>
                        <span>Project ID: {project.id}</span>

                        <div className="project-actions">
                            <button onClick={() => onSelectProject(project)}>
                                View Project
                            </button>

                            {user?.role === 'admin' && (
                                <button onClick={() => handleManageMembers(project)}>
                                    Manage Members
                                </button>
                            )}
                        </div>
                    </div>
                ))}
            </div>

            {projects.length === 0 && <p>No projects found.</p>}

            {selectedProject && (
                <div className="members-section">
                    <h2>Manage Members - {selectedProject.name}</h2>

                    {error && <p className="error-message">{error}</p>}

                    <h3>Existing Members</h3>

                    {members.length === 0 ? (
                        <p>No members found.</p>
                    ) : (
                        members.map(member => (
                            <div className="member-item" key={member.id}>
                                <div>
                                    <strong>{member.name}</strong>
                                    <p>{member.email}</p>
                                </div>

                                <button onClick={() => handleRemoveMember(member.id)}>
                                    Remove
                                </button>
                            </div>
                        ))
                    )}

                    <h3>Add New Member</h3>

                    <select
                        value={selectedUserId}
                        onChange={e => setSelectedUserId(e.target.value)}
                    >
                        <option value="">Select a user</option>

                        {availableUsers.map(person => (
                            <option key={person.id} value={person.id}>
                                {person.name} ({person.email})
                            </option>
                        ))}
                    </select>

                    <button onClick={handleAddMember} disabled={!selectedUserId}>
                        Add Member
                    </button>

                    <button onClick={() => setSelectedProject(null)}>
                        Close
                    </button>
                </div>
            )}
        </div>
    )
}

export default Projects
