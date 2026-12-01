
import { useState } from 'react'
import API from './services/api'
import Dashboard from './components/Dashboard'
import './App.css'

function App() {
  const [isRegister, setIsRegister] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  const [isLoggedIn, setIsLoggedIn] = useState(
    !!localStorage.getItem('access_token')
  )

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setMessage('')

    if (isRegister && password !== confirmPassword) {
      setError('Passwords do not match')
      return
    }

    setLoading(true)

    try {
      if (isRegister) {
        await API.post('/auth/register', { name, email, password })

        setMessage('Registration successful! Please login.')
        setIsRegister(false)
        setName('')
        setEmail('')
        setPassword('')
        setConfirmPassword('')
      } else {
        const formData = new URLSearchParams()
        formData.append('username', email)
        formData.append('password', password)

        const response = await API.post('/auth/login', formData, {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded'
          }
        })

        localStorage.setItem('access_token', response.data.access_token)
        setIsLoggedIn(true)
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  if (isLoggedIn) {
    return <Dashboard />
  }

  return (
    <div className="login-container">
      <div className="login-card">
        <h1>IssueTracker</h1>

        <p className="subtitle">
          {isRegister
            ? 'Create your account to get started.'
            : 'Manage your projects and issues in one place.'}
        </p>

        <form onSubmit={handleSubmit}>
          {isRegister && (
            <div className="form-group">
              <label>Full Name</label>
              <input
                type="text"
                placeholder="Enter your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                minLength={2}
                maxLength={100}
                required
              />
            </div>
          )}

          <div className="form-group">
            <label>Email Address</label>
            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              required
            />
          </div>

          {isRegister && (
            <div className="form-group">
              <label>Confirm Password</label>
              <input
                type="password"
                placeholder="Confirm your password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>
          )}

          {error && <p className="error-message">{error}</p>}
          {message && <p className="success-message">{message}</p>}

          <button type="submit" disabled={loading}>
            {loading
              ? 'Please wait...'
              : isRegister
                ? 'Register'
                : 'Login'}
          </button>
        </form>

        <p className="footer-text">
          {isRegister
            ? 'Already have an account? '
            : "Don't have an account? "}

          <span
            className="auth-link"
            onClick={() => {
              setIsRegister(!isRegister)
              setError('')
              setMessage('')
              setPassword('')
              setConfirmPassword('')
            }}
          >
            {isRegister ? 'Login' : 'Register'}
          </span>
        </p>

        <p className="footer-text">
          IssueTracker - Project Management System
        </p>
      </div>
    </div>
  )
}

export default App
