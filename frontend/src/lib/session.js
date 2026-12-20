// Session helpers. The JWT and user info live in sessionStorage (cleared when the tab closes).
export const getToken = () => sessionStorage.getItem('token')

export const getUser = () => {
  try {
    return JSON.parse(sessionStorage.getItem('user')) || null
  } catch {
    return null
  }
}

export const saveSession = (token, user) => {
  sessionStorage.setItem('token', token)
  sessionStorage.setItem('user', JSON.stringify(user))
}

export const clearSession = () => {
  sessionStorage.removeItem('token')
  sessionStorage.removeItem('user')
}
