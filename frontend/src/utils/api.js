import { API } from '../App';

export const apiClient = (token) => {
  const headers = {
    'Content-Type': 'application/json',
    ...(token && { 'Authorization': `Bearer ${token}` })
  };

  return {
    get: async (url) => {
      const response = await fetch(`${API}${url}`, { headers });
      if (!response.ok) throw new Error(await response.text());
      return response.json();
    },
    post: async (url, data) => {
      const response = await fetch(`${API}${url}`, {
        method: 'POST',
        headers,
        body: JSON.stringify(data)
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Request failed');
      }
      return response.json();
    },
    put: async (url, data) => {
      const response = await fetch(`${API}${url}`, {
        method: 'PUT',
        headers,
        body: JSON.stringify(data)
      });
      if (!response.ok) throw new Error(await response.text());
      return response.json();
    },
    patch: async (url, data = null) => {
      const response = await fetch(`${API}${url}`, {
        method: 'PATCH',
        headers,
        ...(data && { body: JSON.stringify(data) })
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Request failed');
      }
      return response.json();
    },
    delete: async (url) => {
      const response = await fetch(`${API}${url}`, {
        method: 'DELETE',
        headers
      });
      if (!response.ok) throw new Error(await response.text());
      return response.json();
    }
  };
};