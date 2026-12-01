import {useEffect, useState} from 'react'
import API from '../services/api'
import './Dashboard.css'
import Projects from './Projects'
import Issues from './Issues'

function Dashboard() {
    const [user, setUser] = useState(null)
    const [projects, setProjects] = useState([])
    const [issues, setIssues] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [activePage, setActivePage] = useState('dashboard')
    const [selectedProject, setSelectedProject] = useState(null)
    const [projectIssues, setProjectIssues] = useState([])
    const fetchProjects = async () => {
        try {
            const response = await API.get('/projects/')
            setProjects(response.data)
        } catch (err) {
            setError(err.response?.data?.detail || 'Unable to refresh projects')
        }
    }

    useEffect(() => {
        const fetchDashboardData = async () => {
            try {
                const token = localStorage.getItem('access_token')
                const config = {
                    headers: {Authorization: `Bearer ${token}`}
                }

                const [userResponse, projectResponse] = await Promise.all([
                    API.get('/users/me', config),
                    API.get('/projects/', config)
                ])

                setUser(userResponse.data)
                setProjects(projectResponse.data)

                const issueResponses = await Promise.all(
                    projectResponse.data.map(project =>
                        API.get(`/issues/project/${project.id}`, config)
                    )
                )

                setIssues(issueResponses.flatMap(response => response.data))
            } catch (err) {
                setError(err.response?.data?.detail || 'Unable to load dashboard')
            } finally {
                setLoading(false)
            }
        }

        fetchDashboardData()
    }, [])

    const openIssues = issues.filter(issue => issue.status.toLowerCase() === 'open').length
    const completedIssues = issues.filter(issue => ['done', 'closed'].includes(issue.status.toLowerCase())).length
    const inProgressIssues = issues.filter(issue => issue.status.toLowerCase() === 'in_progress').length

    const handleSelectProject = async (project) => {
        setSelectedProject(project)
        setProjectIssues([])
        setActivePage('project-details')

        try {
            const token = localStorage.getItem('access_token')

            const response = await API.get(
                `/issues/project/${project.id}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            )

            setProjectIssues(response.data)
        } catch (err) {
            setError(err.response?.data?.detail || 'Unable to load project issues')
        }
    }
    const handleLogout = () => {
        localStorage.removeItem('access_token')
        window.location.reload()
    }

    if (loading) return <div className="dashboard-loading">Loading dashboard...</div>
    if (error) return <div className="dashboard-error">{error}</div>

    return (
        <div className="dashboard-layout">

            <aside className="sidebar">
                <h2 className="brand">IssueTracker</h2>


                <nav>
                    <button
                        className={`nav-link ${activePage === 'dashboard' ? 'active' : ''}`}
                        onClick={() => setActivePage('dashboard')}
                    >
                        ▦ Dashboard
                    </button>

                    <button
                        className={`nav-link ${activePage === 'projects' ? 'active' : ''}`}
                        onClick={() => setActivePage('projects')}
                    >
                        ▣ Projects
                    </button>

                    <button
                        className={`nav-link ${activePage === 'issues' ? 'active' : ''}`}
                        onClick={() => setActivePage('issues')}
                    >
                        ☷ Issues
                    </button>
                </nav>

                <button className="logout-button" onClick={handleLogout}>
                    ↪ Logout
                </button>
            </aside>

            <main className="dashboard-main">

                <header className="dashboard-header">
                    <div>
                        <h1>Dashboard</h1>
                        <p>Welcome back, {user?.name}! Here's your workspace overview.</p>
                    </div>
                    <div className="profile-badge">
                        {user?.name?.charAt(0).toUpperCase()}
                    </div>
                </header>

                {activePage === 'project-details' ? (
                    <div className="project-details-page">
                        <button onClick={() => setActivePage('projects')}>
                            ← Back to Projects
                        </button>

                        <h1>{selectedProject?.name}</h1>
                        <p>{selectedProject?.description}</p>

                        <h2>Project Issues</h2>

                        {projectIssues.length === 0 ? (
                            <p>No issues found in this project.</p>
                        ) : (
                            projectIssues.map(issue => (
                                <div className="project-card" key={issue.id}>
                                    <h3>#{issue.issue_number} - {issue.title}</h3>
                                    <p>{issue.description}</p>
                                    <p>Status: {issue.status}</p>
                                    <p>Priority: {issue.priority}</p>
                                    <p>Labels: {(Array.isArray(issue.labels) && issue.labels.length > 0) ? issue.labels.join(', ') : 'No labels'}</p>
                                </div>
                            ))
                        )}
                    </div>

                ) : activePage === 'projects' ? (
                    <Projects
                        projects={projects}
                        onSelectProject={handleSelectProject}
                        user={user}
                        onProjectCreated={fetchProjects}
                    />
                ) : activePage === 'issues' ? (
                    <Issues issues={issues} projects={projects}/>
                ) : (

                    <>

                        <section className="sta
                        ts-grid">

                            <div className="stat-card blue">
                                <span className="stat-icon">▣</span>
                                <p>Total Projects</p>
                                <h2>{projects.length}</h2>
                                <small>Projects you can access</small>
                            </div>

                            <div className="stat-card purple">
                                <span className="stat-icon">☷</span>
                                <p>Total Issues</p>
                                <h2>{issues.length}</h2>
                                <small>Across all your projects</small>
                            </div>

                            <div className="stat-card orange">
                                <span className="stat-icon">◷</span>
                                <p>Open Issues</p>
                                <h2>{openIssues}</h2>
                                <small>Issues awaiting attention</small>
                            </div>

                            <div className="stat-card green">
                                <span className="stat-icon">✓</span>
                                <p>Completed / Closed Issues</p>
                                <h2>{completedIssues}</h2>
                                <small>Issues marked Done or Closed</small>
                            </div>

                        </section>

                        <section className="dashboard-content">

                            <div className="content-card projects-card" id="projects">
                                <div className="section-heading">
                                    <div>
                                        <h2>Your Projects</h2>
                                        <p>Projects available in your workspace</p>
                                    </div>
                                    <span className="count-badge">{projects.length} Projects</span>
                                </div>

                                {projects.length === 0 ? (
                                    <p className="empty-message">No projects available yet.</p>
                                ) : (
                                    projects.map(project => (
                                        <div className="project-item" key={project.id}>
                                            <div className="project-symbol">P</div>
                                            <div>
                                                <h3>{project.name}</h3>
                                                <p>{project.description || 'No description provided'}</p>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>

                            <div className="content-card issues-card" id="issues">
                                <div className="section-heading">
                                    <div>
                                        <h2>Recent Issues</h2>
                                        <p>Latest issues across your projects</p>
                                    </div>
                                    <span className="count-badge">{issues.length} Total</span>
                                </div>

                                {issues.length === 0 ? (
                                    <p className="empty-message">No issues available yet.</p>
                                ) : (
                                    <div className="issue-list">
                                        {[...issues].slice(-5).reverse().map(issue => (
                                            <div className="issue-item" key={issue.id}>
                                                <div>
                                                    <h3>#{issue.issue_number} {issue.title}</h3>
                                                    <p>Project: {projects.find(project => project.id === issue.project_id)?.name || 'Unknown Project'}</p>
                                                </div>
                                                <div className="issue-labels">
                      <span className={`priority ${issue.priority.toLowerCase()}`}>
                        {issue.priority}
                      </span>
                                                    <span
                                                        className={`status ${issue.status.toLowerCase().replaceAll('_', '-')}`}>
                        {issue.status.replaceAll('_', ' ')}
                      </span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                        </section>

                        <div className="progress-card">
                            <h2>Issue Progress Overview</h2>
                            <p>Current distribution of your issues</p>
                            <div className="progress-track">
                                <div
                                    className="progress-resolved"
                                    style={{width: `${issues.length ? completedIssues / issues.length * 100 : 0}%`}}
                                />
                                <div
                                    className="progress-active"
                                    style={{width: `${issues.length ? inProgressIssues / issues.length * 100 : 0}%`}}
                                />
                            </div>
                            <div className="progress-legend">
                                <span>🟢 Done / Closed: {completedIssues}</span>
                                <span>🟠 In Progress: {inProgressIssues}</span>
                                <span>⚪ Open: {openIssues}</span>
                            </div>
                        </div>
                    </>
                )}
            </main>
        </div>
    )
}

export default Dashboard