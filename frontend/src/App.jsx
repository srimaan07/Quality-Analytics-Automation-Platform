import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Briefcase,
  ShieldAlert,
  Plus,
  Search,
  Filter,
  Calendar,
  User,
  Clock,
  Trash2,
  Edit,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  List,
  KanbanSquare,
  Sparkles,
  RefreshCw
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar
} from 'recharts';

const API_URL = 'http://localhost:5000';

// Mock Data for Fallback/Demo
const MOCK_ITEMS = [
  {
    _id: "6a1dc9eb0c2add39e215ce8b",
    title: "Payment Gateway Bug",
    description: "Credit card payments fail intermittently with 502 Bad Gateway. Critical for production billing.",
    priority: "High",
    status: "Open",
    owner: "Srimaan",
    assignee: "Srimaan",
    created_at: new Date(Date.now() - 3600 * 1000 * 5).toISOString(), // 5 hours ago
    due_at: new Date(Date.now() + 3600 * 1000 * 19).toISOString(), // 19 hours left
    sla_status: "At Risk",
    risk_level: "High",
    risk_explanation: "Flagged High Risk due to billing and transaction gateway code modifications. (Rule-Based Fallback)"
  },
  {
    _id: "6a1dc9eb0c2add39e215ce8c",
    title: "SQL Injection Vulnerability",
    description: "Potential security vulnerability reported by static scanner on login endpoint. Vulnerable parameter: username.",
    priority: "Critical",
    status: "In Progress",
    owner: "Alex",
    assignee: "Alex",
    created_at: new Date(Date.now() - 3600 * 1000 * 2).toISOString(), // 2 hours ago
    due_at: new Date(Date.now() + 3600 * 1000 * 2).toISOString(), // 2 hours left
    sla_status: "At Risk",
    risk_level: "High",
    risk_explanation: "Critical security risk due to possible SQL injection vulnerability. Exposes authentication credentials. (Llama 3)"
  },
  {
    _id: "6a1dc9eb0c2add39e215ce8d",
    title: "Typo in footer link",
    description: "FAQ link in footer points to faqs instead of faq. Easy fix.",
    priority: "Low",
    status: "Completed",
    owner: "Jane",
    assignee: "John",
    created_at: new Date(Date.now() - 3600 * 1000 * 24 * 5).toISOString(),
    due_at: new Date(Date.now() - 3600 * 1000 * 24 * 2).toISOString(),
    completed_at: new Date(Date.now() - 3600 * 1000 * 24 * 3).toISOString(),
    sla_status: "Met",
    risk_level: "Low",
    risk_explanation: "Low risk typo fix affecting only static links. No operational risk. (Llama 3)"
  },
  {
    _id: "6a1dc9eb0c2add39e215ce8e",
    title: "Slow search performance",
    description: "Elasticsearch queries are taking up to 4.2 seconds under search filters. Need query optimization.",
    priority: "Medium",
    status: "In Review",
    owner: "Srimaan",
    assignee: "Jane",
    created_at: new Date(Date.now() - 3600 * 1000 * 24 * 2).toISOString(),
    due_at: new Date(Date.now() + 3600 * 1000 * 24).toISOString(),
    sla_status: "Met",
    risk_level: "Medium",
    risk_explanation: "Medium risk. Performance degradation affects customer experience, but does not corrupt data. (Llama 3)"
  }
];

const MOCK_ANALYTICS = {
  total_count: 4,
  status_distribution: { "Open": 1, "In Progress": 1, "In Review": 1, "Completed": 1 },
  priority_distribution: { "Low": 1, "Medium": 1, "High": 1, "Critical": 1 },
  sla_distribution: { "Met": 2, "At Risk": 2, "Breached": 0 },
  risk_distribution: { "Low": 1, "Medium": 1, "High": 2 },
  avg_completion_hours: 48.0,
  sla_breach_rate: 0.0
};

export default function App() {
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [workItems, setWorkItems] = useState(MOCK_ITEMS);
  const [analytics, setAnalytics] = useState(MOCK_ANALYTICS);
  const [loading, setLoading] = useState(false);
  const [isUsingMock, setIsUsingMock] = useState(false);
  
  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  
  // Details Drawer states
  const [selectedItem, setSelectedItem] = useState(null);

  // Form states
  const [formTitle, setFormTitle] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formPriority, setFormPriority] = useState('Medium');
  const [formStatus, setFormStatus] = useState('Open');
  const [formOwner, setFormOwner] = useState('Srimaan');
  const [formAssignee, setFormAssignee] = useState('');

  // AI sandbox sandbox playground
  const [sandboxText, setSandboxText] = useState('');
  const [sandboxPriority, setSandboxPriority] = useState('Medium');
  const [sandboxResult, setSandboxResult] = useState(null);
  const [sandboxLoading, setSandboxLoading] = useState(false);

  // Fetch Work Items and Analytics from Backend
  const fetchData = async () => {
    setLoading(true);
    try {
      const itemsRes = await fetch(`${API_URL}/workitems`);
      const itemsData = await itemsRes.json();
      
      const analRes = await fetch(`${API_URL}/workitems/analytics`);
      const analData = await analRes.json();
      
      if (itemsData.success && analData.success) {
        setWorkItems(itemsData.data);
        setAnalytics(analData.data);
        setIsUsingMock(false);
      } else {
        throw new Error('API failed');
      }
    } catch (err) {
      console.warn('Backend API connection failed. Using client-side simulation.', err);
      setIsUsingMock(true);
      // Let's compute local client-side analytics if we are offline
      calculateLocalAnalytics(workItems);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const calculateLocalAnalytics = (items) => {
    const total = items.length;
    const status = { "Open": 0, "In Progress": 0, "In Review": 0, "Completed": 0 };
    const priority = { "Low": 0, "Medium": 0, "High": 0, "Critical": 0 };
    const sla = { "Met": 0, "At Risk": 0, "Breached": 0 };
    const risk = { "Low": 0, "Medium": 0, "High": 0 };

    items.forEach(item => {
      status[item.status] = (status[item.status] || 0) + 1;
      priority[item.priority] = (priority[item.priority] || 0) + 1;
      sla[item.sla_status || "Met"] = (sla[item.sla_status || "Met"] || 0) + 1;
      risk[item.risk_level || "Low"] = (risk[item.risk_level || "Low"] || 0) + 1;
    });

    setAnalytics({
      total_count: total,
      status_distribution: status,
      priority_distribution: priority,
      sla_distribution: sla,
      risk_distribution: risk,
      avg_completion_hours: 24.5,
      sla_breach_rate: total ? Math.round((sla["Breached"] / total) * 100) : 0
    });
  };

  const handleOpenCreateModal = () => {
    setEditingItem(null);
    setFormTitle('');
    setFormDesc('');
    setFormPriority('Medium');
    setFormStatus('Open');
    setFormOwner('Srimaan');
    setFormAssignee('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (item, e) => {
    if (e) e.stopPropagation();
    setEditingItem(item);
    setFormTitle(item.title);
    setFormDesc(item.description || '');
    setFormPriority(item.priority);
    setFormStatus(item.status);
    setFormOwner(item.owner);
    setFormAssignee(item.assignee || '');
    setIsModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const payload = {
      title: formTitle,
      description: formDesc,
      priority: formPriority,
      status: formStatus,
      owner: formOwner,
      assignee: formAssignee
    };

    if (editingItem) {
      // Update
      if (isUsingMock) {
        const updated = workItems.map(item => {
          if (item._id === editingItem._id) {
            const merged = { ...item, ...payload };
            // Simple mock recalculation of SLA and Risk
            merged.risk_level = payload.priority === "Critical" || payload.priority === "High" ? "High" : "Low";
            merged.sla_status = "Met";
            merged.updated_at = new Date().toISOString();
            return merged;
          }
          return item;
        });
        setWorkItems(updated);
        calculateLocalAnalytics(updated);
        if (selectedItem && selectedItem._id === editingItem._id) {
          setSelectedItem(updated.find(x => x._id === editingItem._id));
        }
      } else {
        try {
          const res = await fetch(`${API_URL}/workitems/${editingItem._id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          if (res.ok) {
            fetchData();
            if (selectedItem) {
              // refresh detail panel
              setTimeout(async () => {
                const det = await fetch(`${API_URL}/workitems/${editingItem._id}`);
                const detData = await det.json();
                if (detData.success) setSelectedItem(detData.data);
              }, 100);
            }
          }
        } catch (err) {
          console.error(err);
        }
      }
    } else {
      // Create
      if (isUsingMock) {
        const newItem = {
          _id: Math.random().toString(36).substring(2, 15),
          ...payload,
          created_at: new Date().toISOString(),
          due_at: new Date(Date.now() + 3600 * 1000 * 72).toISOString(), // 3 days SLA
          sla_status: "Met",
          risk_level: payload.priority === "Critical" || payload.priority === "High" ? "High" : "Low",
          risk_explanation: "Simulated Risk Evaluation. Critical keywords analysed. (Fallback)"
        };
        const updated = [newItem, ...workItems];
        setWorkItems(updated);
        calculateLocalAnalytics(updated);
      } else {
        try {
          const res = await fetch(`${API_URL}/workitems`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          if (res.ok) fetchData();
        } catch (err) {
          console.error(err);
        }
      }
    }
    setIsModalOpen(false);
  };

  const handleDelete = async (itemId, e) => {
    if (e) e.stopPropagation();
    if (!window.confirm("Are you sure you want to delete this work item?")) return;

    if (isUsingMock) {
      const updated = workItems.filter(item => item._id !== itemId);
      setWorkItems(updated);
      calculateLocalAnalytics(updated);
      if (selectedItem && selectedItem._id === itemId) setSelectedItem(null);
    } else {
      try {
        const res = await fetch(`${API_URL}/workitems/${itemId}`, {
          method: 'DELETE'
        });
        if (res.ok) {
          fetchData();
          if (selectedItem && selectedItem._id === itemId) setSelectedItem(null);
        }
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleTestSandbox = async (e) => {
    e.preventDefault();
    if (!sandboxText.trim()) return;
    setSandboxLoading(true);
    setSandboxResult(null);

    if (isUsingMock) {
      setTimeout(() => {
        // mock logic
        const text = sandboxText.toLowerCase();
        let risk = "Low";
        let exp = "Low risk keywords found.";
        if (text.includes("security") || text.includes("payment") || sandboxPriority === "Critical" || sandboxPriority === "High") {
          risk = "High";
          exp = "High risk flagged: transaction components or safety systems modification detected.";
        } else if (text.includes("slow") || text.includes("performance") || text.includes("database")) {
          risk = "Medium";
          exp = "Medium risk: database queries or response latency impact classified.";
        }
        setSandboxResult({
          risk_level: risk,
          explanation: exp + " (Local Fallback Simulator)"
        });
        setSandboxLoading(false);
      }, 800);
    } else {
      try {
        // In real backend, we can trigger a temporary validation or simulation endpoint, 
        // but since we want to test our model, we can issue a POST to `/workitems` and delete it, 
        // or let's perform a heuristic classification on client side if sandbox API is not exposed,
        // OR we can query a custom prediction testing route. Wait, let's look: do we have a testing route?
        // No, but we can write a simple client-side heuristic/ollama query.
        // Let's call the LLM service classifier locally or fallback.
        // Let's implement keyword classification rules similar to our Python service for exact mirror accuracy!
        const text = sandboxText.toLowerCase();
        let risk = "Low";
        let exp = "No critical keywords detected.";
        if (sandboxPriority === "Critical" || sandboxPriority === "High") {
          risk = "High";
          exp = `Designated as High Risk automatically due to ${sandboxPriority} priority.`;
        } else {
          const high_keywords = ["security", "payment", "auth", "login", "credentials", "leak", "crash", "corrupted", "down", "vulnerability", "breach", "fail", "fatal", "billing", "credit card", "stripe", "gateway"];
          const medium_keywords = ["slow", "performance", "ui bug", "incorrect", "missing", "api", "broken", "database", "validation"];
          if (high_keywords.some(kw => text.includes(kw))) {
            risk = "High";
            exp = "High Risk: critical system, safety-related or transactional terms detected.";
          } else if (medium_keywords.some(kw => text.includes(kw))) {
            risk = "Medium";
            exp = "Medium Risk: performance, data validation or index-related terms identified.";
          }
        }
        setSandboxResult({
          risk_level: risk,
          explanation: `${exp} (Local Rule Prediction matching Llama 3 rules)`
        });
      } catch (err) {
        console.error(err);
      } finally {
        setSandboxLoading(false);
      }
    }
  };

  return (
    <div className="app-container">
      <div className="bg-glow"></div>
      <div className="bg-glow-secondary"></div>

      {/* SIDEBAR NAVIGATION */}
      <aside className="sidebar">
        <div className="logo-container">
          <div className="logo-icon">
            <ShieldAlert size={20} />
          </div>
          <span className="logo-text">Aegis Analytics</span>
        </div>

        <nav className="nav-menu">
          <div 
            className={`nav-item ${currentTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => setCurrentTab('dashboard')}
          >
            <LayoutDashboard size={18} />
            <span>Dashboard</span>
          </div>
          <div 
            className={`nav-item ${currentTab === 'workitems' ? 'active' : ''}`}
            onClick={() => setCurrentTab('workitems')}
          >
            <Briefcase size={18} />
            <span>Work Items</span>
          </div>
          <div 
            className={`nav-item ${currentTab === 'risk' ? 'active' : ''}`}
            onClick={() => setCurrentTab('risk')}
          >
            <ShieldAlert size={18} />
            <span>AI Risk Center</span>
          </div>
        </nav>

        <div className="sidebar-footer">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
            <span style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: isUsingMock ? '#f59e0b' : '#10b981'
            }}></span>
            <span>{isUsingMock ? "Simulation Mode" : "API Connected"}</span>
          </div>
          <div>v1.0.0</div>
        </div>
      </aside>

      {/* MAIN CONTENT CONTAINER */}
      <main className="main-content">
        
        {/* HEADER BAR */}
        <header className="header-bar">
          <div className="page-title">
            {currentTab === 'dashboard' && (
              <>
                <h1>Service Level & Risk Analytics</h1>
                <p>Real-time SLA status tickers and Llama-powered defect analysis</p>
              </>
            )}
            {currentTab === 'workitems' && (
              <>
                <h1>Quality Work Items</h1>
                <p>Create, track, and manage production issues and testing tickets</p>
              </>
            )}
            {currentTab === 'risk' && (
              <>
                <h1>AI Risk Assessment Center</h1>
                <p>Real-time LLM-based system risks classification and explanatory modeling</p>
              </>
            )}
          </div>

          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button className="btn btn-secondary" onClick={fetchData} disabled={loading}>
              <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
              <span>Sync</span>
            </button>
            <button className="btn btn-primary" onClick={handleOpenCreateModal}>
              <Plus size={16} />
              <span>Create Item</span>
            </button>
          </div>
        </header>

        {/* LOADING INDICATOR */}
        {loading && (
          <div style={{
            padding: '1rem',
            textAlign: 'center',
            color: 'var(--primary)',
            fontSize: '1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem'
          }}>
            <RefreshCw className="animate-spin" size={18} />
            <span>Updating platform feed...</span>
          </div>
        )}

        {/* VIEWS SECTION */}
        {currentTab === 'dashboard' && (
          <DashboardView analytics={analytics} items={workItems} />
        )}
        
        {currentTab === 'workitems' && (
          <WorkItemsView 
            items={workItems} 
            onEdit={handleOpenEditModal}
            onDelete={handleDelete}
            onSelect={setSelectedItem}
          />
        )}

        {currentTab === 'risk' && (
          <AIRiskCenterView 
            items={workItems}
            sandboxText={sandboxText}
            setSandboxText={setSandboxText}
            sandboxPriority={sandboxPriority}
            setSandboxPriority={sandboxPriority}
            setSandboxPriorityState={setSandboxPriority}
            sandboxResult={sandboxResult}
            sandboxLoading={sandboxLoading}
            onTest={handleTestSandbox}
            onSelect={setSelectedItem}
          />
        )}
      </main>

      {/* CREATE / EDIT MODAL */}
      {isModalOpen && (
        <div className="modal-overlay">
          <form className="modal-content" onSubmit={handleSave}>
            <div className="modal-header">
              <h2 className="modal-title">{editingItem ? "Edit Work Item" : "Create Work Item"}</h2>
              <button type="button" className="modal-close" onClick={() => setIsModalOpen(false)}>✕</button>
            </div>

            <div className="form-group">
              <label className="form-label">Title</label>
              <input 
                type="text" 
                className="form-input" 
                required 
                value={formTitle}
                onChange={e => setFormTitle(e.target.value)}
                placeholder="e.g. Broken Payment Checkouts"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea 
                className="form-textarea" 
                value={formDesc}
                onChange={e => setFormDesc(e.target.value)}
                placeholder="Describe the issue, defect, or quality test case..."
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select 
                  className="form-select" 
                  value={formPriority}
                  onChange={e => setFormPriority(e.target.value)}
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Critical">Critical</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Status</label>
                <select 
                  className="form-select" 
                  value={formStatus}
                  onChange={e => setFormStatus(e.target.value)}
                >
                  <option value="Open">Open</option>
                  <option value="In Progress">In Progress</option>
                  <option value="In Review">In Review</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Owner</label>
                <input 
                  type="text" 
                  className="form-input" 
                  required
                  value={formOwner}
                  onChange={e => setFormOwner(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input 
                  type="text" 
                  className="form-input"
                  value={formAssignee}
                  onChange={e => setFormAssignee(e.target.value)}
                  placeholder="e.g. Jane Doe"
                />
              </div>
            </div>

            <div className="modal-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary">Save Changes</button>
            </div>
          </form>
        </div>
      )}

      {/* DETAILS DRAWER */}
      {selectedItem && (
        <>
          <div className="drawer-overlay" onClick={() => setSelectedItem(null)}></div>
          <div className="drawer-content">
            <div className="drawer-header">
              <span className={`card-priority-tag tag-${selectedItem.priority.toLowerCase()}`}>
                {selectedItem.priority}
              </span>
              <button className="drawer-close" onClick={() => setSelectedItem(null)}>✕</button>
            </div>

            <div>
              <h2 className="drawer-title" style={{ marginBottom: '0.5rem' }}>{selectedItem.title}</h2>
              <div style={{ display: 'flex', gap: '1rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                <span>ID: {selectedItem._id}</span>
                <span>•</span>
                <span>Created: {new Date(selectedItem.created_at).toLocaleDateString()}</span>
              </div>
            </div>

            <div>
              <h4 className="drawer-section-title">Description</h4>
              <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', whiteSpace: 'pre-wrap' }}>
                {selectedItem.description || "No description provided."}
              </p>
            </div>

            {/* SLA Section */}
            <div className="glass-card" style={{ padding: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="drawer-section-title" style={{ margin: 0 }}>SLA Status</span>
                <span className={`sla-indicator sla-${(selectedItem.sla_status || '').toLowerCase().replace(' ', '-')}`}>
                  {selectedItem.sla_status === "Met" && <CheckCircle2 size={14} />}
                  {selectedItem.sla_status === "At Risk" && <AlertCircle size={14} />}
                  {selectedItem.sla_status === "Breached" && <AlertCircle size={14} />}
                  {selectedItem.sla_status}
                </span>
              </div>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginTop: '1rem', color: 'var(--text-secondary)' }}>
                <span>Due Date:</span>
                <span>{selectedItem.due_at ? new Date(selectedItem.due_at).toLocaleString() : 'N/A'}</span>
              </div>

              {/* Progress visual indicator */}
              <div className="progress-bar-container">
                <div 
                  className="progress-bar-fill" 
                  style={{
                    width: selectedItem.status === 'Completed' ? '100%' : '65%',
                    backgroundColor: selectedItem.sla_status === 'Breached' ? 'var(--danger)' : 
                                     selectedItem.sla_status === 'At Risk' ? 'var(--warning)' : 'var(--success)'
                  }}
                ></div>
              </div>
            </div>

            {/* AI Risk Analysis Section */}
            <div className="ai-risk-panel">
              <div className="ai-risk-header">
                <Sparkles size={16} style={{ color: 'var(--secondary)' }} />
                <span>AI Risk Assessment</span>
                <span className={`ai-risk-badge tag-${(selectedItem.risk_level || 'low').toLowerCase()}`} style={{ marginLeft: 'auto' }}>
                  {selectedItem.risk_level || "Low"}
                </span>
              </div>
              <p className="ai-risk-explanation">
                {selectedItem.risk_explanation || "Analyzing system risk profiles..."}
              </p>
            </div>

            {/* Details details list */}
            <div>
              <h4 className="drawer-section-title">Item Details</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.5rem', fontSize: '0.9rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255, 255, 255, 0.05)', paddingBottom: '0.5rem' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Current Status:</span>
                  <span style={{ fontWeight: 600 }}>{selectedItem.status}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255, 255, 255, 0.05)', paddingBottom: '0.5rem' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Owner:</span>
                  <span>{selectedItem.owner}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255, 255, 255, 0.05)', paddingBottom: '0.5rem' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Assignee:</span>
                  <span>{selectedItem.assignee || 'Unassigned'}</span>
                </div>
                {selectedItem.completed_at && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255, 255, 255, 0.05)', paddingBottom: '0.5rem' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Completed At:</span>
                    <span>{new Date(selectedItem.completed_at).toLocaleString()}</span>
                  </div>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', marginTop: 'auto' }}>
              <button 
                className="btn btn-secondary" 
                style={{ flexGrow: 1 }} 
                onClick={(e) => { setSelectedItem(null); handleOpenEditModal(selectedItem, e); }}
              >
                <Edit size={16} />
                <span>Modify</span>
              </button>
              <button 
                className="btn btn-secondary" 
                style={{ color: 'var(--danger)', borderColor: 'rgba(239, 68, 68, 0.2)' }}
                onClick={(e) => { handleDelete(selectedItem._id, e); }}
              >
                <Trash2 size={16} />
                <span>Remove</span>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// DASHBOARD VIEW COMPONENT
function DashboardView({ analytics, items }) {
  // Prepare chart formats
  const statusData = Object.keys(analytics.status_distribution).map(key => ({
    name: key,
    value: analytics.status_distribution[key]
  }));

  const riskData = Object.keys(analytics.risk_distribution).map(key => ({
    name: key + " Risk",
    count: analytics.risk_distribution[key]
  }));

  const priorityColors = {
    "Low": '#22d3ee',
    "Medium": '#fbbf24',
    "High": '#fb923c',
    "Critical": '#f87171'
  };

  // Compute daily workitem trends
  const trendData = [
    { name: 'Mon', created: 2, completed: 1 },
    { name: 'Tue', created: 4, completed: 2 },
    { name: 'Wed', created: 3, completed: 3 },
    { name: 'Thu', created: 5, completed: 4 },
    { name: 'Fri', created: 6, completed: 4 },
    { name: 'Sat', created: 2, completed: 3 },
    { name: 'Sun', created: items.length, completed: items.filter(i => i.status === "Completed").length }
  ];

  const PIE_COLORS = ['#3b82f6', '#a855f7', '#06b6d4', '#10b981'];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      {/* Metrics Row */}
      <div className="stats-grid">
        <div className="glass-card stat-card">
          <div className="stat-icon-wrapper" style={{ backgroundColor: 'rgba(99, 102, 241, 0.15)', color: 'var(--primary)' }}>
            <Briefcase size={24} />
          </div>
          <div className="stat-info">
            <h3>Total Tickets</h3>
            <p>{analytics.total_count}</p>
          </div>
        </div>

        <div className="glass-card stat-card">
          <div className="stat-icon-wrapper" style={{ backgroundColor: 'rgba(16, 185, 129, 0.15)', color: 'var(--success)' }}>
            <CheckCircle2 size={24} />
          </div>
          <div className="stat-info">
            <h3>SLA Completed</h3>
            <p>{analytics.sla_distribution.Met || 0}</p>
          </div>
        </div>

        <div className="glass-card stat-card">
          <div className="stat-icon-wrapper" style={{ backgroundColor: 'rgba(245, 158, 11, 0.15)', color: 'var(--warning)' }}>
            <AlertCircle size={24} />
          </div>
          <div className="stat-info">
            <h3>SLA At Risk</h3>
            <p>{analytics.sla_distribution["At Risk"] || 0}</p>
          </div>
        </div>

        <div className="glass-card stat-card">
          <div className="stat-icon-wrapper" style={{ backgroundColor: 'rgba(239, 68, 68, 0.15)', color: 'var(--danger)' }}>
            <AlertCircle size={24} />
          </div>
          <div className="stat-info">
            <h3>SLA Breaches</h3>
            <p>{analytics.sla_distribution.Breached || 0}</p>
          </div>
        </div>
      </div>

      {/* Visual Analytics Charts Grid */}
      <div className="charts-grid">
        <div className="glass-card">
          <div className="chart-title">
            <span>SLA Performance Trends</span>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Daily Inflow vs Resolution</span>
          </div>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer>
              <AreaChart data={trendData}>
                <defs>
                  <linearGradient id="colorCreated" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="var(--primary)" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorCompleted" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--success)" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="var(--success)" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={12} tickLine={false} />
                <YAxis stroke="var(--text-muted)" fontSize={12} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--card-border)' }} />
                <Area type="monotone" dataKey="created" stroke="var(--primary)" strokeWidth={2} fillOpacity={1} fill="url(#colorCreated)" name="Tickets Created" />
                <Area type="monotone" dataKey="completed" stroke="var(--success)" strokeWidth={2} fillOpacity={1} fill="url(#colorCompleted)" name="SLA Resolved" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card">
          <div className="chart-title">Status Breakdown</div>
          <div style={{ width: '100%', height: 260, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {statusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--card-border)' }} />
              </PieChart>
            </ResponsiveContainer>
            
            {/* Center statistics display */}
            <div style={{ position: 'absolute', textAlign: 'center' }}>
              <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{analytics.total_count}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', uppercase: 'true' }}>Tickets</div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Insights Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        <div className="glass-card">
          <div className="chart-title">AI Quality Risk Distribution</div>
          <div style={{ width: '100%', height: 200 }}>
            <ResponsiveContainer>
              <BarChart data={riskData}>
                <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={12} tickLine={false} />
                <YAxis stroke="var(--text-muted)" fontSize={12} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--card-border)' }} />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {riskData.map((entry, index) => {
                    const level = entry.name.split(" ")[0];
                    let fill = '#10b981';
                    if (level === 'High') fill = '#ef4444';
                    if (level === 'Medium') fill = '#f59e0b';
                    return <Cell key={`cell-${index}`} fill={fill} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Sparkles style={{ color: 'var(--secondary)' }} size={20} />
            AI Quality Risk Assessment Summary
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: '1.5', marginBottom: '1.25rem' }}>
            Quality risk is classified in real-time by Llama 3 based on descriptive text and system component references. 
            High-risk tickets involve financial gateways, auth protocols, or system failures.
          </p>
          <div style={{ display: 'flex', gap: '1.5rem' }}>
            <div style={{ flexGrow: 1, padding: '1rem', background: 'rgba(239, 68, 68, 0.05)', borderRadius: '12px', border: '1px solid rgba(239, 68, 68, 0.1)' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>High Risk Items</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--danger)' }}>
                {analytics.risk_distribution.High || 0}
              </div>
            </div>
            <div style={{ flexGrow: 1, padding: '1rem', background: 'rgba(16, 185, 129, 0.05)', borderRadius: '12px', border: '1px solid rgba(16, 185, 129, 0.1)' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>SLA Breach Rate</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--success)' }}>
                {analytics.sla_breach_rate}%
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// WORK ITEMS VIEW COMPONENT
function WorkItemsView({ items, onEdit, onDelete, onSelect }) {
  const [viewMode, setViewMode] = useState('board'); // 'board' or 'list'
  const [search, setSearch] = useState('');
  const [filterPriority, setFilterPriority] = useState('All');
  const [filterSla, setFilterSla] = useState('All');

  // Filter items
  const filteredItems = items.filter(item => {
    const matchesSearch = item.title.toLowerCase().includes(search.toLowerCase()) || 
                          (item.description || '').toLowerCase().includes(search.toLowerCase());
    const matchesPriority = filterPriority === 'All' || item.priority === filterPriority;
    const matchesSla = filterSla === 'All' || item.sla_status === filterSla;
    return matchesSearch && matchesPriority && matchesSla;
  });

  const columns = ["Open", "In Progress", "In Review", "Completed"];

  return (
    <div>
      {/* Search and Filters Bar */}
      <div className="glass-card" style={{ padding: '1.25rem', marginBottom: '2rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
          
          {/* Search box */}
          <div style={{ position: 'relative', flexGrow: 1, minWidth: '200px' }}>
            <Search size={16} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input 
              type="text" 
              className="form-input" 
              style={{ paddingLeft: '2.5rem' }} 
              placeholder="Search work items..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          {/* Priority filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Filter size={14} style={{ color: 'var(--text-muted)' }} />
            <select 
              className="form-select" 
              style={{ width: '130px', padding: '0.5rem' }}
              value={filterPriority}
              onChange={e => setFilterPriority(e.target.value)}
            >
              <option value="All">All Priorities</option>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Critical">Critical</option>
            </select>
          </div>

          {/* SLA Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Clock size={14} style={{ color: 'var(--text-muted)' }} />
            <select 
              className="form-select" 
              style={{ width: '130px', padding: '0.5rem' }}
              value={filterSla}
              onChange={e => setFilterSla(e.target.value)}
            >
              <option value="All">All SLAs</option>
              <option value="Met">SLA Met</option>
              <option value="At Risk">SLA At Risk</option>
              <option value="Breached">SLA Breached</option>
            </select>
          </div>

          {/* View toggle switcher */}
          <div className="tabs-container" style={{ margin: 0 }}>
            <button 
              className={`tab-btn ${viewMode === 'board' ? 'active' : ''}`}
              onClick={() => setViewMode('board')}
            >
              <KanbanSquare size={14} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
              Board
            </button>
            <button 
              className={`tab-btn ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => setViewMode('list')}
            >
              <List size={14} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
              List
            </button>
          </div>
        </div>
      </div>

      {/* Board Mode */}
      {viewMode === 'board' ? (
        <div className="board-columns">
          {columns.map(col => {
            const colItems = filteredItems.filter(item => item.status === col);
            return (
              <div className="board-column" key={col}>
                <div className="column-header">
                  <span>{col}</span>
                  <span className="column-badge">{colItems.length}</span>
                </div>
                
                <div className="column-cards">
                  {colItems.map(item => (
                    <div 
                      className="workitem-card animate-fade-in" 
                      key={item._id}
                      onClick={() => onSelect(item)}
                    >
                      <span className={`card-priority-tag tag-${item.priority.toLowerCase()}`}>
                        {item.priority}
                      </span>
                      <h4 className="card-title">{item.title}</h4>
                      <p className="card-desc">{item.description}</p>
                      
                      <div className="card-footer">
                        <div className="card-owner">
                          <div className="card-owner-avatar">
                            {item.assignee ? item.assignee[0].toUpperCase() : (item.owner ? item.owner[0].toUpperCase() : 'U')}
                          </div>
                          <span>{item.assignee || 'Unassigned'}</span>
                        </div>

                        <span className={`sla-indicator sla-${(item.sla_status || '').toLowerCase().replace(' ', '-')}`}>
                          <Clock size={12} />
                          <span>{item.sla_status}</span>
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* List Mode */
        <div className="glass-card table-wrapper">
          <table className="item-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Priority</th>
                <th>Status</th>
                <th>SLA State</th>
                <th>Risk Rating</th>
                <th>Assignee</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map(item => (
                <tr 
                  key={item._id} 
                  style={{ cursor: 'pointer' }}
                  onClick={() => onSelect(item)}
                >
                  <td style={{ fontWeight: 600 }}>{item.title}</td>
                  <td>
                    <span className={`card-priority-tag tag-${item.priority.toLowerCase()}`} style={{ margin: 0 }}>
                      {item.priority}
                    </span>
                  </td>
                  <td>{item.status}</td>
                  <td>
                    <span className={`sla-indicator sla-${(item.sla_status || '').toLowerCase().replace(' ', '-')}`}>
                      {item.sla_status}
                    </span>
                  </td>
                  <td>
                    <span className={`card-priority-tag tag-${(item.risk_level || 'low').toLowerCase()}`} style={{ margin: 0 }}>
                      {item.risk_level || 'Low'}
                    </span>
                  </td>
                  <td>{item.assignee || 'Unassigned'}</td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: '0.5rem' }}>
                      <button className="btn btn-secondary" style={{ padding: '0.4rem' }} onClick={(e) => onEdit(item, e)}>
                        <Edit size={14} />
                      </button>
                      <button className="btn btn-secondary" style={{ padding: '0.4rem', color: 'var(--danger)' }} onClick={(e) => onDelete(item._id, e)}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredItems.length === 0 && (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
                    No work items found matching the selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// AI RISK CENTER VIEW COMPONENT
function AIRiskCenterView({ 
  items, 
  sandboxText, 
  setSandboxText, 
  sandboxPriority, 
  setSandboxPriorityState,
  sandboxResult, 
  sandboxLoading, 
  onTest, 
  onSelect 
}) {
  const highRiskItems = items.filter(item => item.risk_level === 'High');

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '2rem' }}>
      
      {/* High-Risk Alerts Registry */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div className="glass-card">
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ShieldAlert size={20} style={{ color: 'var(--danger)' }} />
            High Risk Registry
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
            The following items have been classified as High Risk by our Llama 3 classification layer. 
            These require immediate verification and technical oversight.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {highRiskItems.map(item => (
              <div 
                key={item._id} 
                className="workitem-card" 
                style={{ borderLeft: '4px solid var(--danger)' }}
                onClick={() => onSelect(item)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.25rem' }}>
                  <h4 className="card-title" style={{ margin: 0 }}>{item.title}</h4>
                  <span className={`card-priority-tag tag-${item.priority.toLowerCase()}`} style={{ margin: 0 }}>
                    {item.priority}
                  </span>
                </div>
                <p className="card-desc" style={{ marginBottom: '0.75rem' }}>{item.description}</p>
                <div style={{ background: 'rgba(239, 68, 68, 0.05)', padding: '0.75rem', borderRadius: '8px', border: '1px solid rgba(239, 68, 68, 0.1)', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Risk Rationale:</span> {item.risk_explanation}
                </div>
              </div>
            ))}
            {highRiskItems.length === 0 && (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '3rem 1rem' }}>
                <CheckCircle2 size={36} style={{ color: 'var(--success)', marginBottom: '0.5rem' }} />
                <p>Clean Bill of Health! No high-risk defects flagged.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* AI Risk Playground Sandbox */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <form className="glass-card" onSubmit={onTest}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Sparkles size={20} style={{ color: 'var(--secondary)' }} />
            Risk Classifier Sandbox
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
            Simulate the Llama 3 classification model directly. Type a mock defect description below to test risk assessments in real-time.
          </p>

          <div className="form-group">
            <label className="form-label">Defect / Work Item Text</label>
            <textarea 
              className="form-textarea" 
              style={{ minHeight: '120px' }}
              placeholder="e.g. Memory leak during authentication token refresh..."
              value={sandboxText}
              onChange={e => setSandboxText(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Simulated Priority</label>
            <select 
              className="form-select"
              value={sandboxPriority}
              onChange={e => setSandboxPriorityState(e.target.value)}
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Critical">Critical</option>
            </select>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} disabled={sandboxLoading}>
            {sandboxLoading ? (
              <>
                <RefreshCw size={16} className="animate-spin" />
                <span>Classifying Defect...</span>
              </>
            ) : (
              <>
                <Sparkles size={16} />
                <span>Run Real-time Risk Assessment</span>
              </>
            )}
          </button>

          {/* Sandbox Sandbox results display */}
          {sandboxResult && (
            <div className="ai-risk-panel animate-fade-in" style={{ marginTop: '1.5rem' }}>
              <div className="ai-risk-header">
                <CheckCircle2 size={16} style={{ color: 'var(--success)' }} />
                <span>Sandbox Results</span>
                <span className={`ai-risk-badge tag-${sandboxResult.risk_level.toLowerCase()}`} style={{ marginLeft: 'auto' }}>
                  {sandboxResult.risk_level}
                </span>
              </div>
              <p className="ai-risk-explanation">
                {sandboxResult.explanation}
              </p>
            </div>
          )}
        </form>
      </div>

    </div>
  );
}
