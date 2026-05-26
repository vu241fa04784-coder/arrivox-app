// Central API management layer for the Arrivox Single Page Client

const API_BASE = "/api";

function getHeaders(isMultipart = false): HeadersInit {
  const token = localStorage.getItem("arrivox_token");
  const headers: Record<string, string> = {};
  
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  
  if (!isMultipart) {
    headers["Content-Type"] = "application/json";
  }
  
  return headers;
}

async function request<T>(endpoint: string, options: RequestInit = {}, isMultipart = false): Promise<T> {
  const url = `${API_BASE}${endpoint}`;
  
  // Set automatic headers
  options.headers = {
    ...getHeaders(isMultipart),
    ...(options.headers || {})
  };

  const response = await fetch(url, options);
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `Request failed with code ${response.status}`);
  }
  
  return response.json() as Promise<T>;
}

export const api = {
  // Authentication & Profile Services
  auth: {
    register: async (formData: FormData) => {
      // Since registering transmits file data, use multipart
      return request<{ user: any; token: string }>("/auth/register", {
        method: "POST",
        body: formData
      }, true);
    },
    login: async (credentials: any) => {
      return request<{ user: any; token: string }>("/auth/login", {
        method: "POST",
        body: JSON.stringify(credentials)
      });
    },
    getMe: async () => {
      return request<{ user: any }>("/auth/me");
    },
    updateProfile: async (formData: FormData) => {
      return request<{ user: any }>("/auth/profile", {
        method: "PUT",
        body: formData
      }, true);
    },
    getProfile: async (idOrUsername: string) => {
      return request<any>(`/auth/profile/${idOrUsername}`);
    },
    followUser: async (userId: string) => {
      return request<any>(`/auth/follow/${userId}`, { method: "POST" });
    },
    searchUsers: async (query: string) => {
      return request<{ users: any[] }>(`/auth/search?query=${encodeURIComponent(query)}`);
    },
    getSuggestions: async () => {
      return request<{ users: any[] }>("/auth/suggested");
    }
  },

  // Post Services
  posts: {
    create: async (formData: FormData) => {
      return request<{ post: any }>("/posts", {
        method: "POST",
        body: formData
      }, true);
    },
    getAll: async () => {
      return request<{ posts: any[] }>("/posts");
    },
    getById: async (postId: string) => {
      return request<{ post: any }>(`/posts/${postId}`);
    },
    delete: async (postId: string) => {
      return request<{ success: boolean; message: string }>(`/posts/${postId}`, {
        method: "DELETE"
      });
    },
    updateCaption: async (postId: string, caption: string) => {
      return request<{ post: any }>(`/posts/${postId}/caption`, {
        method: "PUT",
        body: JSON.stringify({ caption })
      });
    },
    like: async (postId: string) => {
      return request<{ isLiked: boolean; likesCount: number; post: any }>(`/posts/${postId}/like`, {
        method: "POST"
      });
    },
    addComment: async (postId: string, text: string) => {
      return request<{ comment: any; post: any }>(`/posts/${postId}/comment`, {
        method: "POST",
        body: JSON.stringify({ text })
      });
    },
    addReply: async (postId: string, commentId: string, text: string) => {
      return request<{ reply: any; comment: any; post: any }>(`/posts/${postId}/comment/${commentId}/reply`, {
        method: "POST",
        body: JSON.stringify({ text })
      });
    },
    save: async (postId: string) => {
      return request<{ isSaved: boolean; savedPosts: string[] }>(`/posts/${postId}/save`, {
        method: "POST"
      });
    },
    getSaved: async () => {
      return request<{ posts: any[] }>("/posts/saved");
    }
  },

  // Story Services
  stories: {
    create: async (formData: FormData) => {
      return request<{ story: any }>("/stories", {
        method: "POST",
        body: formData
      }, true);
    },
    getActive: async () => {
      return request<{ groups: any[] }>("/stories/active");
    },
    delete: async (storyId: string) => {
      return request<{ success: boolean; message: string }>(`/stories/${storyId}`, {
        method: "DELETE"
      });
    }
  },

  // Private Messages Services
  messages: {
    getChats: async () => {
      return request<{ chats: any[] }>("/messages/chats");
    },
    getLog: async (partnerId: string) => {
      return request<{ messages: any[] }>(`/messages/log/${partnerId}`);
    },
    send: async (formData: FormData) => {
      return request<{ message: any }>("/messages/send", {
        method: "POST",
        body: formData
      }, true);
    }
  },

  // Alerts Notifications Services
  notifications: {
    getAll: async () => {
      return request<{ notifications: any[] }>("/notifications");
    },
    markSeen: async () => {
      return request<{ success: boolean }>("/notifications/seen", {
        method: "POST"
      });
    }
  },

  // AI Cognitive Services
  ai: {
    enhanceCaption: async (caption: string) => {
      return request<{ enhanced: string }>("/ai/enhance", {
        method: "POST",
        body: JSON.stringify({ caption })
      });
    },
    generateComment: async (postId: string) => {
      return request<{ message: string; comment: any; post: any }>(`/ai/comment/${postId}`, {
        method: "POST"
      });
    },
    commentAll: async () => {
      return request<{ message: string; commentedPostsCount: number; comments: any[] }>("/ai/comment-all", {
        method: "POST"
      });
    }
  }
};
