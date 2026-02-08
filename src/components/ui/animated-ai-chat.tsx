"use client";

import { useEffect, useRef, useCallback, useTransition } from "react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import {
    ArrowDownIcon,
    SendIcon,
    XIcon,
    LoaderIcon,
    MenuIcon,
    CameraIcon,
    HomeIcon,
    SparklesIcon,
    FolderIcon,
    BookOpenIcon,
    SearchIcon,
    BellIcon,
    SettingsIcon,
    MoreHorizontalIcon,
    PlusIcon,
    TrendingUpIcon,
    ChevronLeftIcon,
    ChevronRightIcon,
    ChevronDownIcon,
    Music2Icon,
    ThumbsUpIcon,
    ThumbsDownIcon,
    Share2Icon,
    UserIcon,
    LogOutIcon,
    PaletteIcon,
    UsersIcon,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import * as React from "react"
import { useNavigate } from "react-router-dom";
import { getCurrentUser, onAuthStateChange, signOut } from "@/lib/firebase";
import { stripeFunctions, executeStripeFunction, formatStripeContextForAI } from "@/lib/openai-stripe";
import { generateAIResponse, isOpenAIConfigured, getMockAIResponse, type ChatMessage } from "@/lib/openai";
import StripePaymentDebug from "../debug/StripePaymentDebug";
import StripeApiKeySetup from "../stripe/StripeApiKeySetup";
import { AuthModal } from "../auth/AuthModal";

interface UseAutoResizeTextareaProps {
    minHeight: number;
    maxHeight?: number;
}

function useAutoResizeTextarea({
    minHeight,
    maxHeight,
}: UseAutoResizeTextareaProps) {
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const adjustHeight = useCallback(
        (reset?: boolean) => {
            const textarea = textareaRef.current;
            if (!textarea) return;

            if (reset) {
                textarea.style.height = `${minHeight}px`;
                return;
            }

            textarea.style.height = `${minHeight}px`;
            const newHeight = Math.max(
                minHeight,
                Math.min(
                    textarea.scrollHeight,
                    maxHeight ?? Number.POSITIVE_INFINITY
                )
            );

            textarea.style.height = `${newHeight}px`;
        },
        [minHeight, maxHeight]
    );

    useEffect(() => {
        const textarea = textareaRef.current;
        if (textarea) {
            textarea.style.height = `${minHeight}px`;
        }
    }, [minHeight]);

    useEffect(() => {
        const handleResize = () => adjustHeight();
        window.addEventListener("resize", handleResize);
        return () => window.removeEventListener("resize", handleResize);
    }, [adjustHeight]);

    return { textareaRef, adjustHeight };
}

interface WorkspaceItem {
    id: string;
    title: string;
    description: string;
    duration: string;
    thumbnail?: string;
    version?: string;
    isPreview?: boolean;
}

export function AnimatedAIChat() {
    const [value, setValue] = useState("");
    const [imageAttachments, setImageAttachments] = useState<File[]>([]);
    const [isDragOver, setIsDragOver] = useState(false);
    const { textareaRef, adjustHeight } = useAutoResizeTextarea({
        minHeight: 120,
        maxHeight: 300,
    });
    
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const chatContainerRef = useRef<HTMLDivElement>(null);
    const profileDropdownRef = useRef<HTMLDivElement>(null);
    
    // State
    const [stripeConnected, setStripeConnected] = useState(false);
    const [stripeAnalytics, setStripeAnalytics] = useState<any>(null);
    const [showApiKeySetup, setShowApiKeySetup] = useState(false);
    const [currentUser, setCurrentUser] = useState<any>(null);
    const [showAuthModal, setShowAuthModal] = useState(false);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [isGenerating, setIsGenerating] = useState(false);
    const [showProfileDropdown, setShowProfileDropdown] = useState(false);
    // Right sidebar defaults to 50% of screen width (as per design specs)
    const [rightSidebarWidth, setRightSidebarWidth] = useState(typeof window !== 'undefined' ? window.innerWidth * 0.5 : 600);
    const [isResizing, setIsResizing] = useState(false);
    const navigate = useNavigate();
    const [showAudio, setShowAudio] = useState(false);
    const [showLyrics, setShowLyrics] = useState(false);
    const [isInstrumental, setIsInstrumental] = useState(false);
    
    const [workspaceItems, setWorkspaceItems] = useState<WorkspaceItem[]>([
        {
            id: "1",
            title: "Hello, Tiny Hook",
            description: "Playful bedroom-pop bounce with a...",
            duration: "1:42",
            version: "v4.5-all",
            thumbnail: "https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=200&h=200&fit=crop"
        },
        {
            id: "2", 
            title: "Hello, Tiny Hook",
            description: "Playful bedroom-pop bounce with a...",
            duration: "1:06",
            version: "v4.5-all",
            thumbnail: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=200&h=200&fit=crop"
        },
        {
            id: "3",
            title: "He...",
            description: "Warm indie-pop...",
            duration: "1:00",
            version: "v5 Preview",
            isPreview: true,
            thumbnail: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=200&h=200&fit=crop"
        },
        {
            id: "4",
            title: "He...",
            description: "Warm indie-pop...",
            duration: "1:00",
            version: "v5 Preview",
            isPreview: true,
            thumbnail: "https://images.unsplash.com/photo-1514320291840-2e0a9bf2a9ae?w=200&h=200&fit=crop"
        },
        {
            id: "5",
            title: "I've been making over $5...",
            description: "pop, classic country",
            duration: "3:04",
            version: "v3.5",
            thumbnail: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop"
        },
        {
            id: "6",
            title: "I've been making over $5...",
            description: "pop, classic country",
            duration: "2:52",
            version: "v3.5",
            thumbnail: "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=200&h=200&fit=crop"
        },
        {
            id: "7",
            title: "I've been making over $5...",
            description: "girl country",
            duration: "2:38",
            version: "v3.5",
            thumbnail: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=200&h=200&fit=crop"
        },
        {
            id: "8",
            title: "I've been making over $5...",
            description: "girl country",
            duration: "1:00",
            version: "v3.5",
            thumbnail: "https://images.unsplash.com/photo-1415886541506-6efc5e4b1786?w=200&h=200&fit=crop"
        }
    ]);

    useEffect(() => {
        const unsubscribe = onAuthStateChange((user) => {
            setCurrentUser(user);
        });
        return () => unsubscribe();
    }, []);

    // Close profile dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target as Node)) {
                setShowProfileDropdown(false);
            }
        };

        if (showProfileDropdown) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [showProfileDropdown]);

    // Handle sidebar resizing
    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            if (!isResizing) return;
            
            const newWidth = window.innerWidth - e.clientX;
            // Constrain width between 320px and 70% of screen
            const minWidth = 320;
            const maxWidth = window.innerWidth * 0.7;
            const constrainedWidth = Math.min(Math.max(newWidth, minWidth), maxWidth);
            setRightSidebarWidth(constrainedWidth);
        };

        const handleMouseUp = () => {
            setIsResizing(false);
        };

        if (isResizing) {
            document.addEventListener('mousemove', handleMouseMove);
            document.addEventListener('mouseup', handleMouseUp);
            document.body.style.cursor = 'ew-resize';
            document.body.style.userSelect = 'none';
        }

        return () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
            document.body.style.cursor = '';
            document.body.style.userSelect = '';
        };
    }, [isResizing]);

    const handleSendMessage = async () => {
        if (!value.trim()) return;
        
        // Handle message generation here
        setIsGenerating(true);
        // Your existing message logic
                setIsGenerating(false);
    };

    const handleLogout = async () => {
        try {
            await signOut();
            navigate('/');
        } catch (error) {
            console.error('Error signing out:', error);
        }
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragOver(true);
    };

    const handleDragLeave = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragOver(false);
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragOver(false);
        const files = Array.from(e.dataTransfer.files).filter(file => 
            file.type.startsWith('image/')
        );
        if (files.length > 0) {
            setImageAttachments(prev => [...prev, ...files]);
        }
    };

    return (
        <div className="min-h-screen flex bg-[#0E0E0F] text-white relative overflow-hidden">
            {/* Left Sidebar */}
            <div className="w-60 bg-[#151518] flex flex-col relative z-10 h-screen" style={{ borderRight: '1px solid rgba(255,255,255,0.05)' }}>
                {/* Scrollable Content */}
                <div className="flex-1 overflow-y-auto overflow-x-hidden">
                    {/* Logo and Back - Aligned on grid */}
                    <div className="px-6 pt-8 pb-6 flex items-center gap-2">
                        <button className="text-[#A1A1AA] hover:text-white transition-colors w-9 h-9 flex items-center justify-center">
                            <ChevronLeftIcon className="w-4 h-4" />
                        </button>
                        <h1 className="ds-text-title">fye.ai</h1>
                    </div>

                    {/* User Profile */}
                    <div ref={profileDropdownRef} className="px-6 mb-8 relative">
                        <div 
                            className="flex items-center gap-3 cursor-pointer hover:bg-white/5 rounded-xl p-2 -m-2 transition-colors"
                            onClick={() => setShowProfileDropdown(!showProfileDropdown)}
                        >
                            <div className="relative">
                                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-400 to-pink-500 flex items-center justify-center">
                                    {currentUser?.photoURL ? (
                                        <img src={currentUser.photoURL} alt="User" className="w-10 h-10 rounded-full" />
                                    ) : (
                                        <span className="ds-text-meta text-white">
                                            {(currentUser?.displayName || 'I').charAt(0).toUpperCase()}
                                        </span>
                                    )}
                                </div>
                            </div>
                            <div className="flex-1">
                                <div className="ds-text-body text-white">irrepressiblearlet</div>
                                <div className="ds-text-meta">50 credits</div>
                            </div>
                            <ChevronDownIcon className={cn(
                                "w-4 h-4 text-[#A1A1AA] transition-transform",
                                showProfileDropdown && "rotate-180"
                            )} />
                </div>

                        {/* Profile Dropdown */}
                <AnimatePresence>
                            {showProfileDropdown && (
                        <motion.div
                                    initial={{ opacity: 0, y: -10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -10 }}
                                    transition={{ duration: 0.2 }}
                                    className="absolute top-full left-6 right-6 mt-2 bg-[#1C1C20] rounded-[14px] overflow-hidden z-50"
                                    style={{ 
                                        border: '1px solid rgba(255,255,255,0.05)',
                                        boxShadow: '0 0 0 1px rgba(255,255,255,0.04), 0 6px 20px rgba(0,0,0,0.4)'
                                    }}
                                >
                                    <button
                                        onClick={() => setShowProfileDropdown(false)}
                                        className="w-full px-4 py-3 flex items-center gap-2 hover:bg-white/5 transition-colors text-left"
                                    >
                                        <UserIcon className="w-4 h-4 text-[#A1A1AA]" />
                                        <span className="ds-text-body">Profile</span>
                                    </button>
                                    <button
                                        onClick={() => setShowProfileDropdown(false)}
                                        className="w-full px-4 py-3 flex items-center gap-2 hover:bg-white/5 transition-colors text-left"
                        >
                                        <SettingsIcon className="w-4 h-4 text-[#A1A1AA]" />
                                        <span className="ds-text-body">Account</span>
                                    </button>
                                    <button
                                        onClick={() => setShowProfileDropdown(false)}
                                        className="w-full px-4 py-3 flex items-center gap-2 hover:bg-white/5 transition-colors text-left"
                                    >
                                        <PaletteIcon className="w-4 h-4 text-[#A1A1AA]" />
                                        <span className="ds-text-body">Theme</span>
                                    </button>
                                    <div style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }} />
                                    <button
                                        onClick={handleLogout}
                                        className="w-full px-4 py-3 flex items-center gap-2 hover:bg-white/5 transition-colors text-left"
                                    >
                                        <LogOutIcon className="w-4 h-4 text-[#A1A1AA]" />
                                        <span className="ds-text-body">Sign Out</span>
                                    </button>
                        </motion.div>
                    )}
                </AnimatePresence>
                    </div>
                
                    {/* Navigation */}
                    <nav className="px-3 pb-4">
                        <NavItem icon={<HomeIcon className="w-[18px] h-[18px]" />} label="Home" />
                        <NavItem icon={<SparklesIcon className="w-[18px] h-[18px]" />} label="Create" active />
                        <NavItem icon={<Music2Icon className="w-[18px] h-[18px]" />} label="My Instrumentals" />
                        <NavItem icon={<UsersIcon className="w-[18px] h-[18px]" />} label="Community" />
                    </nav>
                </div>

                {/* Fixed Bottom Section - Always Visible */}
                <div className="flex-shrink-0 bg-[#151518]" style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                    {/* Go Pro Section */}
                    <div className="p-4 m-4 mb-4 mt-4 bg-gradient-to-br from-amber-600 to-orange-700 rounded-[14px]">
                        <div className="ds-text-body font-medium mb-1">Go Pro</div>
                        <div className="ds-text-meta text-white/90 mb-3">
                            Unlock new features, more song credits, better models, and more!
                        </div>
                        <button className="w-full h-9 bg-white/20 hover:bg-white/30 rounded-[10px] ds-text-section transition-colors">
                            Upgrade
                        </button>
                    </div>

                    {/* Bottom Nav */}
                    <div className="px-3 pb-4">
                        <NavItem icon={<SettingsIcon className="w-[18px] h-[18px]" />} label="Labs" />
                        <NavItem icon={<MoreHorizontalIcon className="w-[18px] h-[18px]" />} label="More" />
                    </div>
                </div>
            </div>

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col relative z-10">
                {/* Center Content - Integrated Workspace */}
                <div className="flex-1 flex flex-col overflow-y-auto bg-[#0E0E0F]">
                    <div className="w-full h-full px-8 py-8">
                        {/* Lyric Editor Panel */}
                        <div className="ds-card p-6 mb-8">
                            {/* Top Bar with Cover Art and Title */}
                            <div className="flex items-center gap-4 mb-6 pb-6" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                {/* Cover Art */}
                                <div className="w-20 h-20 overflow-hidden flex-shrink-0 bg-gradient-to-br from-purple-500 to-pink-500" style={{ borderRadius: '14px' }}>
                                    <img 
                                        src="https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=200&h=200&fit=crop" 
                                        alt="Song cover"
                                        className="w-full h-full object-cover"
                                    />
                                        </div>
                                
                                <div className="flex-1 min-w-0">
                                    <input
                                        type="text"
                                        placeholder="Deep Thought..."
                                        className="ds-text-title bg-transparent border-none outline-none placeholder:text-white/40 w-full"
                                        defaultValue="Deep Thought..."
                                    />
                                    <div className="ds-text-meta mt-1">Aug 5, 2025</div>
                                        </div>
                                
                                <div className="flex items-center gap-2">
                                    <button className="ds-button flex items-center gap-2">
                                        <span className="text-base">👁</span>
                                        Show Rhymes
                                    </button>
                                    <button className="ds-button flex items-center gap-2">
                                        <Music2Icon className="w-4 h-4" />
                                        2 Syllables
                                    </button>
                                </div>
                    </div>

                            {/* Lyric Writing Area */}
                            <div className="mb-6">
                                <textarea
                                ref={textareaRef}
                                value={value}
                                onChange={(e) => {
                                    setValue(e.target.value);
                                    adjustHeight();
                                }}
                                    placeholder="Yeah living life&#10;Friend stab me in the back like a knife&#10;change of life is what I need to do&#10;So true"
                                    className="w-full bg-[#0E0E0F] px-4 py-3 ds-text-body text-white/90 placeholder:text-white/20 focus:outline-none resize-none leading-relaxed min-h-[180px] font-mono transition-colors"
                                    style={{ 
                                        border: '1px solid rgba(255,255,255,0.05)',
                                        borderRadius: '8px'
                                    }}
                                    rows={7}
                            />
                        </div>

                            {/* Word Suggestions */}
                            <div className="flex items-center gap-2 overflow-x-auto scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent pb-1">
                                {['skew', 'through', 'guru', 'overview', 'retinue', 'new', 'renew', 'imbue', 'pursue'].map((word) => (
                                            <button 
                                        key={word}
                                        className="ds-button whitespace-nowrap"
                                            >
                                        {word}
                                            </button>
                                ))}
                            </div>
                        </div>

                        {/* Instrumental Player Panel */}
                        <div className="ds-card p-6">
                            <div className="flex items-center justify-between mb-6">
                                <div className="ds-text-section">Audio Track</div>
                                <div className="flex items-center gap-3">
                                    <button className="ds-text-meta text-white/40 hover:text-white/60 transition-colors">
                                        Hide Player
                                            </button>
                                    <button className="ds-text-meta text-white/40 hover:text-white/60 transition-colors">
                                        Remove
                                    </button>
                                            </div>
                            </div>

                            {/* Audio Player */}
                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-9 h-9 bg-white/5 flex items-center justify-center" style={{ borderRadius: '8px' }}>
                                    <Music2Icon className="w-4 h-4 text-white/50" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="ds-text-body text-white/90 truncate font-medium">Better Mornings.mp3</div>
                                    <div className="ds-text-meta">1:14 / 3:08</div>
                                </div>
                                <button className="w-9 h-9 bg-white/10 hover:bg-white/15 flex items-center justify-center transition-colors" style={{ borderRadius: '8px' }}>
                                    <div className="w-0 h-0 border-l-[7px] border-l-white border-y-[5px] border-y-transparent ml-0.5"></div>
                                </button>
                            </div>
                            
                            {/* Progress Bar */}
                            <div className="relative h-1 bg-white/5 rounded-full mb-6">
                                <div className="absolute left-0 top-0 h-full w-[40%] bg-gradient-to-r from-purple-500 to-pink-500 rounded-full"></div>
                            </div>

                            {/* Loop Controls */}
                            <div className="flex items-center gap-3">
                                <div>
                                    <div className="text-[10px] text-white/30 mb-2 uppercase tracking-wide font-medium">Start</div>
                                    <div className="ds-button">1:06</div>
                                </div>
                                <div>
                                    <div className="text-[10px] text-white/30 mb-2 uppercase tracking-wide font-medium">End</div>
                                    <div className="ds-button">1:16</div>
                                </div>
                                <div>
                                    <div className="text-[10px] text-white/30 mb-2 uppercase tracking-wide font-medium">Loop</div>
                                    <button className="ds-button-primary px-4">
                                        STOP LOOP
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Generate/Create Button - Removed since now integrated into writing flow */}
                    </div>
                </div>
            </div>

            {/* Right Sidebar - Workspace Items (50% of screen by default) */}
            <div 
                className="bg-[#0E0E0F] overflow-y-auto relative flex-shrink-0"
                style={{ 
                    width: `${rightSidebarWidth}px`,
                    borderLeft: '1px solid rgba(255,255,255,0.05)'
                }}
            >
                {/* Resize Handle */}
                <div
                    className="absolute left-0 top-0 bottom-0 w-1 hover:w-1.5 cursor-ew-resize group z-50"
                    onMouseDown={() => setIsResizing(true)}
                >
                    <div className="absolute inset-0 bg-white/0 group-hover:bg-white/10 transition-colors" />
                            </div>
                <div className="pt-6 pb-6 px-6 pl-10">
                    {/* Header */}
                    <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-2 flex-1">
                            <SearchIcon className="w-4 h-4 text-white/40" />
                            <input
                                type="text"
                                placeholder="Search"
                                className="bg-transparent border-none outline-none ds-text-body text-white placeholder:text-white/40 flex-1"
                            />
                        </div>
                        <div className="flex items-center gap-4">
                            <button className="ds-text-section text-white/60 hover:text-white transition-colors">
                                Filters (3)
                            </button>
                            <button className="ds-text-section text-white/60 hover:text-white transition-colors">
                                New
                            </button>
                    </div>
                    </div>

                    {/* Workspace Items - 8px spacing grid */}
                    <div className="space-y-8">
                        {workspaceItems.map((item) => (
                            <WorkspaceCard key={item.id} item={item} />
                        ))}
                    </div>
                </div>
            </div>

            {/* Modals */}
            <AnimatePresence>
            {showApiKeySetup && (
                <div 
                    className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
                    onClick={() => setShowApiKeySetup(false)}
                >
                    <div onClick={(e) => e.stopPropagation()}>
                        <StripeApiKeySetup
                            currentUser={currentUser}
                            onConnectionChange={(connected: boolean) => {
                                setStripeConnected(connected);
                                if (connected) {
                                    setShowApiKeySetup(false);
                                }
                            }}
                        />
                    </div>
                </div>
                )}
            </AnimatePresence>
            
            {showAuthModal && (
                <AuthModal
                    isOpen={showAuthModal}
                    onClose={() => setShowAuthModal(false)}
                />
            )}

            <StripePaymentDebug />
        </div>
    );
}

function NavItem({ icon, label, active, extra }: { 
    icon: React.ReactNode; 
    label: string; 
    active?: boolean;
    extra?: React.ReactNode;
}) {
    return (
        <button
            className={cn(
                "w-full flex items-center gap-2 px-3 transition-colors mb-1",
                active 
                    ? "bg-white/10 text-white" 
                    : "text-white/60 hover:text-white hover:bg-white/5"
            )}
            style={{ 
                height: '40px',
                borderRadius: '10px'
            }}
        >
            {icon}
            <span className="ds-text-body flex-1 text-left">{label}</span>
            {extra}
        </button>
    );
}

function WorkspaceCard({ item }: { item: WorkspaceItem }) {
    const [containerRef, setContainerRef] = React.useState<HTMLDivElement | null>(null);
    const [isWide, setIsWide] = React.useState(false);

    React.useEffect(() => {
        if (!containerRef) return;

        const observer = new ResizeObserver((entries) => {
            for (const entry of entries) {
                setIsWide(entry.contentRect.width > 450);
            }
        });

        observer.observe(containerRef);
        return () => observer.disconnect();
    }, [containerRef]);

    // Generate a sample image based on the item ID
    const getSampleImage = (id: string) => {
        const images = [
            'https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=160&h=240&fit=crop',
            'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=160&h=240&fit=crop',
            'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=160&h=240&fit=crop',
            'https://images.unsplash.com/photo-1514320291840-2e0a9bf2a9ae?w=160&h=240&fit=crop',
            'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=160&h=240&fit=crop',
            'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=160&h=240&fit=crop',
            'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=160&h=240&fit=crop',
            'https://images.unsplash.com/photo-1415886541506-6efc5e4b1786?w=160&h=240&fit=crop',
        ];
        return images[parseInt(id) - 1] || images[0];
    };
    
    return (
        <div ref={setContainerRef} className="relative flex gap-3 cursor-pointer group">
            {/* Pink Status Dot - Aligned on grid */}
            <div className="absolute -left-6 top-3">
                <div className="w-2 h-2 bg-[#EC4899] rounded-full"></div>
            </div>
            
            {/* Thumbnail - 14px radius for cards */}
            <div className="relative flex-shrink-0">
                <div 
                    className="w-[100px] h-[100px] bg-[#1C1C20] relative overflow-hidden" 
                    style={{ 
                        borderRadius: '14px',
                        boxShadow: '0 0 0 1px rgba(255,255,255,0.04), 0 6px 20px rgba(0,0,0,0.4)'
                    }}
                >
                    {item.thumbnail ? (
                        <img 
                            src={getSampleImage(item.id)} 
                            alt={item.title}
                            className="w-full h-full object-cover"
                        />
                    ) : (
                        <div className="w-full h-full bg-gradient-to-br from-purple-900/40 to-pink-900/40 flex items-center justify-center">
                            <Music2Icon className="w-8 h-8 text-white/20" />
                        </div>
                )}
                </div>
            </div>

            {/* Content - Responsive Layout */}
            <div className="flex-1 min-w-0 flex flex-col py-0.5">
                <div className="mb-2">
                    <h3 className={cn(
                        "ds-text-body font-semibold text-white leading-tight mb-1",
                        isWide ? "line-clamp-2" : "truncate"
                    )}>{item.title}</h3>
                    {/* Version Badge - Only show for non-preview items */}
                    {!item.isPreview && (
                        <span 
                            className="inline-block px-3 py-1 bg-[#1C1C20] text-white/60 ds-text-meta font-medium"
                            style={{ 
                                borderRadius: '10px',
                                border: '1px solid rgba(255,255,255,0.05)'
                            }}
                        >
                            {item.version}
                        </span>
                    )}
                </div>
                
                <p className={cn(
                    "ds-text-meta text-white/50 leading-snug mb-2",
                    isWide ? "line-clamp-3" : "line-clamp-2"
                )}>{item.description}</p>
                
                {/* Upgrade Button - On its own row at bottom (for preview items) */}
                {item.isPreview && (
                    <button 
                        className="self-start px-4 bg-white text-black ds-text-meta font-semibold hover:bg-white/90 transition-colors whitespace-nowrap"
                        style={{ 
                            height: '36px',
                            borderRadius: '10px'
                        }}
                    >
                        Upgrade for full song
                    </button>
                )}
            </div>
        </div>
    );
}
