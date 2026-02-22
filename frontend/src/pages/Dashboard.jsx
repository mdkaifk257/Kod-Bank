import React, { useState, useEffect } from 'react';
import api from '../api';
import { useNavigate } from 'react-router-dom';
import AIAssistant from '../components/AIAssistant';

const Dashboard = () => {
    const [balance, setBalance] = useState(null);
    const [profile, setProfile] = useState(null);
    const [transactions, setTransactions] = useState([]);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [activeTab, setActiveTab] = useState('overview');

    // Transfer form
    const [recipientUsername, setRecipientUsername] = useState('');
    const [transferAmount, setTransferAmount] = useState('');

    // Deposit form
    const [depositAmount, setDepositAmount] = useState('');

    // Withdraw form
    const [withdrawAmount, setWithdrawAmount] = useState('');

    // Filters for History
    const [filterType, setFilterType] = useState('');
    const [minAmount, setMinAmount] = useState('');
    const [maxAmount, setMaxAmount] = useState('');

    // Profile Edit
    const [isEditingProfile, setIsEditingProfile] = useState(false);
    const [editEmail, setEditEmail] = useState('');
    const [editMobile, setEditMobile] = useState('');

    // Password Change
    const [isChangingPassword, setIsChangingPassword] = useState(false);
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        fetchProfile();
        fetchBalance();
    }, []);

    useEffect(() => {
        fetchTransactions();
    }, [activeTab, filterType, minAmount, maxAmount]);

    const clearMessages = () => {
        setError('');
        setSuccess('');
    };

    const fetchProfile = async () => {
        try {
            const res = await api.get('/profile');
            setProfile(res.data);
        } catch (err) {
            if (err.response && err.response.status === 401) navigate('/login');
        }
    };

    const fetchBalance = async () => {
        try {
            const res = await api.get('/balance');
            setBalance(res.data.balance);
        } catch (err) {
            if (err.response && err.response.status === 401) navigate('/login');
        }
    };

    const fetchTransactions = async () => {
        try {
            const params = {};
            if (filterType) params.type = filterType;
            if (minAmount) params.minAmount = minAmount;
            if (maxAmount) params.maxAmount = maxAmount;

            const res = await api.get('/transactions', { params });
            setTransactions(res.data.transactions);
        } catch (err) {
            console.error('Failed to fetch transactions');
        }
    };

    const handleUpdateProfile = async (e) => {
        e.preventDefault();
        clearMessages();
        setLoading(true);
        try {
            const res = await api.put('/profile', { email: editEmail, mobile: editMobile });
            setProfile(res.data.user);
            setSuccess(res.data.message);
            setIsEditingProfile(false);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to update profile');
        } finally {
            setLoading(false);
        }
    };

    const handleChangePassword = async (e) => {
        e.preventDefault();
        clearMessages();
        if (newPassword !== confirmPassword) {
            return setError('Passwords do not match');
        }
        setLoading(true);
        try {
            const res = await api.post('/change-password', { currentPassword, newPassword });
            setSuccess(res.data.message);
            setIsChangingPassword(false);
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to change password');
        } finally {
            setLoading(false);
        }
    };

    const handleTransfer = async (e) => {
        e.preventDefault();
        clearMessages();
        setLoading(true);
        try {
            const res = await api.post('/transfer', { recipientUsername, amount: transferAmount });
            setSuccess(res.data.message);
            setBalance(res.data.balance);
            setRecipientUsername('');
            setTransferAmount('');
            fetchTransactions();
        } catch (err) {
            setError(err.response?.data?.error || 'Transfer failed');
        } finally {
            setLoading(false);
        }
    };

    const handleDeposit = async (e) => {
        e.preventDefault();
        clearMessages();
        setLoading(true);
        try {
            const res = await api.post('/deposit', { amount: depositAmount });
            setSuccess(res.data.message);
            setBalance(res.data.balance);
            setDepositAmount('');
            fetchTransactions();
        } catch (err) {
            setError(err.response?.data?.error || 'Deposit failed');
        } finally {
            setLoading(false);
        }
    };

    const handleWithdraw = async (e) => {
        e.preventDefault();
        clearMessages();
        setLoading(true);
        try {
            const res = await api.post('/withdraw', { amount: withdrawAmount });
            setSuccess(res.data.message);
            setBalance(res.data.balance);
            setWithdrawAmount('');
            fetchTransactions();
        } catch (err) {
            setError(err.response?.data?.error || 'Withdrawal failed');
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = async () => {
        try {
            await api.post('/logout');
        } catch (err) {
            // Ignore errors
        }
        document.cookie = 'token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
        navigate('/login');
    };

    const getTransactionIcon = (type) => {
        switch (type) {
            case 'deposit': return '📥';
            case 'withdrawal': return '📤';
            case 'transfer_out': return '➡️';
            case 'transfer_in': return '⬅️';
            default: return '💰';
        }
    };

    const getTransactionColor = (type) => {
        switch (type) {
            case 'deposit':
            case 'transfer_in':
                return 'text-green-600';
            case 'withdrawal':
            case 'transfer_out':
                return 'text-red-600';
            default:
                return 'text-gray-600';
        }
    };

    const getAmountPrefix = (type) => {
        return (type === 'deposit' || type === 'transfer_in') ? '+' : '-';
    };

    const tabs = [
        { id: 'overview', label: '🏠 Overview' },
        { id: 'transfer', label: '💸 Transfer' },
        { id: 'deposit', label: '📥 Deposit' },
        { id: 'withdraw', label: '📤 Withdraw' },
        { id: 'history', label: '📋 History' },
        { id: 'profile', label: '👤 Profile' },
    ];

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Navbar */}
            <nav className="bg-gradient-to-r from-indigo-700 to-purple-700 shadow-lg">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between h-16">
                        <div className="flex items-center">
                            <h1 className="text-xl font-bold text-white tracking-wide">🏦 KodBank</h1>
                        </div>
                        <div className="flex items-center space-x-4">
                            {profile && (
                                <span className="text-indigo-100 text-sm hidden sm:block">
                                    Welcome, <strong>{profile.username}</strong>
                                </span>
                            )}
                            <div className="hidden sm:flex items-center space-x-1.5 bg-white/10 rounded-lg px-3 py-1.5 text-xs text-indigo-100 font-medium">
                                <span className="relative flex h-2 w-2">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                                </span>
                                <span>AI Assistant ↘</span>
                            </div>
                            <button
                                onClick={handleLogout}
                                className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-lg text-sm font-medium transition-all"
                            >
                                Logout
                            </button>
                        </div>
                    </div>
                </div>
            </nav>

            {/* Balance Banner */}
            <div className="bg-gradient-to-r from-indigo-600 to-purple-600 pb-8 pt-6">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <p className="text-indigo-100 text-sm mb-1">Available Balance</p>
                    <p className="text-4xl font-bold text-white">
                        ₹{balance !== null ? balance.toLocaleString('en-IN') : '---'}
                    </p>
                </div>
            </div>

            {/* Tab Navigation */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-4">
                <div className="bg-white rounded-xl shadow-md overflow-hidden">
                    <div className="flex overflow-x-auto border-b border-gray-200">
                        {tabs.map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => { setActiveTab(tab.id); clearMessages(); }}
                                className={`flex-shrink-0 px-5 py-4 text-sm font-medium transition-all whitespace-nowrap ${activeTab === tab.id
                                    ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50/50'
                                    : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                                    }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    <div className="p-6">
                        {/* Global Messages */}
                        {error && (
                            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                                <p className="text-red-700 text-sm font-medium">❌ {error}</p>
                            </div>
                        )}
                        {success && (
                            <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg">
                                <p className="text-green-700 text-sm font-medium">✅ {success}</p>
                            </div>
                        )}

                        {/* OVERVIEW TAB */}
                        {activeTab === 'overview' && (
                            <div>
                                <h2 className="text-lg font-semibold text-gray-800 mb-4">Quick Actions</h2>
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
                                    {[
                                        { id: 'transfer', icon: '💸', label: 'Transfer', color: 'from-blue-500 to-blue-600' },
                                        { id: 'deposit', icon: '📥', label: 'Deposit', color: 'from-green-500 to-green-600' },
                                        { id: 'withdraw', icon: '📤', label: 'Withdraw', color: 'from-orange-500 to-orange-600' },
                                        { id: 'history', icon: '📋', label: 'History', color: 'from-purple-500 to-purple-600' },
                                    ].map((action) => (
                                        <button
                                            key={action.id}
                                            onClick={() => setActiveTab(action.id)}
                                            className={`bg-gradient-to-br ${action.color} text-white rounded-xl p-5 text-center hover:shadow-lg transition-all transform hover:-translate-y-1`}
                                        >
                                            <div className="text-3xl mb-2">{action.icon}</div>
                                            <div className="font-medium text-sm">{action.label}</div>
                                        </button>
                                    ))}
                                    {/* AI Assistant Card */}
                                    <button
                                        onClick={() => document.querySelector('[title="AI Assistant"]')?.click()}
                                        className="rounded-xl p-5 text-center hover:shadow-xl transition-all transform hover:-translate-y-1 relative overflow-hidden"
                                        style={{ background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 50%, #0ea5e9 100%)' }}
                                    >
                                        <div className="absolute inset-0 opacity-20"
                                            style={{ backgroundImage: 'radial-gradient(circle at 70% 30%, white 0%, transparent 60%)' }}
                                        />
                                        <div className="text-3xl mb-2 relative">🤖</div>
                                        <div className="font-medium text-sm text-white relative">AI Assistant</div>
                                        <div className="text-[10px] text-indigo-200 mt-0.5 relative">DeepSeek Powered</div>
                                    </button>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                                    <div className="bg-gray-50 rounded-xl p-6 border border-gray-100">
                                        <h3 className="text-sm font-semibold text-gray-500 mb-4 uppercase tracking-wider">Balance Trend</h3>
                                        {transactions.length > 0 ? (
                                            <div className="h-32 flex items-end space-x-1">
                                                {/* Simple SVG Line Chart */}
                                                <svg className="w-full h-full" viewBox="0 0 200 60">
                                                    <path
                                                        d={`M 0 60 ${transactions.slice(0, 10).reverse().map((txn, i) => {
                                                            const count = transactions.slice(0, 10).length;
                                                            const x = (i / (count - 1 || 1)) * 200;
                                                            // Mocking a trend for visual effect
                                                            const y = 30 + (txn.type === 'deposit' || txn.type === 'transfer_in' ? -10 : 10);
                                                            return `L ${x} ${y}`;
                                                        }).join(' ')} L 200 60 Z`}
                                                        fill="url(#gradient-overview)"
                                                        stroke="none"
                                                    />
                                                    <path
                                                        d={`M 0 30 ${transactions.slice(0, 10).reverse().map((txn, i) => {
                                                            const count = transactions.slice(0, 10).length;
                                                            const x = (i / (count - 1 || 1)) * 200;
                                                            const y = 30 + (txn.type === 'deposit' || txn.type === 'transfer_in' ? -10 : 10);
                                                            return `L ${x} ${y}`;
                                                        }).join(' ')}`}
                                                        fill="none"
                                                        stroke="#6366f1"
                                                        strokeWidth="2"
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                    />
                                                    <defs>
                                                        <linearGradient id="gradient-overview" x1="0" x2="0" y1="0" y2="1">
                                                            <stop offset="0%" stopColor="#6366f1" stopOpacity="0.2" />
                                                            <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
                                                        </linearGradient>
                                                    </defs>
                                                </svg>
                                            </div>
                                        ) : (
                                            <div className="h-32 flex items-center justify-center text-gray-300 text-sm italic">
                                                Not enough data for trend
                                            </div>
                                        )}
                                    </div>
                                    <div className="bg-gray-50 rounded-xl p-6 border border-gray-100 flex flex-col justify-center">
                                        <h3 className="text-sm font-semibold text-gray-500 mb-4 uppercase tracking-wider">Quick Summary</h3>
                                        <div className="flex justify-between items-center mb-2">
                                            <span className="text-xs text-gray-400">Monthly Inflow</span>
                                            <span className="text-sm font-bold text-green-600">₹{transactions.filter(t => t.type === 'deposit' || t.type === 'transfer_in').reduce((acc, t) => acc + t.amount, 0).toLocaleString('en-IN')}</span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-xs text-gray-400">Monthly Outflow</span>
                                            <span className="text-sm font-bold text-red-600">₹{transactions.filter(t => t.type === 'withdrawal' || t.type === 'transfer_out').reduce((acc, t) => acc + t.amount, 0).toLocaleString('en-IN')}</span>
                                        </div>
                                    </div>
                                </div>

                                <h2 className="text-lg font-semibold text-gray-800 mb-3">Recent Transactions</h2>
                                {transactions.length === 0 ? (
                                    <p className="text-gray-400 text-center py-8">No transactions yet. Start banking!</p>
                                ) : (
                                    <div className="space-y-2">
                                        {transactions.slice(0, 5).map((txn) => (
                                            <div key={txn.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                                                <div className="flex items-center space-x-3">
                                                    <span className="text-xl">{getTransactionIcon(txn.type)}</span>
                                                    <div>
                                                        <p className="text-sm font-medium text-gray-800">{txn.description}</p>
                                                        <p className="text-xs text-gray-400">{new Date(txn.created_at).toLocaleString('en-IN')}</p>
                                                    </div>
                                                </div>
                                                <span className={`font-bold ${getTransactionColor(txn.type)}`}>
                                                    {getAmountPrefix(txn.type)}₹{txn.amount.toLocaleString('en-IN')}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* TRANSFER TAB */}
                        {activeTab === 'transfer' && (
                            <div className="max-w-md mx-auto">
                                <h2 className="text-lg font-semibold text-gray-800 mb-1">Transfer Money</h2>
                                <p className="text-sm text-gray-500 mb-6">Send money to another KodBank user</p>
                                <form onSubmit={handleTransfer} className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Recipient Username</label>
                                        <input
                                            type="text"
                                            value={recipientUsername}
                                            onChange={(e) => setRecipientUsername(e.target.value)}
                                            placeholder="Enter recipient's username"
                                            required
                                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Amount (₹)</label>
                                        <input
                                            type="number"
                                            value={transferAmount}
                                            onChange={(e) => setTransferAmount(e.target.value)}
                                            placeholder="Enter amount"
                                            min="1"
                                            required
                                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                                        />
                                    </div>
                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white py-3 rounded-lg font-medium hover:from-blue-700 hover:to-blue-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 transition-all"
                                    >
                                        {loading ? 'Processing...' : '💸 Send Money'}
                                    </button>
                                </form>
                            </div>
                        )}

                        {/* DEPOSIT TAB */}
                        {activeTab === 'deposit' && (
                            <div className="max-w-md mx-auto">
                                <h2 className="text-lg font-semibold text-gray-800 mb-1">Deposit Money</h2>
                                <p className="text-sm text-gray-500 mb-6">Add funds to your account</p>
                                <form onSubmit={handleDeposit} className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Amount (₹)</label>
                                        <input
                                            type="number"
                                            value={depositAmount}
                                            onChange={(e) => setDepositAmount(e.target.value)}
                                            placeholder="Enter amount (max ₹1,00,000)"
                                            min="1"
                                            max="100000"
                                            required
                                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                                        />
                                    </div>
                                    {/* Quick amount buttons */}
                                    <div className="grid grid-cols-4 gap-2">
                                        {[500, 1000, 5000, 10000].map((amt) => (
                                            <button
                                                key={amt}
                                                type="button"
                                                onClick={() => setDepositAmount(String(amt))}
                                                className="py-2 text-sm bg-green-50 text-green-700 rounded-lg hover:bg-green-100 border border-green-200 font-medium transition-colors"
                                            >
                                                ₹{amt.toLocaleString('en-IN')}
                                            </button>
                                        ))}
                                    </div>
                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className="w-full bg-gradient-to-r from-green-600 to-green-700 text-white py-3 rounded-lg font-medium hover:from-green-700 hover:to-green-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 transition-all"
                                    >
                                        {loading ? 'Processing...' : '📥 Deposit'}
                                    </button>
                                </form>
                            </div>
                        )}

                        {/* WITHDRAW TAB */}
                        {activeTab === 'withdraw' && (
                            <div className="max-w-md mx-auto">
                                <h2 className="text-lg font-semibold text-gray-800 mb-1">Withdraw Money</h2>
                                <p className="text-sm text-gray-500 mb-6">Withdraw funds from your account</p>
                                <form onSubmit={handleWithdraw} className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Amount (₹)</label>
                                        <input
                                            type="number"
                                            value={withdrawAmount}
                                            onChange={(e) => setWithdrawAmount(e.target.value)}
                                            placeholder="Enter amount"
                                            min="1"
                                            required
                                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all"
                                        />
                                    </div>
                                    {/* Quick amount buttons */}
                                    <div className="grid grid-cols-4 gap-2">
                                        {[500, 1000, 2000, 5000].map((amt) => (
                                            <button
                                                key={amt}
                                                type="button"
                                                onClick={() => setWithdrawAmount(String(amt))}
                                                className="py-2 text-sm bg-orange-50 text-orange-700 rounded-lg hover:bg-orange-100 border border-orange-200 font-medium transition-colors"
                                            >
                                                ₹{amt.toLocaleString('en-IN')}
                                            </button>
                                        ))}
                                    </div>
                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className="w-full bg-gradient-to-r from-orange-600 to-orange-700 text-white py-3 rounded-lg font-medium hover:from-orange-700 hover:to-orange-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 disabled:opacity-50 transition-all"
                                    >
                                        {loading ? 'Processing...' : '📤 Withdraw'}
                                    </button>
                                </form>
                            </div>
                        )}

                        {/* HISTORY TAB */}
                        {activeTab === 'history' && (
                            <div>
                                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                                    <h2 className="text-lg font-semibold text-gray-800">Transaction History</h2>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <select
                                            value={filterType}
                                            onChange={(e) => setFilterType(e.target.value)}
                                            className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                        >
                                            <option value="">All Types</option>
                                            <option value="deposit">Deposits</option>
                                            <option value="withdrawal">Withdrawals</option>
                                            <option value="transfer_in">Received</option>
                                            <option value="transfer_out">Sent</option>
                                        </select>
                                        <input
                                            type="number"
                                            placeholder="Min ₹"
                                            value={minAmount}
                                            onChange={(e) => setMinAmount(e.target.value)}
                                            className="w-24 px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                        />
                                        <input
                                            type="number"
                                            placeholder="Max ₹"
                                            value={maxAmount}
                                            onChange={(e) => setMaxAmount(e.target.value)}
                                            className="w-24 px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                        />
                                        <button
                                            onClick={() => { setFilterType(''); setMinAmount(''); setMaxAmount(''); }}
                                            className="bg-gray-100 hover:bg-gray-200 text-gray-600 px-3 py-1.5 rounded-lg text-sm font-medium transition-all"
                                        >
                                            Clear
                                        </button>
                                    </div>
                                </div>
                                {transactions.length === 0 ? (
                                    <div className="text-center py-12">
                                        <p className="text-5xl mb-3">📋</p>
                                        <p className="text-gray-400">No transactions yet</p>
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        {transactions.map((txn) => (
                                            <div key={txn.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                                                <div className="flex items-center space-x-3">
                                                    <span className="text-2xl">{getTransactionIcon(txn.type)}</span>
                                                    <div>
                                                        <p className="text-sm font-medium text-gray-800">{txn.description}</p>
                                                        <p className="text-xs text-gray-400 mt-0.5">
                                                            {new Date(txn.created_at).toLocaleString('en-IN', {
                                                                dateStyle: 'medium',
                                                                timeStyle: 'short'
                                                            })}
                                                        </p>
                                                    </div>
                                                </div>
                                                <span className={`font-bold text-lg ${getTransactionColor(txn.type)}`}>
                                                    {getAmountPrefix(txn.type)}₹{txn.amount.toLocaleString('en-IN')}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* PROFILE TAB */}
                        {activeTab === 'profile' && (
                            <div className="max-w-md mx-auto">
                                <h2 className="text-lg font-semibold text-gray-800 mb-6 font-bold">Account Management</h2>
                                {profile ? (
                                    <div className="space-y-6">
                                        <div className="text-center mb-6">
                                            <div className="w-20 h-20 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full mx-auto flex items-center justify-center text-3xl text-white font-bold shadow-inner">
                                                {profile.username.charAt(0).toUpperCase()}
                                            </div>
                                            <h3 className="mt-3 text-xl font-bold text-gray-800">{profile.username}</h3>
                                            <p className="text-xs text-gray-400 mt-1 uppercase tracking-widest">Premium Member</p>
                                        </div>

                                        {!isEditingProfile && !isChangingPassword && (
                                            <div className="space-y-4">
                                                <div className="bg-gray-50 rounded-xl p-5 space-y-3 border border-gray-100">
                                                    {[
                                                        { label: 'Account ID', value: `#${String(profile.id).padStart(6, '0')}` },
                                                        { label: 'Username', value: profile.username },
                                                        { label: 'Email', value: profile.email || 'Not provided' },
                                                        { label: 'Mobile', value: profile.mobile || 'Not provided' },
                                                        { label: 'Balance', value: `₹${profile.balance.toLocaleString('en-IN')}` },
                                                    ].map((item, i) => (
                                                        <div key={i} className="flex justify-between items-center py-2.5 border-b border-gray-200 last:border-0">
                                                            <span className="text-sm text-gray-500">{item.label}</span>
                                                            <span className="text-sm font-semibold text-gray-800">{item.value}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                                <div className="grid grid-cols-2 gap-4 mt-2">
                                                    <button
                                                        onClick={() => {
                                                            setEditEmail(profile.email || '');
                                                            setEditMobile(profile.mobile || '');
                                                            setIsEditingProfile(true);
                                                            setIsChangingPassword(false);
                                                            clearMessages();
                                                        }}
                                                        className="py-2.5 text-sm bg-indigo-50 text-indigo-700 rounded-lg hover:bg-indigo-100 font-bold transition-all border border-indigo-200"
                                                    >
                                                        Edit Profile
                                                    </button>
                                                    <button
                                                        onClick={() => {
                                                            setIsChangingPassword(true);
                                                            setIsEditingProfile(false);
                                                            clearMessages();
                                                        }}
                                                        className="py-2.5 text-sm bg-gray-50 text-gray-700 rounded-lg hover:bg-gray-100 font-bold transition-all border border-gray-200"
                                                    >
                                                        Change Password
                                                    </button>
                                                </div>
                                            </div>
                                        )}

                                        {isEditingProfile && (
                                            <div className="bg-white p-2">
                                                <h4 className="text-sm font-bold text-gray-700 mb-4 flex items-center">
                                                    <span className="mr-2">✏️</span> Update Details
                                                </h4>
                                                <form onSubmit={handleUpdateProfile} className="space-y-4">
                                                    <div>
                                                        <label className="block text-xs font-bold text-gray-500 mb-1 uppercase tracking-tight">Email Address</label>
                                                        <input
                                                            type="email"
                                                            value={editEmail}
                                                            onChange={(e) => setEditEmail(e.target.value)}
                                                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                                            placeholder="your@email.com"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-xs font-bold text-gray-500 mb-1 uppercase tracking-tight">Mobile Number</label>
                                                        <input
                                                            type="text"
                                                            value={editMobile}
                                                            onChange={(e) => setEditMobile(e.target.value)}
                                                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                                            placeholder="10-digit number"
                                                        />
                                                    </div>
                                                    <div className="flex space-x-3 pt-2">
                                                        <button
                                                            type="submit"
                                                            className="flex-1 bg-indigo-600 text-white py-3 rounded-lg font-bold hover:bg-indigo-700 transition-all shadow-md"
                                                        >
                                                            Save Changes
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setIsEditingProfile(false)}
                                                            className="flex-1 bg-gray-100 text-gray-600 py-3 rounded-lg font-bold hover:bg-gray-200 transition-all border border-gray-200"
                                                        >
                                                            Cancel
                                                        </button>
                                                    </div>
                                                </form>
                                            </div>
                                        )}

                                        {isChangingPassword && (
                                            <div className="bg-white p-2">
                                                <h4 className="text-sm font-bold text-gray-700 mb-4 flex items-center">
                                                    <span className="mr-2">🔒</span> Change Security Password
                                                </h4>
                                                <form onSubmit={handleChangePassword} className="space-y-4">
                                                    <div>
                                                        <label className="block text-xs font-bold text-gray-500 mb-1 uppercase tracking-tight">Current Password</label>
                                                        <input
                                                            type="password"
                                                            value={currentPassword}
                                                            onChange={(e) => setCurrentPassword(e.target.value)}
                                                            required
                                                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-xs font-bold text-gray-500 mb-1 uppercase tracking-tight">New Password</label>
                                                        <input
                                                            type="password"
                                                            value={newPassword}
                                                            onChange={(e) => setNewPassword(e.target.value)}
                                                            required
                                                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-xs font-bold text-gray-500 mb-1 uppercase tracking-tight">Confirm New Password</label>
                                                        <input
                                                            type="password"
                                                            value={confirmPassword}
                                                            onChange={(e) => setConfirmPassword(e.target.value)}
                                                            required
                                                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                                        />
                                                    </div>
                                                    <div className="flex space-x-3 pt-2">
                                                        <button
                                                            type="submit"
                                                            className="flex-1 bg-indigo-600 text-white py-3 rounded-lg font-bold hover:bg-indigo-700 transition-all shadow-md"
                                                        >
                                                            Update Password
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setIsChangingPassword(false)}
                                                            className="flex-1 bg-gray-100 text-gray-600 py-3 rounded-lg font-bold hover:bg-gray-200 transition-all border border-gray-200"
                                                        >
                                                            Cancel
                                                        </button>
                                                    </div>
                                                </form>
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <div className="flex justify-center py-12">
                                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Footer */}
            <div className="text-center py-6 text-xs text-gray-400">
                KodBank © 2026 — Your Digital Banking Partner
            </div>

            {/* Floating AI Assistant Widget */}
            <AIAssistant />
        </div>
    );
};

export default Dashboard;
