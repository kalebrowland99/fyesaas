"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import {
    PlusIcon,
    MessageSquareIcon,
    SettingsIcon,
    MenuIcon,
    XIcon,
    TrashIcon,
    EditIcon,
    MoreHorizontalIcon,
    ChevronLeftIcon,
    ChevronRightIcon,
    PenTool,
    UserIcon,
    LogOutIcon,
} from "lucide-react";

interface Conversation {
    id: string;
    title: string;
    lastMessage: string;
    timestamp: Date;
    isActive?: boolean;
}

interface ChatSidebarProps {
    isCollapsed: boolean;
    onToggleCollapse: () => void;
    conversations: Conversation[];
    onNewChat: () => void;
    onSelectConversation: (id: string) => void;
    onDeleteConversation: (id: string) => void;
    onRenameConversation: (id: string, newTitle: string) => void;
    activeConversationId?: string;
    currentUser?: any;
    onSignOut?: () => void;
    onOpenAuth?: () => void;
}

export function ChatSidebar({
    isCollapsed,
    onToggleCollapse,
    conversations,
    onNewChat,
    onSelectConversation,
    onDeleteConversation,
    onRenameConversation,
    activeConversationId,
    currentUser,
    onSignOut,
    onOpenAuth,
}: ChatSidebarProps) {
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editTitle, setEditTitle] = useState("");
    const [hoveredId, setHoveredId] = useState<string | null>(null);
    const [isMobile, setIsMobile] = useState(false);
    const [isAnimating, setIsAnimating] = useState(false);
    const [openMenuId, setOpenMenuId] = useState<string | null>(null);

    useEffect(() => {
        const checkMobile = () => {
            setIsMobile(window.innerWidth < 768);
        };
        
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    // Close menu when clicking outside
    useEffect(() => {
        const handleClickOutside = () => {
            setOpenMenuId(null);
        };

        if (openMenuId) {
            document.addEventListener('click', handleClickOutside);
            return () => document.removeEventListener('click', handleClickOutside);
        }
    }, [openMenuId]);

    // Track animation state to prevent flash
    useEffect(() => {
        setIsAnimating(true);
        const timer = setTimeout(() => setIsAnimating(false), 300);
        return () => clearTimeout(timer);
    }, [isCollapsed]);

    const handleStartEdit = (conversation: Conversation) => {
        setEditingId(conversation.id);
        setEditTitle(conversation.title);
    };

    const handleSaveEdit = () => {
        if (editingId && editTitle.trim()) {
            onRenameConversation(editingId, editTitle.trim());
        }
        setEditingId(null);
        setEditTitle("");
    };

    const handleCancelEdit = () => {
        setEditingId(null);
        setEditTitle("");
    };

    const formatTimestamp = (date: Date) => {
        const now = new Date();
        const diff = now.getTime() - date.getTime();
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        
        if (days === 0) return "Today";
        if (days === 1) return "Yesterday";
        if (days < 7) return `${days} days ago`;
        return date.toLocaleDateString();
    };

    return (
        <>
            {/* Mobile Overlay */}
            <AnimatePresence>
                {!isCollapsed && isMobile && (
                    <motion.div
                        className="fixed inset-0 bg-black/50 z-40"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onToggleCollapse}
                    />
                )}
            </AnimatePresence>

            {/* Sidebar */}
            <div
                className={cn(
                    "h-screen bg-white/95 backdrop-blur-xl border-r border-gray-200 flex flex-col transition-none",
                    "fixed left-0 top-0 z-50 md:relative md:z-auto",
                    isCollapsed ? (isMobile ? "w-0" : "w-12") : "w-80"
                )}
                style={{
                    overflow: "hidden",
                    minWidth: isCollapsed ? (isMobile ? 0 : 48) : 320,
                    maxWidth: isCollapsed ? (isMobile ? 0 : 48) : 320,
                }}
            >
                {/* Header */}
                <div className={cn(
                    "flex items-center flex-shrink-0",
                    !isCollapsed && "border-b border-gray-200",
                    isCollapsed ? "px-2 py-3 justify-center" : "px-4 py-3 justify-between"
                )}>
                    {!isCollapsed && (
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center">
                                <MessageSquareIcon className="w-4 h-4 text-white" />
                            </div>
                            <span className="font-semibold text-gray-900">ChatMRR</span>
                        </div>
                    )}
                    
                    <button
                        onClick={onToggleCollapse}
                        className={cn(
                            "hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0",
                            isCollapsed ? "w-10 h-10 flex items-center justify-center" : "p-2"
                        )}
                        title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
                    >
                        {isCollapsed ? (
                            <ChevronRightIcon className="w-4 h-4 text-gray-600" />
                        ) : (
                            <ChevronLeftIcon className="w-4 h-4 text-gray-600" />
                        )}
                    </button>
                </div>

                {!isCollapsed && (
                    <div className="flex-1 flex flex-col min-h-0">
                            {/* New Chat Button */}
                            <div className="px-3 pt-3 pb-2 flex-shrink-0">
                                <button
                                    onClick={onNewChat}
                                    className="w-full flex items-center gap-3 px-3 py-2.5 bg-gray-900 hover:bg-gray-800 text-white rounded-lg transition-colors text-sm font-medium"
                                >
                                    <PenTool className="w-4 h-4" />
                                    <span>New Chat</span>
                                </button>
                            </div>

                            {/* Conversations List */}
                            <div className="flex-1 overflow-y-auto px-3 pb-3 min-h-0">
                                <div className="space-y-2">
                                    {conversations.map((conversation) => (
                                        <motion.div
                                            key={conversation.id}
                                            className={cn(
                                                "group relative px-3 py-2.5 rounded-lg cursor-pointer transition-all mb-1",
                                                activeConversationId === conversation.id
                                                    ? "bg-blue-50 border border-blue-200"
                                                    : "hover:bg-gray-50"
                                            )}
                                            onMouseEnter={() => setHoveredId(conversation.id)}
                                            onMouseLeave={() => setHoveredId(null)}
                                            onClick={() => onSelectConversation(conversation.id)}
                                            whileHover={{ scale: 1.01 }}
                                            whileTap={{ scale: 0.99 }}
                                        >
                                            <div className="flex items-start justify-between">
                                                <div className="flex-1 min-w-0">
                                                    {editingId === conversation.id ? (
                                                        <input
                                                            type="text"
                                                            value={editTitle}
                                                            onChange={(e) => setEditTitle(e.target.value)}
                                                            onBlur={handleSaveEdit}
                                                            onKeyDown={(e) => {
                                                                if (e.key === "Enter") handleSaveEdit();
                                                                if (e.key === "Escape") handleCancelEdit();
                                                            }}
                                                            className="w-full px-2 py-1 text-sm font-medium bg-white border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                            autoFocus
                                                            onClick={(e) => e.stopPropagation()}
                                                        />
                                                    ) : (
                                                        <h3 className="text-sm font-medium text-gray-900 truncate">
                                                            {conversation.title}
                                                        </h3>
                                                    )}
                                                    <p className="text-xs text-gray-500 truncate mt-1">
                                                        {conversation.lastMessage}
                                                    </p>
                                                    <p className="text-xs text-gray-400 mt-1">
                                                        {formatTimestamp(conversation.timestamp)}
                                                    </p>
                                                </div>

                                                {/* Action Menu */}
                                                {hoveredId === conversation.id && editingId !== conversation.id && (
                                                    <div className="relative ml-2">
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setOpenMenuId(openMenuId === conversation.id ? null : conversation.id);
                                                            }}
                                                            className="w-6 h-6 flex items-center justify-center hover:bg-gray-200 rounded text-gray-500 hover:text-gray-700"
                                                        >
                                                            <MoreHorizontalIcon className="w-3 h-3" />
                                                        </button>
                                                        
                                                        {/* Dropdown Menu */}
                                                        {openMenuId === conversation.id && (
                                                            <div className="absolute right-0 top-6 bg-white border border-gray-200 rounded-lg shadow-lg py-1 z-10 min-w-[120px]">
                                                                <button
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        handleStartEdit(conversation);
                                                                        setOpenMenuId(null);
                                                                    }}
                                                                    className="w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                                                                >
                                                                    <EditIcon className="w-3 h-3" />
                                                                    Rename
                                                                </button>
                                                                <button
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        onDeleteConversation(conversation.id);
                                                                        setOpenMenuId(null);
                                                                    }}
                                                                    className="w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                                                                >
                                                                    <TrashIcon className="w-3 h-3" />
                                                                    Delete
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </motion.div>
                                    ))}
                                </div>

                                {conversations.length === 0 && (
                                    <div className="text-center py-12 px-4">
                                        <MessageSquareIcon className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                                        <p className="text-sm text-gray-500 mb-1">No conversations yet</p>
                                        <p className="text-xs text-gray-400">Start a new chat to begin</p>
                                    </div>
                                )}
                            </div>

                        {/* Footer - User Profile */}
                        <div className="px-3 py-3 border-t border-gray-200 flex-shrink-0">
                            {currentUser ? (
                                <div className="space-y-2">
                                    {/* User Info */}
                                    <div className="flex items-center gap-3 px-3 py-2">
                                        {currentUser.photoURL ? (
                                            <img
                                                src={currentUser.photoURL}
                                                alt={currentUser.displayName || 'User'}
                                                className="w-8 h-8 rounded-full object-cover"
                                            />
                                        ) : (
                                            <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white text-sm font-medium">
                                                {(currentUser.displayName || currentUser.email || 'U').charAt(0).toUpperCase()}
                                            </div>
                                        )}
                                        <div className="flex-1 min-w-0">
                                            <div className="text-sm font-medium text-gray-900 truncate">
                                                {currentUser.displayName || 'User'}
                                            </div>
                                            <div className="text-xs text-gray-500 truncate">
                                                {currentUser.email}
                                            </div>
                                        </div>
                                    </div>
                                    
                                    {/* Settings & Sign Out */}
                                    <div className="space-y-1">
                                        <button className="w-full flex items-center gap-3 px-3 py-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-700">
                                            <SettingsIcon className="w-4 h-4" />
                                            <span className="text-sm">Settings</span>
                                        </button>
                                        <button 
                                            onClick={onSignOut}
                                            className="w-full flex items-center gap-3 px-3 py-2 hover:bg-red-50 rounded-lg transition-colors text-red-600"
                                        >
                                            <LogOutIcon className="w-4 h-4" />
                                            <span className="text-sm">Sign Out</span>
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <button 
                                    onClick={onOpenAuth}
                                    className="w-full flex items-center gap-3 px-3 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors text-white"
                                >
                                    <UserIcon className="w-4 h-4" />
                                    <span className="text-sm">Sign In</span>
                                </button>
                            )}
                        </div>
                    </div>
                )}

                {/* Collapsed State */}
                {isCollapsed && !isMobile && (
                    <div className="flex flex-col items-center py-3 gap-3 flex-1">
                        <button
                            onClick={onNewChat}
                            className="w-10 h-10 flex items-center justify-center hover:bg-gray-100 rounded-lg transition-colors"
                            title="New Chat"
                        >
                            <PenTool className="w-4 h-4 text-gray-600" />
                        </button>
                        
                        <div className="flex-1" />
                        
                        {/* User Profile - Collapsed */}
                        {currentUser && (
                            <div className="space-y-2">
                                <button
                                    className="w-10 h-10 flex items-center justify-center hover:bg-gray-100 rounded-lg transition-colors"
                                    title="Settings"
                                >
                                    <SettingsIcon className="w-4 h-4 text-gray-600" />
                                </button>
                                <button
                                    onClick={onSignOut}
                                    className="w-10 h-10 flex items-center justify-center hover:bg-red-50 rounded-lg transition-colors"
                                    title="Sign Out"
                                >
                                    <LogOutIcon className="w-4 h-4 text-red-600" />
                                </button>
                                <div className="w-10 h-10 flex items-center justify-center" title={currentUser.displayName || currentUser.email}>
                                    {currentUser.photoURL ? (
                                        <img
                                            src={currentUser.photoURL}
                                            alt={currentUser.displayName || 'User'}
                                            className="w-8 h-8 rounded-full object-cover"
                                        />
                                    ) : (
                                        <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white text-sm font-medium">
                                            {(currentUser.displayName || currentUser.email || 'U').charAt(0).toUpperCase()}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </>
    );
}
