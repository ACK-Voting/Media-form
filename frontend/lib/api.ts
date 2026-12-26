import axios from 'axios';
import type { Registration, LoginResponse, ApiResponse, PaginatedResponse, Stats } from '@/types';

import { API_BASE } from './apiBase';

const API_URL = API_BASE;

const api = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Add token to requests if it exists
api.interceptors.request.use((config) => {
    // Calls that name their own token (see adminAuth) keep it.
    if (typeof window !== 'undefined' && !config.headers.Authorization) {
        const userToken = localStorage.getItem('userToken');
        const adminToken = localStorage.getItem('adminToken');
        const token = userToken || adminToken;
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
    }
    return config;
});

// Headers for admin-only endpoints. The interceptor prefers the member token, so
// someone signed in as both would otherwise be refused as a non-admin.
const adminAuth = (): Record<string, string> => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('adminToken') : null;
    return token ? { Authorization: `Bearer ${token}` } : {};
};

// Auth API
export const authAPI = {
    login: async (username: string, password: string): Promise<LoginResponse> => {
        const response = await api.post<LoginResponse>('/auth/login', { username, password });
        return response.data;
    },

    verify: async (): Promise<ApiResponse<any>> => {
        const response = await api.get<ApiResponse<any>>('/auth/verify', { headers: adminAuth() });
        return response.data;
    },
};

// Submissions API
export const submissionsAPI = {
    create: async (data: Record<string, any>): Promise<ApiResponse<Registration>> => {
        const response = await api.post<ApiResponse<Registration>>('/submissions', data);
        return response.data;
    },

    getAll: async (page = 1, limit = 10, search = '', status = '', sortBy = 'submittedAt', sortOrder = 'desc'): Promise<PaginatedResponse<Registration>> => {
        const response = await api.get<PaginatedResponse<Registration>>('/submissions', {
            headers: adminAuth(),
            params: { page, limit, search, status, sortBy, sortOrder },
        });
        return response.data;
    },

    getOne: async (id: string): Promise<ApiResponse<Registration>> => {
        const response = await api.get<ApiResponse<Registration>>(`/submissions/${id}`, { headers: adminAuth() });
        return response.data;
    },

    updateStatus: async (id: string, status: 'approved' | 'rejected'): Promise<ApiResponse<Registration>> => {
        const response = await api.patch<ApiResponse<Registration>>(`/submissions/${id}/status`, { status }, { headers: adminAuth() });
        return response.data;
    },

    approve: async (id: string): Promise<ApiResponse<any>> => {
        const response = await api.patch<ApiResponse<any>>(`/submissions/${id}/approve`, undefined, { headers: adminAuth() });
        return response.data;
    },

    reject: async (id: string, reason?: string): Promise<ApiResponse<any>> => {
        const response = await api.patch<ApiResponse<any>>(`/submissions/${id}/reject`, { reason }, { headers: adminAuth() });
        return response.data;
    },

    delete: async (id: string): Promise<ApiResponse<any>> => {
        const response = await api.delete<ApiResponse<any>>(`/submissions/${id}`, { headers: adminAuth() });
        return response.data;
    },

    getStats: async (): Promise<ApiResponse<Stats>> => {
        const response = await api.get<ApiResponse<Stats>>('/submissions/stats/overview', { headers: adminAuth() });
        return response.data;
    },
};

// User Auth API
export const userAuthAPI = {
    login: async (email: string, password: string): Promise<any> => {
        const response = await api.post('/user/login', { email, password });
        return response.data;
    },

    getProfile: async (): Promise<any> => {
        const response = await api.get('/user/profile');
        return response.data;
    },

    updateProfile: async (data: any): Promise<any> => {
        const response = await api.put('/user/profile', data);
        return response.data;
    },

    changePassword: async (currentPassword: string, newPassword: string): Promise<any> => {
        const response = await api.put('/user/change-password', { currentPassword, newPassword });
        return response.data;
    },

    forgotPassword: async (email: string): Promise<any> => {
        const response = await api.post('/user/forgot-password', { email });
        return response.data;
    },

    resetPassword: async (token: string, newPassword: string): Promise<any> => {
        const response = await api.post('/user/reset-password', { token, newPassword });
        return response.data;
    },
};

// Roles API
export const rolesAPI = {
    getAll: async (): Promise<any> => {
        const response = await api.get('/roles');
        return response.data;
    },

    getOne: async (id: string): Promise<any> => {
        const response = await api.get(`/roles/${id}`);
        return response.data;
    },

    getUserRoles: async (userId: string): Promise<any> => {
        const response = await api.get(`/roles/users/${userId}/roles`);
        return response.data;
    },

    assignRole: async (userId: string, roleId: string, notes?: string): Promise<any> => {
        const response = await api.post(`/roles/users/${userId}/roles`, { roleId, notes }, { headers: adminAuth() });
        return response.data;
    },

    removeRole: async (userId: string, roleId: string): Promise<any> => {
        const response = await api.delete(`/roles/users/${userId}/roles/${roleId}`, { headers: adminAuth() });
        return response.data;
    },
};

// Notifications API
export const notificationsAPI = {
    getAll: async (page = 1, limit = 20): Promise<any> => {
        const response = await api.get('/notifications', { params: { page, limit } });
        return response.data;
    },

    getUnreadCount: async (): Promise<any> => {
        const response = await api.get('/notifications/unread-count');
        return response.data;
    },

    markAsRead: async (id: string): Promise<any> => {
        const response = await api.put(`/notifications/${id}/read`);
        return response.data;
    },

    markAllAsRead: async (): Promise<any> => {
        const response = await api.put('/notifications/mark-all-read');
        return response.data;
    },

    delete: async (id: string): Promise<any> => {
        const response = await api.delete(`/notifications/${id}`);
        return response.data;
    },
};

// Events API
export const eventsAPI = {
    getAll: async (startDate?: string, endDate?: string, eventType?: string): Promise<any> => {
        const response = await api.get('/events', {
            params: { startDate, endDate, eventType },
        });
        return response.data;
    },

    getUpcoming: async (limit = 5): Promise<any> => {
        const response = await api.get('/events/upcoming', { params: { limit } });
        return response.data;
    },

    getOne: async (id: string): Promise<any> => {
        const response = await api.get(`/events/${id}`);
        return response.data;
    },

    create: async (data: any): Promise<any> => {
        const response = await api.post('/events', data, { headers: adminAuth() });
        return response.data;
    },

    update: async (id: string, data: any): Promise<any> => {
        const response = await api.put(`/events/${id}`, data, { headers: adminAuth() });
        return response.data;
    },

    delete: async (id: string): Promise<any> => {
        const response = await api.delete(`/events/${id}`, { headers: adminAuth() });
        return response.data;
    },
};

// Meeting Minutes API
export const meetingMinutesAPI = {
    getAll: async (page = 1, limit = 10, search = ''): Promise<any> => {
        const response = await api.get('/meeting-minutes', {
            params: { page, limit, search },
        });
        return response.data;
    },

    getOne: async (id: string): Promise<any> => {
        const response = await api.get(`/meeting-minutes/${id}`);
        return response.data;
    },

    create: async (formData: FormData): Promise<any> => {
        const response = await api.post('/meeting-minutes', formData, {
            headers: { 'Content-Type': 'multipart/form-data', ...adminAuth() },
        });
        return response.data;
    },

    update: async (id: string, formData: FormData): Promise<any> => {
        const response = await api.put(`/meeting-minutes/${id}`, formData, {
            headers: { 'Content-Type': 'multipart/form-data', ...adminAuth() },
        });
        return response.data;
    },

    delete: async (id: string): Promise<any> => {
        const response = await api.delete(`/meeting-minutes/${id}`, { headers: adminAuth() });
        return response.data;
    },

    downloadAttachment: (id: string, fileIndex: number): string => {
        return `${API_URL}/meeting-minutes/${id}/download/${fileIndex}`;
    },

    downloadAttachmentBlob: async (id: string, fileIndex: number, filename: string): Promise<void> => {
        const response = await api.get(`/meeting-minutes/${id}/download/${fileIndex}`, {
            responseType: 'blob',
        });
        const url = window.URL.createObjectURL(new Blob([response.data]));
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
    },

    adminGetAll: async (page = 1, limit = 20, search = ''): Promise<any> => {
        const response = await api.get('/meeting-minutes/admin/all', {
            headers: adminAuth(),
            params: { page, limit, search },
        });
        return response.data;
    },

    togglePublish: async (id: string): Promise<any> => {
        const response = await api.patch(`/meeting-minutes/${id}/publish`, undefined, { headers: adminAuth() });
        return response.data;
    },
};

// Users API
export const usersAPI = {
    getAll: async (page = 1, limit = 50, search = '', isActive?: boolean): Promise<any> => {
        const response = await api.get('/users', {
            headers: adminAuth(),
            params: { page, limit, search, isActive },
        });
        return response.data;
    },

    getStats: async (): Promise<any> => {
        const response = await api.get('/users/stats', { headers: adminAuth() });
        return response.data;
    },

    getOne: async (id: string): Promise<any> => {
        const response = await api.get(`/users/${id}`, { headers: adminAuth() });
        return response.data;
    },

    toggleStatus: async (id: string): Promise<any> => {
        const response = await api.patch(`/users/${id}/status`, undefined, { headers: adminAuth() });
        return response.data;
    },
};

// Activity API
export const activityAPI = {
    getRecent: async (page = 1, limit = 20, action?: string, adminId?: string): Promise<any> => {
        const response = await api.get('/activity', {
            headers: adminAuth(),
            params: { page, limit, action, adminId },
        });
        return response.data;
    },

    getStats: async (): Promise<any> => {
        const response = await api.get('/activity/stats', { headers: adminAuth() });
        return response.data;
    },

    getByAdmin: async (adminId: string, limit = 20): Promise<any> => {
        const response = await api.get(`/activity/admin/${adminId}`, {
            headers: adminAuth(),
            params: { limit },
        });
        return response.data;
    },
};

// Analytics API
export const analyticsAPI = {
    getOverview: async (): Promise<any> => {
        const response = await api.get('/analytics/overview', { headers: adminAuth() });
        return response.data;
    },

    getEvents: async (): Promise<any> => {
        const response = await api.get('/analytics/events', { headers: adminAuth() });
        return response.data;
    },

    getMembers: async (): Promise<any> => {
        const response = await api.get('/analytics/members', { headers: adminAuth() });
        return response.data;
    },
};

// Reports API
export const reportsAPI = {
    getApplications: async (startDate?: string, endDate?: string, status?: string): Promise<any> => {
        const response = await api.get('/reports/applications', {
            headers: adminAuth(),
            params: { startDate, endDate, status },
        });
        return response.data;
    },

    getMembers: async (): Promise<any> => {
        const response = await api.get('/reports/members', { headers: adminAuth() });
        return response.data;
    },

    getEvents: async (startDate?: string, endDate?: string): Promise<any> => {
        const response = await api.get('/reports/events', {
            headers: adminAuth(),
            params: { startDate, endDate },
        });
        return response.data;
    },
};

// Rota API
export const rotaAPI = {
    list: async (): Promise<any> => {
        const response = await api.get('/rota', { headers: adminAuth() });
        return response.data;
    },

    getByDate: async (date: string): Promise<any> => {
        const response = await api.get(`/rota/${date}`, { headers: adminAuth() });
        return response.data;
    },

    getAvailableMembers: async (date: string): Promise<any> => {
        const response = await api.get(`/rota/available/${date}`, { headers: adminAuth() });
        return response.data;
    },

    save: async (date: string, data: {
        services: Array<{
            time: string;
            assignments: Array<{ role: string; userId: string | null; memberName: string }>;
        }>;
        closingMessage?: string;
        published?: boolean;
    }): Promise<any> => {
        const response = await api.put(`/rota/${date}`, data, { headers: adminAuth() });
        return response.data;
    },

    generateText: async (date: string): Promise<any> => {
        const response = await api.get(`/rota/${date}/text`, { headers: adminAuth() });
        return response.data;
    },

    getPublishedForMember: async (): Promise<any> => {
        const response = await api.get('/rota/member/published');
        return response.data;
    },

    delete: async (date: string): Promise<any> => {
        const response = await api.delete(`/rota/${date}`, { headers: adminAuth() });
        return response.data;
    },
};

// Availability API
export const availabilityAPI = {
    getMyAvailability: async (): Promise<any> => {
        const response = await api.get('/availability/me');
        return response.data;
    },

    saveAvailability: async (data: {
        dateAvailability?: { date: string; services: string[] }[];
        blockedDates?: { startDate: string; endDate: string; reason?: string }[];
        googleCalendarConnected?: boolean;
        notes?: string;
    }): Promise<any> => {
        const response = await api.put('/availability/me', data);
        return response.data;
    },

    addBlockedDate: async (startDate: string, endDate: string, reason?: string): Promise<any> => {
        const response = await api.post('/availability/me/blocked-date', { startDate, endDate, reason });
        return response.data;
    },

    removeBlockedDate: async (dateId: string): Promise<any> => {
        const response = await api.delete(`/availability/me/blocked-date/${dateId}`);
        return response.data;
    },

    getSundayAvailability: async (date: string): Promise<any> => {
        const response = await api.get(`/availability/sunday/${date}`);
        return response.data;
    },
};

// Admin Users API (super_admin only)
export const adminUsersAPI = {
    list: async (): Promise<any> => {
        const response = await api.get('/auth/admins', { headers: adminAuth() });
        return response.data;
    },

    create: async (username: string, email: string, password: string): Promise<any> => {
        const response = await api.post('/auth/register', { username, email, password }, { headers: adminAuth() });
        return response.data;
    },

    remove: async (id: string): Promise<any> => {
        const response = await api.delete(`/auth/admins/${id}`, { headers: adminAuth() });
        return response.data;
    },
};

export default api;
