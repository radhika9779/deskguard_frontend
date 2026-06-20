import axios from "axios";

const baseURL = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL}/api`
  : "http://localhost:5000/api";

// Student-facing client — uses student's own token
const API = axios.create({ baseURL });
API.interceptors.request.use((req) => {
  const token = localStorage.getItem("dg_token");
  if (token) req.headers.Authorization = `Bearer ${token}`;
  return req;
});

// Admin-facing client — uses librarian's own token, kept fully separate
// so logging into one portal never affects the other in the same browser tab.
const AdminAPI = axios.create({ baseURL });
AdminAPI.interceptors.request.use((req) => {
  const token = localStorage.getItem("dg_admin_token");
  if (token) req.headers.Authorization = `Bearer ${token}`;
  return req;
});

// ── Types ─────────────────────────────────────────────────────────────────
export interface BackendUser {
  id?: string;
  _id?: string;
  name: string;
  rollNo: string;
  email: string;
  role: "student" | "librarian";
  streak?: number;
}

export interface Desk {
  _id: string;
  deskId: string;
  wing: string;
  label: string;
  status: "free" | "occupied" | "away" | "abandoned";
  qrCode?: string;
  currentSession?: {
    _id: string;
    checkinTime: string;
    awayStart?: string | null;
    awayUsedSeconds: number;
    status: string;
    student?: { name: string; rollNo: string } | string;
  } | null;
}

export interface SessionData {
  _id: string;
  desk: { _id: string; deskId: string; wing: string; label: string } | string;
  deskId: string;
  student: string;
  checkinTime: string;
  checkoutTime?: string | null;
  awayStart?: string | null;
  awayUsedSeconds: number;
  promptSentAt?: string | null;
  promptConfirmed: boolean;
  status: "active" | "away" | "completed" | "abandoned";
  endReason?: string | null;
  pomodoroRounds: number;
}

// ── Auth ──────────────────────────────────────────────────────────────────
export const register = (data: { name: string; rollNo: string; email: string; password: string; role?: string }) =>
  API.post<{ token: string; user: BackendUser }>("/auth/register", data);

export const login = (data: { email: string; password: string }) =>
  API.post<{ token: string; user: BackendUser }>("/auth/login", data);

export const getMe = () => API.get<BackendUser>("/auth/me");

// ── Desks (Live Map) ──────────────────────────────────────────────────────
export const getAllDesks = () => API.get<Desk[]>("/desks");
export const getAllDesksAdmin = () => AdminAPI.get<Desk[]>("/desks");
export const getDeskQR  = (deskId: string) => API.get<{ deskId: string; qrCode: string }>(`/desks/${deskId}/qr`);

// ── Sessions ──────────────────────────────────────────────────────────────
export const getMySession = () => API.get<SessionData | null>("/sessions/mine");
export const getMyHistory = () => API.get<SessionData[]>("/sessions/history");
export const checkIn      = (deskId: string) => API.post("/sessions/checkin", { deskId });
export const goAway       = () => API.post("/sessions/away");
export const comeBack     = () => API.post("/sessions/back");
export const confirmHere  = () => API.post("/sessions/confirm-here");
export const checkOut     = () => API.post("/sessions/checkout");
export const logPomodoro  = () => API.post("/sessions/pomodoro");

// ── Booking ───────────────────────────────────────────────────────────────
export const getSlots      = (deskId: string, date: string) =>
  API.get(`/booking/slots?deskId=${deskId}&date=${date}`);
export const bookSlot      = (data: { deskId: string; date: string; slot: string }) =>
  API.post("/booking", data);
export const getMyBookings = () => API.get("/booking/mine");
export const cancelBooking = (data: { deskId: string; date: string; slot: string }) =>
  API.delete("/booking", { data });

// ── Waitlist & Favourites ─────────────────────────────────────────────────
export const joinWaitlist    = (deskId: string | null) => API.post("/waitlist/join", { deskId });
export const getMyWaitlist   = () => API.get("/waitlist/mine");
export const leaveWaitlist   = (id: string) => API.delete(`/waitlist/${id}`);
export const addFavourite    = (deskId: string) => API.post("/waitlist/favourites/add", { deskId });
export const removeFavourite = (deskId: string) => API.post("/waitlist/favourites/remove", { deskId });

// ── Streak ────────────────────────────────────────────────────────────────
export const getMyStreak    = () => API.get("/streak/me");
export const getLeaderboard = () => API.get("/streak/leaderboard");

// ── Admin (Librarian only) ────────────────────────────────────────────────
export const getDashboard    = ()                         => AdminAPI.get("/admin/dashboard");
export const getLiveSessions = ()                         => AdminAPI.get("/admin/sessions/live");
export const getHistory      = ()                         => AdminAPI.get("/admin/sessions/history");
export const getAbandoned    = ()                         => AdminAPI.get<Desk[]>("/admin/abandoned");
export const freeDesk        = (deskId: string, reason?: string) =>
  AdminAPI.post(`/admin/desks/${deskId}/free`, { reason });
export const getStudents     = ()                         => AdminAPI.get("/admin/students");
export const getStudentHistory = (id: string)              => AdminAPI.get(`/admin/students/${id}/history`);
export const runSweep        = ()                         => AdminAPI.post("/admin/sweep");

// Wing / Desk management
export interface WingSummary { wing: string; count: number }
export const getWings        = ()                         => AdminAPI.get<WingSummary[]>("/admin/wings");
export const addDesk         = (wing: string, label?: string) => AdminAPI.post("/admin/desks", { wing, label });
export const addWing         = (wing: string, deskCount: number) => AdminAPI.post("/admin/wings", { wing, deskCount });
export const removeDesk      = (deskId: string)            => AdminAPI.delete(`/admin/desks/${deskId}`);
export const removeWing      = (wing: string)               => AdminAPI.delete(`/admin/wings/${wing}`);

export default API;
