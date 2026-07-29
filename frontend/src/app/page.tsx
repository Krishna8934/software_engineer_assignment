"use client";

import React, { useState, useEffect, useRef } from "react";
import { 
  Plus, 
  Trash2, 
  CheckCircle2, 
  XCircle, 
  FileText, 
  Upload, 
  ChevronRight, 
  LogOut, 
  Sun, 
  Moon, 
  User as UserIcon, 
  Building2, 
  Settings, 
  History, 
  Search, 
  Filter, 
  ArrowUpDown, 
  Send, 
  MessageSquare, 
  DollarSign, 
  Clock, 
  PieChart as ChartIcon, 
  AlertCircle,
  FileSpreadsheet,
  Layers,
  Sparkles,
  Database
} from "lucide-react";

const API_BASE = "http://localhost:8000/api/v1";

interface Category {
  id: number;
  name: str;
  description?: str;
  max_limit?: number;
}

interface Currency {
  id: number;
  code: str;
  name: str;
  symbol: str;
  is_base: number;
}

interface ExchangeRate {
  id: number;
  source_currency: str;
  target_currency: str;
  rate: number;
  effective_date: str;
}

interface Receipt {
  id: number;
  filename: str;
  file_size: number;
  mime_type: str;
  ocr_data?: any;
}

interface Expense {
  id: number;
  title: str;
  description?: str;
  category_id: number;
  amount: number;
  currency_code: str;
  exchange_rate: number;
  base_currency_amount: number;
  receipt_id?: number;
  expense_date: str;
  status: str; // DRAFT, SUBMITTED, APPROVED, REJECTED
  created_by: number;
  created_at: str;
  category?: Category;
  receipt?: Receipt;
}

interface ApprovalHistory {
  id: number;
  reviewer_id: number;
  action: str;
  comment?: str;
  created_at: str;
  reviewer?: {
    full_name: str;
    email: str;
  };
}

interface RequestComment {
  id: number;
  user_id: number;
  comment_text: str;
  created_at: str;
  user?: {
    full_name: str;
    email: str;
  };
}

interface Reimbursement {
  id: number;
  title: str;
  description?: str;
  status: str; // PENDING, APPROVED, REJECTED
  submitter_id: number;
  reviewer_id?: number;
  submission_date: str;
  base_total_amount: number;
  submitter?: {
    full_name: str;
    email: str;
  };
  expenses: Expense[];
  approval_histories: ApprovalHistory[];
}

interface AuditLog {
  id: number;
  action: str;
  table_name: str;
  record_id: number;
  old_values?: any;
  new_values?: any;
  ip_address?: str;
  reason?: str;
  timestamp: str;
  user?: {
    full_name: str;
    email: str;
  };
}

interface UserProfile {
  id: number;
  email: str;
  full_name: str;
  role: str; // EMPLOYEE, MANAGER, ADMIN
  department_id?: number;
  department?: {
    name: str;
    code: str;
  };
}

export default function Home() {
  // Theme state
  const [darkMode, setDarkMode] = useState(false);
  
  // Auth state
  const [token, setToken] = useState<str | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loginEmail, setLoginEmail] = useState("employee@company.com");
  const [loginPassword, setLoginPassword] = useState("employee123");
  const [loginError, setLoginError] = useState("");
  const [loading, setLoading] = useState(false);

  // App View selection
  const [activeTab, setActiveTab] = useState("dashboard"); // dashboard, requests, admin_users, admin_depts, admin_rates, admin_audit, admin_analytics

  // Core Data Lists
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [currencies, setCurrencies] = useState<Currency[]>([]);
  const [exchangeRates, setExchangeRates] = useState<ExchangeRate[]>([]);
  const [reimbursements, setReimbursements] = useState<Reimbursement[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [deptStats, setDeptStats] = useState<any[]>([]);

  // Search, Filters & Sorting
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [sortField, setSortField] = useState("expense_date");
  const [sortOrder, setSortOrder] = useState("desc");

  // Notifications
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);

  // Detail & Action Modals
  const [activeRequest, setActiveRequest] = useState<Reimbursement | null>(null);
  const [requestComments, setRequestComments] = useState<RequestComment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [rejectReasonModal, setRejectReasonModal] = useState<number | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  // Create Expense Form State
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [expenseTitle, setExpenseTitle] = useState("");
  const [expenseDescription, setExpenseDescription] = useState("");
  const [expenseAmount, setExpenseAmount] = useState("");
  const [expenseCurrency, setExpenseCurrency] = useState("USD");
  const [expenseDate, setExpenseDate] = useState(new Date().toISOString().split("T")[0]);
  const [expenseCategory, setExpenseCategory] = useState("");
  const [uploadedReceipt, setUploadedReceipt] = useState<Receipt | null>(null);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [expenseFormError, setExpenseFormError] = useState("");
  const [ocrPopupActive, setOcrPopupActive] = useState(false);

  // Submit Reimbursement Form State
  const [selectedExpenses, setSelectedExpenses] = useState<number[]>([]);
  const [showSubmitRequestModal, setShowSubmitRequestModal] = useState(false);
  const [requestTitle, setRequestTitle] = useState("");
  const [requestDescription, setRequestDescription] = useState("");

  // Bulk approvals selection
  const [bulkSelectedRequests, setBulkSelectedRequests] = useState<number[]>([]);

  // Admin Create/Update forms
  const [showDeptModal, setShowDeptModal] = useState(false);
  const [deptName, setDeptName] = useState("");
  const [deptCode, setDeptCode] = useState("");
  const [deptBudget, setDeptBudget] = useState("");
  const [deptManagerId, setDeptManagerId] = useState("");
  const [adminUsers, setAdminUsers] = useState<any[]>([]);

  // Keyboard shortcut listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeAllModals();
      }
      if (e.altKey && e.key === "e") {
        e.preventDefault();
        if (token && user?.role === "EMPLOYEE") {
          setShowExpenseModal(true);
        }
      }
      if (e.altKey && e.key === "d") {
        e.preventDefault();
        setActiveTab("dashboard");
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [token, user]);

  // Handle Dark Mode toggles
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [darkMode]);

  // Load initial session if exists
  useEffect(() => {
    const storedToken = localStorage.getItem("token");
    if (storedToken) {
      setToken(storedToken);
      fetchProfile(storedToken);
    }
  }, []);

  // Sync data when view shifts
  useEffect(() => {
    if (token && user) {
      loadData();
    }
  }, [token, user, activeTab, filterCategory, filterStatus, sortField, sortOrder, searchQuery]);

  const loadData = async () => {
    fetchNotifications();
    fetchCategories();
    fetchCurrencies();
    
    if (user?.role === "EMPLOYEE") {
      fetchExpenses();
      fetchReimbursements();
    } else if (user?.role === "MANAGER") {
      fetchReimbursements();
      fetchDeptStats();
    } else if (user?.role === "ADMIN") {
      fetchAdminData();
    }
  };

  const closeAllModals = () => {
    setShowExpenseModal(false);
    setShowSubmitRequestModal(false);
    setActiveRequest(null);
    setRejectReasonModal(null);
    setShowDeptModal(false);
    setOcrPopupActive(false);
  };

  const fetchProfile = async (jwtToken: str) => {
    try {
      const res = await fetch(`${API_BASE}/auth/me`, {
        headers: { Authorization: `Bearer ${jwtToken}` }
      });
      if (res.ok) {
        const profile = await res.json();
        setUser(profile);
      } else {
        handleLogout();
      }
    } catch {
      handleLogout();
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setLoading(true);
    try {
      const formData = new URLSearchParams();
      formData.append("username", loginEmail);
      formData.append("password", loginPassword);

      const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: formData.toString()
      });

      if (res.ok) {
        const data = await res.json();
        localStorage.setItem("token", data.access_token);
        setToken(data.access_token);
        await fetchProfile(data.access_token);
        setActiveTab("dashboard");
      } else {
        const err = await res.json();
        setLoginError(err.message || "Invalid credentials");
      }
    } catch {
      setLoginError("Unable to connect to the backend server. Make sure it is running.");
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = (role: str) => {
    if (role === "EMPLOYEE") {
      setLoginEmail("employee@company.com");
      setLoginPassword("employee123");
    } else if (role === "MANAGER") {
      setLoginEmail("manager@company.com");
      setLoginPassword("manager123");
    } else if (role === "ADMIN") {
      setLoginEmail("admin@company.com");
      setLoginPassword("admin123");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    setToken(null);
    setUser(null);
    setExpenses([]);
    setReimbursements([]);
    setAuditLogs([]);
    setAnalytics(null);
  };

  // --- API Fetchers ---
  const fetchExpenses = async () => {
    if (!token) return;
    try {
      const params = new URLSearchParams({
        sort_by: sortField,
        sort_order: sortOrder,
        limit: "100"
      });
      if (searchQuery) params.append("search_query", searchQuery);
      if (filterCategory) params.append("category_id", filterCategory);
      if (filterStatus) params.append("status", filterStatus);

      const res = await fetch(`${API_BASE}/expenses/?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setExpenses(data.items);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchCategories = async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/expenses/categories`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const cats = await res.json();
        setCategories(cats);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchCurrencies = async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/admin/currencies`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setCurrencies(await res.json());
      }
    } catch (err) {
      // Endpoint is admin only, fall back for manager/employee if needed
    }
  };

  const fetchReimbursements = async () => {
    if (!token) return;
    try {
      let url = `${API_BASE}/reimbursements/`;
      if (user?.role === "MANAGER" && activeTab === "dashboard") {
        url += "?scope=pending";
      }
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setReimbursements(await res.json());
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchNotifications = async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/notifications/`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setNotifications(await res.json());
      }
    } catch (err) {
      console.error(err);
    }
  };

  const markNotifRead = async (id: number) => {
    if (!token) return;
    try {
      await fetch(`${API_BASE}/notifications/${id}/read`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchNotifications();
    } catch (err) {
      console.error(err);
    }
  };

  const fetchDeptStats = async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/admin/department-stats`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setDeptStats(await res.json());
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchAdminData = async () => {
    if (!token || user?.role !== "ADMIN") return;
    try {
      if (activeTab === "dashboard" || activeTab === "admin_analytics") {
        const res = await fetch(`${API_BASE}/admin/analytics`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) setAnalytics(await res.json());
        
        const statRes = await fetch(`${API_BASE}/admin/department-stats`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (statRes.ok) setDeptStats(await statRes.json());
      }
      
      if (activeTab === "admin_users") {
        const res = await fetch(`${API_BASE}/admin/users`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) setAdminUsers(await res.json());
      }

      if (activeTab === "admin_depts") {
        const res = await fetch(`${API_BASE}/admin/department-stats`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) setDeptStats(await res.json());
        
        const usrRes = await fetch(`${API_BASE}/admin/users`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (usrRes.ok) setAdminUsers(await usrRes.json());
      }

      if (activeTab === "admin_rates") {
        const res = await fetch(`${API_BASE}/admin/exchange-rates`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) setExchangeRates(await res.json());
      }

      if (activeTab === "admin_audit") {
        const res = await fetch(`${API_BASE}/admin/audit-logs`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const logsData = await res.json();
          setAuditLogs(logsData.items);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  // --- Operations Actions ---
  const handleReceiptUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    
    setUploadingFile(true);
    setExpenseFormError("");
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch(`${API_BASE}/expenses/upload-receipt`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });

      if (res.ok) {
        const receipt = await res.json();
        setUploadedReceipt(receipt);
        
        // Auto fill using OCR
        if (receipt.ocr_data) {
          const ocr = receipt.ocr_data;
          setExpenseTitle(ocr.title || "");
          setExpenseAmount(ocr.amount ? ocr.amount.toString() : "");
          setExpenseCurrency(ocr.currency || "USD");
          
          // Match OCR category name to database ID
          if (ocr.suggested_category) {
            const matchingCat = categories.find(c => c.name.toLowerCase() === ocr.suggested_category.toLowerCase());
            if (matchingCat) {
              setExpenseCategory(matchingCat.id.toString());
            }
          }
          setOcrPopupActive(true);
        }
      } else {
        const err = await res.json();
        setExpenseFormError(err.message || "Failed to upload receipt file.");
      }
    } catch {
      setExpenseFormError("Network error during file upload.");
    } finally {
      setUploadingFile(false);
    }
  };

  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    setExpenseFormError("");

    if (!expenseTitle || !expenseAmount || !expenseCategory) {
      setExpenseFormError("Title, amount, and category are required.");
      return;
    }

    try {
      const payload = {
        title: expenseTitle,
        description: expenseDescription,
        category_id: parseInt(expenseCategory),
        amount: parseFloat(expenseAmount),
        currency_code: expenseCurrency,
        expense_date: expenseDate,
        receipt_id: uploadedReceipt ? uploadedReceipt.id : null
      };

      const res = await fetch(`${API_BASE}/expenses/`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setShowExpenseModal(false);
        // Reset form
        setExpenseTitle("");
        setExpenseDescription("");
        setExpenseAmount("");
        setExpenseCategory("");
        setUploadedReceipt(null);
        fetchExpenses();
      } else {
        const err = await res.json();
        setExpenseFormError(err.message || "Failed to log expense.");
      }
    } catch {
      setExpenseFormError("Connection error.");
    }
  };

  const handleDeleteExpense = async (id: number) => {
    if (!confirm("Are you sure you want to delete this expense draft?")) return;
    try {
      const res = await fetch(`${API_BASE}/expenses/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        fetchExpenses();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleExpenseSelect = (id: number) => {
    if (selectedExpenses.includes(id)) {
      setSelectedExpenses(selectedExpenses.filter(x => x !== id));
    } else {
      setSelectedExpenses([...selectedExpenses, id]);
    }
  };

  const handleSubmitReimbursement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedExpenses.length === 0 || !requestTitle) return;

    try {
      const res = await fetch(`${API_BASE}/reimbursements/`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          title: requestTitle,
          description: requestDescription,
          expense_ids: selectedExpenses
        })
      });

      if (res.ok) {
        setShowSubmitRequestModal(false);
        setRequestTitle("");
        setRequestDescription("");
        setSelectedExpenses([]);
        fetchExpenses();
        fetchReimbursements();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const openRequestDetails = async (req: Reimbursement) => {
    try {
      const res = await fetch(`${API_BASE}/reimbursements/${req.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const detailed = await res.json();
        setActiveRequest(detailed);
        fetchComments(req.id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchComments = async (requestId: number) => {
    try {
      const res = await fetch(`${API_BASE}/reimbursements/${requestId}/comments`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setRequestComments(await res.json());
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment || !activeRequest) return;
    try {
      const res = await fetch(`${API_BASE}/reimbursements/${activeRequest.id}/comments`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ comment_text: newComment })
      });
      if (res.ok) {
        setNewComment("");
        fetchComments(activeRequest.id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleReviewRequest = async (requestId: number, action: "APPROVED" | "REJECTED", commentText?: str) => {
    try {
      const res = await fetch(`${API_BASE}/reimbursements/${requestId}/review`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          status: action,
          comment: commentText || "Reviewed by Manager",
          reason: action === "APPROVED" ? "Verified policy requirements" : "Policy violation / Missing documents"
        })
      });
      if (res.ok) {
        closeAllModals();
        fetchReimbursements();
        fetchDeptStats();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleBulkApprove = async () => {
    if (bulkSelectedRequests.length === 0) return;
    if (!confirm(`Approve all ${bulkSelectedRequests.length} selected requests?`)) return;
    try {
      const res = await fetch(`${API_BASE}/reimbursements/bulk-approve`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          request_ids: bulkSelectedRequests,
          comment: "Approved via bulk action interface"
        })
      });
      if (res.ok) {
        setBulkSelectedRequests([]);
        fetchReimbursements();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleExportCSV = async () => {
    if (!token) return;
    try {
      window.open(`${API_BASE}/reimbursements/export?token=${token}`, "_blank");
      // Actually simple link download or direct fetching
      const response = await fetch(`${API_BASE}/reimbursements/export`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `reimbursement_export_${user?.id}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // --- Admin actions ---
  const handleCreateDept = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deptName || !deptCode || !deptBudget) return;
    try {
      const res = await fetch(`${API_BASE}/admin/departments`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          name: deptName,
          code: deptCode,
          budget: parseInt(deptBudget),
          manager_id: deptManagerId ? parseInt(deptManagerId) : null
        })
      });
      if (res.ok) {
        setShowDeptModal(false);
        setDeptName("");
        setDeptCode("");
        setDeptBudget("");
        setDeptManagerId("");
        fetchAdminData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors duration-200 text-slate-900 dark:text-slate-100 flex flex-col font-sans">
      
      {/* --- TOP HEADER BAR --- */}
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 sticky top-0 z-40 px-6 py-3 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-lg text-primary">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-primary to-indigo-500 bg-clip-text text-transparent">Apex Ledger</span>
            <span className="hidden sm:inline-block ml-2 px-2 py-0.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] font-semibold text-slate-600 dark:text-slate-400 rounded-full">v1.0-PRO</span>
          </div>
        </div>

        {token && user && (
          <div className="flex items-center gap-4">
            
            {/* Quick stats / profile brief */}
            <div className="hidden md:flex flex-col items-end text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-300">{user.full_name}</span>
              <span className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-wider">{user.role} | {user.department?.name || "Global"}</span>
            </div>

            {/* Notification drop */}
            <div className="relative">
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors relative"
              >
                <Clock className="w-5 h-5 text-slate-500" />
                {notifications.filter(n => !n.is_read).length > 0 && (
                  <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-indigo-600 rounded-full ring-2 ring-white dark:ring-slate-900 animate-pulse"></span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 font-semibold text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
                    <span>NOTIFICATIONS</span>
                    <span>{notifications.filter(n => !n.is_read).length} Unread</span>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {notifications.length === 0 ? (
                      <div className="px-4 py-6 text-center text-xs text-slate-400">No notifications</div>
                    ) : (
                      notifications.map(n => (
                        <div 
                          key={n.id} 
                          onClick={() => { markNotifRead(n.id); }}
                          className={`p-3 text-xs cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors ${!n.is_read ? 'bg-primary/5' : ''}`}
                        >
                          <div className="font-semibold text-slate-700 dark:text-slate-300">{n.title}</div>
                          <div className="text-slate-500 mt-1">{n.message}</div>
                          <div className="text-[10px] text-slate-400 mt-2">{new Date(n.created_at).toLocaleDateString()}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Dark Mode toggle */}
            <button 
              onClick={() => setDarkMode(!darkMode)}
              className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
            >
              {darkMode ? <Sun className="w-5 h-5 text-yellow-400" /> : <Moon className="w-5 h-5 text-slate-600" />}
            </button>

            {/* Logout button */}
            <button 
              onClick={handleLogout}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 border border-transparent hover:border-rose-200 dark:hover:border-rose-950/50 rounded-lg transition-colors font-medium"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>

          </div>
        )}
      </header>

      {/* --- CORE WORKSPACE LAYOUT --- */}
      {!token ? (
        
        // --- LOGIN VIEW ---
        <div className="flex-1 flex flex-col justify-center items-center p-6 bg-radial-gradient">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl rounded-2xl p-8 transition-transform duration-300 hover:scale-[1.01]">
            <div className="text-center mb-8">
              <div className="inline-flex p-3 bg-primary/10 rounded-2xl text-primary mb-3">
                <Layers className="w-8 h-8" />
              </div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-50 tracking-tight">Enterprise Expense Portal</h2>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1.5">Sign in to your corporate expense account</p>
            </div>

            {loginError && (
              <div className="mb-6 p-3 bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 text-rose-600 text-xs rounded-xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5 uppercase tracking-wide">Corporate Email</label>
                <input 
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-primary focus:ring-1 focus:ring-primary rounded-xl text-sm outline-none transition-all"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5 uppercase tracking-wide">Corporate Password</label>
                <input 
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-primary focus:ring-1 focus:ring-primary rounded-xl text-sm outline-none transition-all"
                  required
                />
              </div>

              <button 
                type="submit" 
                disabled={loading}
                className="w-full py-2.5 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold rounded-xl text-sm transition-all shadow-lg shadow-primary/20 flex justify-center items-center disabled:opacity-50"
              >
                {loading ? "Authenticating session..." : "Continue"}
              </button>
            </form>

            <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800">
              <span className="block text-center text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Quick Demo Role Login</span>
              <div className="grid grid-cols-3 gap-2">
                <button 
                  onClick={() => { handleQuickLogin("EMPLOYEE"); }}
                  className="px-2 py-1.5 border border-slate-200 dark:border-slate-800 text-[10px] font-medium hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg text-center transition-colors"
                >
                  Employee
                </button>
                <button 
                  onClick={() => { handleQuickLogin("MANAGER"); }}
                  className="px-2 py-1.5 border border-slate-200 dark:border-slate-800 text-[10px] font-medium hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg text-center transition-colors"
                >
                  Manager
                </button>
                <button 
                  onClick={() => { handleQuickLogin("ADMIN"); }}
                  className="px-2 py-1.5 border border-slate-200 dark:border-slate-800 text-[10px] font-medium hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg text-center transition-colors"
                >
                  Admin
                </button>
              </div>
            </div>
          </div>
        </div>
        
      ) : (

        // --- DASHBOARD CONTAINER ---
        <div className="flex-1 flex flex-col md:flex-row">
          
          {/* --- SIDE NAVIGATION --- */}
          <aside className="w-full md:w-64 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-1.5 flex-shrink-0 flex md:flex-col justify-between overflow-x-auto md:overflow-x-visible">
            <div className="flex md:flex-col gap-1.5 w-full">
              
              <div className="hidden md:block px-3 py-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Navigation</div>

              {/* Employee Tabs */}
              {user?.role === "EMPLOYEE" && (
                <>
                  <button 
                    onClick={() => setActiveTab("dashboard")}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-2.5 transition-colors ${activeTab === "dashboard" ? 'bg-primary/10 text-primary' : 'hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400'}`}
                  >
                    <Layers className="w-4 h-4" />
                    <span>My Expenses</span>
                  </button>
                  <button 
                    onClick={() => setActiveTab("requests")}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-2.5 transition-colors ${activeTab === "requests" ? 'bg-primary/10 text-primary' : 'hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400'}`}
                  >
                    <FileText className="w-4 h-4" />
                    <span>My Requests</span>
                  </button>
                </>
              )}

              {/* Manager Tabs */}
              {user?.role === "MANAGER" && (
                <>
                  <button 
                    onClick={() => setActiveTab("dashboard")}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-2.5 transition-colors ${activeTab === "dashboard" ? 'bg-primary/10 text-primary' : 'hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400'}`}
                  >
                    <Clock className="w-4 h-4" />
                    <span>Pending Inbox</span>
                  </button>
                  <button 
                    onClick={() => setActiveTab("requests")}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-2.5 transition-colors ${activeTab === "requests" ? 'bg-primary/10 text-primary' : 'hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400'}`}
                  >
                    <History className="w-4 h-4" />
                    <span>Approval History</span>
                  </button>
                </>
              )}

              {/* Admin Tabs */}
              {user?.role === "ADMIN" && (
                <>
                  <button 
                    onClick={() => setActiveTab("dashboard")}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-2.5 transition-colors ${activeTab === "dashboard" ? 'bg-primary/10 text-primary' : 'hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400'}`}
                  >
                    <ChartIcon className="w-4 h-4" />
                    <span>Overview Stats</span>
                  </button>
                  <button 
                    onClick={() => setActiveTab("admin_users")}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-2.5 transition-colors ${activeTab === "admin_users" ? 'bg-primary/10 text-primary' : 'hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400'}`}
                  >
                    <UserIcon className="w-4 h-4" />
                    <span>Users</span>
                  </button>
                  <button 
                    onClick={() => setActiveTab("admin_depts")}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-2.5 transition-colors ${activeTab === "admin_depts" ? 'bg-primary/10 text-primary' : 'hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400'}`}
                  >
                    <Building2 className="w-4 h-4" />
                    <span>Departments</span>
                  </button>
                  <button 
                    onClick={() => setActiveTab("admin_rates")}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-2.5 transition-colors ${activeTab === "admin_rates" ? 'bg-primary/10 text-primary' : 'hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400'}`}
                  >
                    <DollarSign className="w-4 h-4" />
                    <span>FX Rates</span>
                  </button>
                  <button 
                    onClick={() => setActiveTab("admin_audit")}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-2.5 transition-colors ${activeTab === "admin_audit" ? 'bg-primary/10 text-primary' : 'hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400'}`}
                  >
                    <Database className="w-4 h-4" />
                    <span>Audit Trail</span>
                  </button>
                </>
              )}
            </div>

            <div className="hidden md:flex flex-col gap-2 p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200/50 dark:border-slate-800/50 text-[10px] text-slate-400">
              <span className="font-semibold text-slate-500 uppercase tracking-wide">Quick Shortcuts</span>
              <div className="flex justify-between items-center">
                <span>Go to Dashboard</span>
                <kbd className="px-1.5 py-0.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded">Alt+D</kbd>
              </div>
              {user?.role === "EMPLOYEE" && (
                <div className="flex justify-between items-center">
                  <span>Log Expense</span>
                  <kbd className="px-1.5 py-0.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded">Alt+E</kbd>
                </div>
              )}
            </div>
          </aside>

          {/* --- MAIN PAGE CONTENT --- */}
          <main className="flex-1 p-6 md:p-8 overflow-y-auto space-y-6">

            {/* --- EMPLOYEE DASHBOARD TAB --- */}
            {user?.role === "EMPLOYEE" && activeTab === "dashboard" && (
              <>
                <div className="flex items-center justify-between">
                  <div>
                    <h1 className="text-xl font-bold tracking-tight">Expense Records</h1>
                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Record purchases, compile drafts, and queue reimbursements</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => setShowExpenseModal(true)}
                      className="px-3.5 py-2 bg-primary hover:bg-primary/95 text-primary-foreground text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow transition-all"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Log Expense</span>
                    </button>
                    
                    {selectedExpenses.length > 0 && (
                      <button 
                        onClick={() => {
                          setRequestTitle(`Reimbursement Request - ${new Date().toLocaleDateString()}`);
                          setShowSubmitRequestModal(true);
                        }}
                        className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow-indigo-600/10 shadow transition-all animate-bounce"
                      >
                        <Send className="w-4 h-4" />
                        <span>Submit Selected ({selectedExpenses.length})</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Filters Row */}
                <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-white dark:bg-slate-900 p-4 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm">
                  <div className="w-full sm:w-72 relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input 
                      type="text"
                      placeholder="Search title, description..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-primary focus:ring-1 focus:ring-primary rounded-lg text-xs outline-none transition-all"
                    />
                  </div>

                  <div className="flex items-center gap-3 w-full sm:w-auto">
                    <select 
                      value={filterCategory} 
                      onChange={(e) => setFilterCategory(e.target.value)}
                      className="w-full sm:w-40 px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs outline-none"
                    >
                      <option value="">All Categories</option>
                      {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>

                    <select 
                      value={filterStatus} 
                      onChange={(e) => setFilterStatus(e.target.value)}
                      className="w-full sm:w-40 px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs outline-none"
                    >
                      <option value="">All Statuses</option>
                      <option value="DRAFT">Draft</option>
                      <option value="SUBMITTED">Submitted</option>
                      <option value="APPROVED">Approved</option>
                      <option value="REJECTED">Rejected</option>
                    </select>
                  </div>
                </div>

                {/* Expenses List */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          <th className="px-6 py-3.5 w-12 text-center">Select</th>
                          <th className="px-6 py-3.5">Expense Details</th>
                          <th className="px-6 py-3.5">Category</th>
                          <th className="px-6 py-3.5 text-right">Original Amount</th>
                          <th className="px-6 py-3.5 text-right">Converted (USD)</th>
                          <th className="px-6 py-3.5">Date</th>
                          <th className="px-6 py-3.5 text-center">Status</th>
                          <th className="px-6 py-3.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                        {expenses.length === 0 ? (
                          <tr>
                            <td colSpan={8} className="px-6 py-12 text-center text-slate-400">
                              No expense records found. Click "Log Expense" to start compiling.
                            </td>
                          </tr>
                        ) : (
                          expenses.map(e => (
                            <tr key={e.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                              <td className="px-6 py-4 text-center">
                                {e.status === "DRAFT" ? (
                                  <input 
                                    type="checkbox"
                                    checked={selectedExpenses.includes(e.id)}
                                    onChange={() => handleExpenseSelect(e.id)}
                                    className="w-4 h-4 text-primary bg-slate-100 border-slate-300 rounded focus:ring-primary"
                                  />
                                ) : (
                                  <span className="text-[10px] text-slate-300">-</span>
                                )}
                              </td>
                              <td className="px-6 py-4 font-medium text-slate-800 dark:text-slate-200">
                                <div>{e.title}</div>
                                {e.description && <div className="text-[10px] text-slate-400 font-normal mt-0.5">{e.description}</div>}
                                {e.receipt && (
                                  <div className="flex items-center gap-1 text-[9px] text-indigo-500 font-normal mt-1">
                                    <FileText className="w-3 h-3" />
                                    <span>Receipt Attached ({e.receipt.filename})</span>
                                  </div>
                                )}
                              </td>
                              <td className="px-6 py-4">
                                <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-md font-medium text-[10px]">
                                  {e.category?.name || "Uncategorized"}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-right font-medium">
                                {e.amount.toFixed(2)} {e.currency_code}
                              </td>
                              <td className="px-6 py-4 text-right font-semibold text-slate-700 dark:text-slate-300">
                                ${e.base_currency_amount.toFixed(2)}
                              </td>
                              <td className="px-6 py-4 text-slate-500">
                                {new Date(e.expense_date).toLocaleDateString()}
                              </td>
                              <td className="px-6 py-4 text-center">
                                <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold tracking-wide uppercase ${
                                  e.status === "APPROVED" ? "bg-emerald-500/10 text-emerald-600" :
                                  e.status === "REJECTED" ? "bg-rose-500/10 text-rose-600" :
                                  e.status === "SUBMITTED" ? "bg-amber-500/10 text-amber-600 animate-pulse" :
                                  "bg-slate-100 dark:bg-slate-800 text-slate-600"
                                }`}>
                                  {e.status}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-right">
                                {e.status === "DRAFT" ? (
                                  <button 
                                    onClick={() => handleDeleteExpense(e.id)}
                                    className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-md transition-colors"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                ) : (
                                  <span className="text-[10px] text-slate-400">Locked</span>
                                )}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}

            {/* --- EMPLOYEE REQUESTS LIST TAB --- */}
            {user?.role === "EMPLOYEE" && activeTab === "requests" && (
              <>
                <div className="flex items-center justify-between">
                  <div>
                    <h1 className="text-xl font-bold tracking-tight">Reimbursement Requests</h1>
                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Track request reviews, approval decisions, and download CSV summaries</p>
                  </div>

                  <button 
                    onClick={handleExportCSV}
                    className="px-3.5 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow-sm transition-colors"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                    <span>Export History</span>
                  </button>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          <th className="px-6 py-3.5">Request Title</th>
                          <th className="px-6 py-3.5">Submission Date</th>
                          <th className="px-6 py-3.5 text-right">Base Total (USD)</th>
                          <th className="px-6 py-3.5 text-center">Status</th>
                          <th className="px-6 py-3.5 text-right">Details</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                        {reimbursements.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="px-6 py-12 text-center text-slate-400">
                              No reimbursement request submissions found. Select draft expenses on your dashboard to submit.
                            </td>
                          </tr>
                        ) : (
                          reimbursements.map(r => (
                            <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                              <td className="px-6 py-4 font-semibold text-slate-800 dark:text-slate-200">
                                <div>{r.title}</div>
                                {r.description && <div className="text-[10px] text-slate-400 font-normal mt-0.5">{r.description}</div>}
                              </td>
                              <td className="px-6 py-4 text-slate-500">
                                {new Date(r.submission_date).toLocaleString()}
                              </td>
                              <td className="px-6 py-4 text-right font-semibold text-slate-700 dark:text-slate-300">
                                ${r.base_total_amount.toFixed(2)}
                              </td>
                              <td className="px-6 py-4 text-center">
                                <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold tracking-wide uppercase ${
                                  r.status === "APPROVED" ? "bg-emerald-500/10 text-emerald-600" :
                                  r.status === "REJECTED" ? "bg-rose-500/10 text-rose-600" :
                                  "bg-amber-500/10 text-amber-600 animate-pulse"
                                }`}>
                                  {r.status}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-right">
                                <button 
                                  onClick={() => openRequestDetails(r)}
                                  className="px-3 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 font-medium text-[10px] text-slate-700 dark:text-slate-300 rounded-lg transition-colors inline-flex items-center gap-1"
                                >
                                  <span>View Timeline</span>
                                  <ChevronRight className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}

            {/* --- MANAGER DASHBOARD (PENDING INBOX) --- */}
            {user?.role === "MANAGER" && activeTab === "dashboard" && (
              <>
                <div className="flex items-center justify-between">
                  <div>
                    <h1 className="text-xl font-bold tracking-tight">Approvals Inbox</h1>
                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Review pending employee submissions for department: <span className="font-semibold text-primary">{user.department?.name}</span></p>
                  </div>

                  {bulkSelectedRequests.length > 0 && (
                    <button 
                      onClick={handleBulkApprove}
                      className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow transition-all animate-pulse"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Approve Selected ({bulkSelectedRequests.length})</span>
                    </button>
                  )}
                </div>

                {/* Dept Stats cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {deptStats.map(stat => (
                    <div key={stat.department_id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-2">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{stat.name} Spending</span>
                      <div className="flex justify-between items-end">
                        <span className="text-lg font-bold">${stat.total_spent.toLocaleString()}</span>
                        <span className="text-[10px] text-slate-400">Budget: ${stat.budget.toLocaleString()}</span>
                      </div>
                      
                      {/* Progress bar */}
                      <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full transition-all ${stat.budget_utilization > 90 ? 'bg-rose-500' : 'bg-primary'}`} 
                          style={{ width: `${Math.min(stat.budget_utilization, 100)}%` }}
                        ></div>
                      </div>
                      <div className="flex justify-between text-[9px] text-slate-400 font-medium">
                        <span>Utilization</span>
                        <span>{stat.budget_utilization}%</span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Pending submissions */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden mt-6">
                  <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 font-semibold text-xs text-slate-500 dark:text-slate-400">
                    PENDING APPROVAL REQUESTS
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          <th className="px-6 py-3.5 w-12 text-center">Select</th>
                          <th className="px-6 py-3.5">Submitter</th>
                          <th className="px-6 py-3.5">Request Title</th>
                          <th className="px-6 py-3.5">Submission Date</th>
                          <th className="px-6 py-3.5 text-right">Total Amount (USD)</th>
                          <th className="px-6 py-3.5 text-right">Review</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                        {reimbursements.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                              Your department inbox is currently empty!
                            </td>
                          </tr>
                        ) : (
                          reimbursements.map(r => (
                            <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                              <td className="px-6 py-4 text-center">
                                <input 
                                  type="checkbox"
                                  checked={bulkSelectedRequests.includes(r.id)}
                                  onChange={() => {
                                    if (bulkSelectedRequests.includes(r.id)) {
                                      setBulkSelectedRequests(bulkSelectedRequests.filter(x => x !== r.id));
                                    } else {
                                      setBulkSelectedRequests([...bulkSelectedRequests, r.id]);
                                    }
                                  }}
                                  className="w-4 h-4 text-primary bg-slate-100 border-slate-300 rounded focus:ring-primary"
                                />
                              </td>
                              <td className="px-6 py-4">
                                <div className="font-semibold text-slate-800 dark:text-slate-200">{r.submitter?.full_name}</div>
                                <div className="text-[10px] text-slate-400 font-normal mt-0.5">{r.submitter?.email}</div>
                              </td>
                              <td className="px-6 py-4 font-semibold">
                                <div>{r.title}</div>
                                {r.description && <div className="text-[10px] text-slate-400 font-normal mt-0.5">{r.description}</div>}
                              </td>
                              <td className="px-6 py-4 text-slate-500">
                                {new Date(r.submission_date).toLocaleString()}
                              </td>
                              <td className="px-6 py-4 text-right font-semibold text-slate-700 dark:text-slate-300">
                                ${r.base_total_amount.toFixed(2)}
                              </td>
                              <td className="px-6 py-4 text-right">
                                <button 
                                  onClick={() => openRequestDetails(r)}
                                  className="px-3.5 py-1.5 bg-primary hover:bg-primary/95 text-primary-foreground font-semibold text-[10px] rounded-lg shadow-sm transition-colors"
                                >
                                  Inspect Details
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}

            {/* --- MANAGER REQUESTS TIMELINE TAB --- */}
            {user?.role === "MANAGER" && activeTab === "requests" && (
              <>
                <div>
                  <h1 className="text-xl font-bold tracking-tight">Approval Log History</h1>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Audit log of your historic approvals and department reimbursement records</p>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          <th className="px-6 py-3.5">Submitter</th>
                          <th className="px-6 py-3.5">Request Title</th>
                          <th className="px-6 py-3.5">Submission Date</th>
                          <th className="px-6 py-3.5 text-right">Total (USD)</th>
                          <th className="px-6 py-3.5 text-center">Final Decision</th>
                          <th className="px-6 py-3.5 text-right">Timeline</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                        {reimbursements.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                              No historic reimbursement logs found.
                            </td>
                          </tr>
                        ) : (
                          reimbursements.map(r => (
                            <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                              <td className="px-6 py-4">
                                <div className="font-semibold text-slate-800 dark:text-slate-200">{r.submitter?.full_name}</div>
                              </td>
                              <td className="px-6 py-4 font-semibold">
                                <div>{r.title}</div>
                              </td>
                              <td className="px-6 py-4 text-slate-500">
                                {new Date(r.submission_date).toLocaleString()}
                              </td>
                              <td className="px-6 py-4 text-right font-semibold text-slate-700 dark:text-slate-300">
                                ${r.base_total_amount.toFixed(2)}
                              </td>
                              <td className="px-6 py-4 text-center">
                                <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold tracking-wide uppercase ${
                                  r.status === "APPROVED" ? "bg-emerald-500/10 text-emerald-600" :
                                  r.status === "REJECTED" ? "bg-rose-500/10 text-rose-600" :
                                  "bg-slate-100 text-slate-600"
                                }`}>
                                  {r.status}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-right">
                                <button 
                                  onClick={() => openRequestDetails(r)}
                                  className="px-3 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 font-medium text-[10px] text-slate-700 dark:text-slate-300 rounded-lg transition-colors inline-flex items-center gap-1"
                                >
                                  <span>View Timeline</span>
                                  <ChevronRight className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}

            {/* --- ADMIN OVERVIEW TAB --- */}
            {user?.role === "ADMIN" && activeTab === "dashboard" && (
              <>
                <div>
                  <h1 className="text-xl font-bold tracking-tight">System Performance & Statistics</h1>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Global audit dashboards, company category spending, and manager metrics</p>
                </div>

                {analytics && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex items-center justify-between">
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Company Reimbursed</span>
                        <span className="text-2xl font-bold">${analytics.total_reimbursed.toLocaleString()}</span>
                      </div>
                      <div className="p-3.5 bg-emerald-500/10 text-emerald-600 rounded-2xl"><CheckCircle2 className="w-6 h-6" /></div>
                    </div>
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex items-center justify-between">
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Pending Approvals</span>
                        <span className="text-2xl font-bold">${analytics.total_pending.toLocaleString()}</span>
                      </div>
                      <div className="p-3.5 bg-amber-500/10 text-amber-600 rounded-2xl"><Clock className="w-6 h-6" /></div>
                    </div>
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex items-center justify-between">
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Avg Review Time</span>
                        <span className="text-2xl font-bold">{analytics.avg_approval_time_hours} hrs</span>
                      </div>
                      <div className="p-3.5 bg-indigo-500/10 text-indigo-600 rounded-2xl"><Sparkles className="w-6 h-6" /></div>
                    </div>
                  </div>
                )}

                {/* Visual Custom Charts */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  
                  {/* Spend by Category Bar Chart */}
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-5">Spend by Category</h3>
                    {analytics?.category_breakdown && (
                      <div className="space-y-4">
                        {analytics.category_breakdown.map((item: any, i: number) => {
                          const maxVal = Math.max(...analytics.category_breakdown.map((c: any) => c.spent));
                          const widthPct = maxVal > 0 ? (item.spent / maxVal) * 100 : 0;
                          return (
                            <div key={i} className="space-y-1.5">
                              <div className="flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                                <span>{item.category}</span>
                                <span>${item.spent.toFixed(2)}</span>
                              </div>
                              <div className="w-full h-3 bg-slate-50 dark:bg-slate-950 rounded-full overflow-hidden">
                                <div 
                                  className="h-full bg-gradient-to-r from-primary to-indigo-500 rounded-full transition-all duration-500"
                                  style={{ width: `${widthPct}%` }}
                                ></div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Monthly Trend Line Chart Simulation */}
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-5">Approved Spending Trend</h3>
                    {analytics?.monthly_spending && (
                      <div className="h-60 flex items-end gap-3 pt-6 border-b border-l border-slate-100 dark:border-slate-800 pl-4 pb-2">
                        {analytics.monthly_spending.map((item: any, i: number) => {
                          const maxSpent = Math.max(...analytics.monthly_spending.map((m: any) => m.spent));
                          const barHeight = maxSpent > 0 ? (item.spent / maxSpent) * 120 : 0;
                          return (
                            <div key={i} className="flex-1 flex flex-col items-center gap-2 group relative">
                              {/* tooltip */}
                              <div className="absolute bottom-full mb-1 scale-0 group-hover:scale-100 bg-slate-900 text-white text-[9px] font-semibold px-2 py-1 rounded shadow-lg transition-transform duration-200 z-10 whitespace-nowrap">
                                ${item.spent.toFixed(2)}
                              </div>
                              <div 
                                className="w-full bg-indigo-500/20 group-hover:bg-primary transition-all duration-300 rounded-t-md"
                                style={{ height: `${barHeight}px` }}
                              ></div>
                              <span className="text-[9px] text-slate-400 font-bold tracking-tighter rotate-12 mt-1">{item.month}</span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                </div>
              </>
            )}

            {/* --- ADMIN USER MANAGEMENT --- */}
            {user?.role === "ADMIN" && activeTab === "admin_users" && (
              <>
                <div className="flex items-center justify-between">
                  <div>
                    <h1 className="text-xl font-bold tracking-tight">Access Control & Users</h1>
                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Manage system logins, department scopes, and administrative rights</p>
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        <th className="px-6 py-3.5">Name</th>
                        <th className="px-6 py-3.5">Email</th>
                        <th className="px-6 py-3.5">Role</th>
                        <th className="px-6 py-3.5">Department</th>
                        <th className="px-6 py-3.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                      {adminUsers.map(u => (
                        <tr key={u.id}>
                          <td className="px-6 py-4 font-semibold">{u.full_name}</td>
                          <td className="px-6 py-4 text-slate-500">{u.email}</td>
                          <td className="px-6 py-4">
                            <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 font-semibold text-[10px] rounded text-slate-700 dark:text-slate-300">
                              {u.role}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-slate-500">{u.department?.name || "Global / Unassigned"}</td>
                          <td className="px-6 py-4">
                            <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-600 font-semibold text-[10px] rounded-full">
                              Active
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {/* --- ADMIN DEPARTMENTS --- */}
            {user?.role === "ADMIN" && activeTab === "admin_depts" && (
              <>
                <div className="flex items-center justify-between">
                  <div>
                    <h1 className="text-xl font-bold tracking-tight">Corporate Departments</h1>
                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Configure company divisions, budget ceilings, and reporting lines</p>
                  </div>

                  <button 
                    onClick={() => setShowDeptModal(true)}
                    className="px-3.5 py-2 bg-primary hover:bg-primary/95 text-primary-foreground text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow transition-all"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Department</span>
                  </button>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        <th className="px-6 py-3.5">Code</th>
                        <th className="px-6 py-3.5">Department Name</th>
                        <th className="px-6 py-3.5 text-right">Budget Limit</th>
                        <th className="px-6 py-3.5 text-right">Approved Spent</th>
                        <th className="px-6 py-3.5 text-right">Utilization</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                      {deptStats.map(d => (
                        <tr key={d.department_id}>
                          <td className="px-6 py-4 font-bold text-primary">{d.code}</td>
                          <td className="px-6 py-4 font-medium">{d.name}</td>
                          <td className="px-6 py-4 text-right font-semibold">${d.budget.toLocaleString()}</td>
                          <td className="px-6 py-4 text-right font-semibold">${d.total_spent.toLocaleString()}</td>
                          <td className="px-6 py-4 text-right font-bold text-slate-700 dark:text-slate-300">
                            {d.budget_utilization}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {/* --- ADMIN FX RATES --- */}
            {user?.role === "ADMIN" && activeTab === "admin_rates" && (
              <>
                <div>
                  <h1 className="text-xl font-bold tracking-tight">Exchange Rates (FX)</h1>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Historical database conversion rates relative to corporate base currency (USD)</p>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        <th className="px-6 py-3.5">Source Currency</th>
                        <th className="px-6 py-3.5">Target Currency</th>
                        <th className="px-6 py-3.5">Conversion Multiplier</th>
                        <th className="px-6 py-3.5">Effective Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                      {exchangeRates.map(rate => (
                        <tr key={rate.id}>
                          <td className="px-6 py-4 font-semibold">{rate.source_currency}</td>
                          <td className="px-6 py-4 font-semibold">{rate.target_currency}</td>
                          <td className="px-6 py-4 font-bold text-slate-700 dark:text-slate-300">{rate.rate}</td>
                          <td className="px-6 py-4 text-slate-500">{rate.effective_date}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {/* --- ADMIN SYSTEM AUDIT TRAIL --- */}
            {user?.role === "ADMIN" && activeTab === "admin_audit" && (
              <>
                <div>
                  <h1 className="text-xl font-bold tracking-tight">System Audit Log</h1>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Read-only ledger of inserts, updates, soft-deletes, modification reasons, and client IPs</p>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        <th className="px-6 py-3.5">Timestamp</th>
                        <th className="px-6 py-3.5">Action</th>
                        <th className="px-6 py-3.5">Entity / Record ID</th>
                        <th className="px-6 py-3.5">Modifier</th>
                        <th className="px-6 py-3.5">IP</th>
                        <th className="px-6 py-3.5">Changes (Old -> New)</th>
                        <th className="px-6 py-3.5">Reason</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                      {auditLogs.map(log => (
                        <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="px-6 py-4 text-slate-500">
                            {new Date(log.timestamp).toLocaleString()}
                          </td>
                          <td className="px-6 py-4">
                            <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${
                              log.action === "INSERT" ? "bg-emerald-500/10 text-emerald-600" :
                              log.action === "UPDATE" ? "bg-amber-500/10 text-amber-600" :
                              "bg-rose-500/10 text-rose-600"
                            }`}>
                              {log.action}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <span className="font-semibold text-slate-700 dark:text-slate-300">{log.table_name}</span>
                            <span className="text-[10px] text-slate-400 ml-1.5">#{log.record_id}</span>
                          </td>
                          <td className="px-6 py-4">
                            {log.user?.full_name || "System"}
                          </td>
                          <td className="px-6 py-4 text-slate-500 font-mono text-[10px]">
                            {log.ip_address || "127.0.0.1"}
                          </td>
                          <td className="px-6 py-4 max-w-xs overflow-hidden text-ellipsis whitespace-nowrap text-[10px] text-slate-400 font-mono">
                            {log.new_values ? JSON.stringify(log.new_values) : "-"}
                          </td>
                          <td className="px-6 py-4 italic text-slate-500">
                            {log.reason || "-"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

          </main>
        </div>
      )}

      {/* --- ADD EXPENSE MODAL --- */}
      {showExpenseModal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl rounded-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50 uppercase tracking-wide">Record Corporate Expense</h2>
              <button onClick={() => setShowExpenseModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>

            <form onSubmit={handleCreateExpense} className="p-6 space-y-4">
              
              {/* Receipt File Drag & Drop Mock Area */}
              <div className="border border-dashed border-slate-200 dark:border-slate-800 hover:border-primary/50 dark:hover:border-primary/50 bg-slate-50 dark:bg-slate-950 rounded-xl p-6 text-center transition-all relative">
                <input 
                  type="file"
                  onChange={handleReceiptUpload}
                  accept="image/png, image/jpeg, application/pdf"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  disabled={uploadingFile}
                />
                
                <div className="flex flex-col items-center gap-2">
                  <div className="p-2 bg-indigo-500/10 text-indigo-600 rounded-lg">
                    <Upload className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {uploadingFile ? "Running OCR Analysis..." : "Drag Receipt (PDF, PNG, JPG) or Click to Upload"}
                  </span>
                  <span className="text-[10px] text-slate-400">Max size 5MB. Scans file content automatically.</span>
                </div>
              </div>

              {/* OCR popup notifier */}
              {ocrPopupActive && (
                <div className="p-3 bg-indigo-500/10 border border-indigo-200 dark:border-indigo-900/50 rounded-xl flex items-center justify-between text-xs text-indigo-600">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4" />
                    <span>OCR successfully extracted expense metadata!</span>
                  </div>
                  <button type="button" onClick={() => setOcrPopupActive(false)} className="font-bold underline">Dismiss</button>
                </div>
              )}

              {expenseFormError && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 text-rose-600 text-xs rounded-xl">
                  {expenseFormError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Expense Title</label>
                  <input 
                    type="text"
                    value={expenseTitle}
                    onChange={(e) => setExpenseTitle(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs outline-none"
                    placeholder="e.g. AWS Production Billing"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Amount</label>
                  <input 
                    type="number"
                    step="0.01"
                    value={expenseAmount}
                    onChange={(e) => setExpenseAmount(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs outline-none"
                    placeholder="0.00"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Currency</label>
                  <select 
                    value={expenseCurrency}
                    onChange={(e) => setExpenseCurrency(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs outline-none"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                    <option value="INR">INR (₹)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Category</label>
                  <select 
                    value={expenseCategory}
                    onChange={(e) => setExpenseCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs outline-none"
                    required
                  >
                    <option value="">Select Category</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Expense Date</label>
                  <input 
                    type="date"
                    value={expenseDate}
                    onChange={(e) => setExpenseDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Additional Description</label>
                <textarea 
                  value={expenseDescription}
                  onChange={(e) => setExpenseDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs outline-none h-16 resize-none"
                  placeholder="Business context..."
                />
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
                <button 
                  type="button" 
                  onClick={() => setShowExpenseModal(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 text-xs font-semibold rounded-lg text-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="px-4 py-2 bg-primary hover:bg-primary/95 text-primary-foreground text-xs font-semibold rounded-lg shadow-lg shadow-primary/10"
                >
                  Save Record
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* --- SUBMIT REIMBURSEMENT REQUEST MODAL --- */}
      {showSubmitRequestModal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl rounded-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50 uppercase tracking-wide">Submit Reimbursement Request</h2>
              <button onClick={() => setShowSubmitRequestModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>

            <form onSubmit={handleSubmitReimbursement} className="p-6 space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Request Title</label>
                <input 
                  type="text"
                  value={requestTitle}
                  onChange={(e) => setRequestTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Brief Explanation / Travel Purpose</label>
                <textarea 
                  value={requestDescription}
                  onChange={(e) => setRequestDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs outline-none h-20 resize-none"
                  placeholder="e.g. Flight booking and client lunch during Chicago summit."
                />
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-2 text-xs">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Selected Items Summary</span>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {expenses.filter(e => selectedExpenses.includes(e.id)).map(e => (
                    <div key={e.id} className="py-2 flex justify-between">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">{e.title}</span>
                      <span className="font-bold text-slate-950 dark:text-white">${e.base_currency_amount.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex justify-between font-bold text-slate-950 dark:text-white">
                  <span>Total Base Amount (USD)</span>
                  <span>
                    ${expenses.filter(e => selectedExpenses.includes(e.id)).reduce((acc, curr) => acc + curr.base_currency_amount, 0).toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
                <button 
                  type="button" 
                  onClick={() => setShowSubmitRequestModal(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 text-xs font-semibold rounded-lg text-slate-700"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-lg shadow-indigo-600/10"
                >
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- REIMBURSEMENT DETAILS & TIMELINE SIDE PANEL --- */}
      {activeRequest && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex justify-end z-50">
          <div className="w-full max-w-xl bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl h-full flex flex-col animate-in slide-in-from-right duration-300">
            
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-950">
              <div>
                <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest block mb-1">Request Summary Timeline</span>
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50">{activeRequest.title}</h2>
              </div>
              <button onClick={() => setActiveRequest(null)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>

            {/* Scrollable details */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              
              {/* Metadata brief */}
              <div className="grid grid-cols-2 gap-4 p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800/50 rounded-xl text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Submitter</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{activeRequest.submitter?.full_name}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Submission Date</span>
                  <span className="text-slate-600 dark:text-slate-400">{new Date(activeRequest.submission_date).toLocaleString()}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Base Amount (USD)</span>
                  <span className="font-bold text-lg text-primary">${activeRequest.base_total_amount.toFixed(2)}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Current Status</span>
                  <span className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                    activeRequest.status === "APPROVED" ? "bg-emerald-500/10 text-emerald-600" :
                    activeRequest.status === "REJECTED" ? "bg-rose-500/10 text-rose-600" :
                    "bg-amber-500/10 text-amber-600"
                  }`}>
                    {activeRequest.status}
                  </span>
                </div>
              </div>

              {/* Items List */}
              <div className="space-y-3">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Attached Expenses ({activeRequest.expenses.length})</span>
                <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-slate-50/40">
                  {activeRequest.expenses.map(e => (
                    <div key={e.id} className="p-3.5 flex justify-between text-xs">
                      <div>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">{e.title}</span>
                        <div className="text-[10px] text-slate-400 mt-0.5">{e.expense_date} | {e.category?.name}</div>
                        {e.receipt && (
                          <a 
                            href={`http://localhost:8000/uploads/${(e.receipt.file_path || "").split("/").pop() || e.receipt.filename}`} 
                            target="_blank" 
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[9px] text-indigo-500 font-medium underline mt-1.5"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>Preview Attached Document</span>
                          </a>
                        )}
                      </div>
                      <div className="text-right font-bold text-slate-700 dark:text-slate-300">
                        ${e.base_currency_amount.toFixed(2)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Comments Section */}
              <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Discussion comments</span>
                
                {/* comments list */}
                <div className="space-y-3">
                  {requestComments.length === 0 ? (
                    <span className="block text-center text-xs text-slate-400 italic py-4">No comments posted yet.</span>
                  ) : (
                    requestComments.map(c => (
                      <div key={c.id} className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800/50 rounded-xl text-xs space-y-1.5">
                        <div className="flex justify-between items-center text-[10px] font-semibold text-slate-400">
                          <span>{c.user?.full_name}</span>
                          <span>{new Date(c.created_at).toLocaleString()}</span>
                        </div>
                        <p className="text-slate-700 dark:text-slate-300">{c.comment_text}</p>
                      </div>
                    ))
                  )}
                </div>

                <form onSubmit={handleAddComment} className="flex gap-2">
                  <input 
                    type="text"
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Ask a question or post a note..."
                    className="flex-1 px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-primary focus:ring-1 focus:ring-primary rounded-lg text-xs outline-none"
                    required
                  />
                  <button type="submit" className="p-2 bg-primary hover:bg-primary/95 text-primary-foreground rounded-lg transition-colors">
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>

              {/* Timeline (Approval History) */}
              <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Approval History Ledger</span>
                
                <div className="relative pl-6 border-l border-slate-200 dark:border-slate-800 ml-3 space-y-6">
                  {activeRequest.approval_histories.map((hist, i) => (
                    <div key={i} className="relative text-xs">
                      {/* Timeline dot */}
                      <span className="absolute -left-[31px] top-0.5 p-1 bg-white dark:bg-slate-900 border-2 border-primary rounded-full text-primary">
                        <span className="block w-1.5 h-1.5 bg-primary rounded-full"></span>
                      </span>

                      <div className="font-semibold text-slate-800 dark:text-slate-200">
                        {hist.action}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        Reviewed by {hist.reviewer?.full_name} ({hist.reviewer?.email}) on {new Date(hist.created_at).toLocaleString()}
                      </div>
                      {hist.comment && (
                        <p className="mt-1.5 p-2 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-850 rounded-lg italic text-slate-500">
                          "{hist.comment}"
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>

            </div>

            {/* Footer action buttons for Manager/Admin review */}
            {user?.role !== "EMPLOYEE" && activeRequest.status === "PENDING" && (
              <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex gap-2 justify-end">
                <button 
                  onClick={() => setRejectReasonModal(activeRequest.id)}
                  className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-semibold rounded-lg flex items-center gap-1 transition-colors"
                >
                  <XCircle className="w-4 h-4" />
                  <span>Reject Request</span>
                </button>
                <button 
                  onClick={() => handleReviewRequest(activeRequest.id, "APPROVED")}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1 transition-colors"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Approve Request</span>
                </button>
              </div>
            )}

          </div>
        </div>
      )}

      {/* --- REJECT REASON MODAL --- */}
      {rejectReasonModal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center z-55 p-4">
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl rounded-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50 uppercase tracking-wide">Provide Rejection Comment</h2>
              <button onClick={() => setRejectReasonModal(null)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>

            <div className="p-6 space-y-4">
              <textarea 
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Reason for rejection (e.g. missing receipts for line items)..."
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-primary focus:ring-1 focus:ring-primary rounded-lg text-xs outline-none h-24 resize-none"
                required
              />

              <div className="flex justify-end gap-2">
                <button 
                  type="button" 
                  onClick={() => setRejectReasonModal(null)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 text-xs font-semibold rounded-lg text-slate-700"
                >
                  Cancel
                </button>
                <button 
                  type="button"
                  onClick={() => {
                    handleReviewRequest(rejectReasonModal, "REJECTED", rejectReason);
                    setRejectReason("");
                  }}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-lg"
                >
                  Confirm Rejection
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- ADMIN DEPT MODAL --- */}
      {showDeptModal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl rounded-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50 uppercase tracking-wide">Configure Department</h2>
              <button onClick={() => setShowDeptModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>

            <form onSubmit={handleCreateDept} className="p-6 space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Department Name</label>
                <input 
                  type="text"
                  value={deptName}
                  onChange={(e) => setDeptName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs outline-none"
                  placeholder="e.g. Sales Division"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Department Code</label>
                <input 
                  type="text"
                  value={deptCode}
                  onChange={(e) => setDeptCode(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs outline-none"
                  placeholder="e.g. SLS"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Budget Limit (USD)</label>
                <input 
                  type="number"
                  value={deptBudget}
                  onChange={(e) => setDeptBudget(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs outline-none"
                  placeholder="e.g. 50000"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Assign Manager</label>
                <select 
                  value={deptManagerId} 
                  onChange={(e) => setDeptManagerId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs outline-none"
                >
                  <option value="">Select Manager</option>
                  {adminUsers.filter(u => u.role === "MANAGER").map(u => (
                    <option key={u.id} value={u.id}>{u.full_name}</option>
                  ))}
                </select>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
                <button 
                  type="button" 
                  onClick={() => setShowDeptModal(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 text-xs font-semibold rounded-lg text-slate-700"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="px-4 py-2 bg-primary hover:bg-primary/95 text-primary-foreground text-xs font-semibold rounded-lg"
                >
                  Create Department
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
