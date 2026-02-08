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
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import * as React from "react"
import { ChatSidebar } from "./chat-sidebar";
import { getCurrentUser, onAuthStateChange } from "@/lib/firebase";
import { stripeFunctions, executeStripeFunction, formatStripeContextForAI } from "@/lib/openai-stripe";
import { generateAIResponse, isOpenAIConfigured, getMockAIResponse, type ChatMessage } from "@/lib/openai";
import StripePaymentDebug from "../debug/StripePaymentDebug";
import StripeApiKeySetup from "../stripe/StripeApiKeySetup";
import OTPDialog from "./otpdialog";
import { AuthModal } from "../auth/AuthModal";
import { UserProfile } from "../auth/UserProfile";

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


interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  containerClassName?: string;
  showRing?: boolean;
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, containerClassName, showRing = true, ...props }, ref) => {
    const [isFocused, setIsFocused] = React.useState(false);
    
    return (
      <div className={cn(
        "relative",
        containerClassName
      )}>
        <textarea
          className={cn(
            "flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm",
            "transition-all duration-200 ease-in-out",
            "placeholder:text-muted-foreground",
            "disabled:cursor-not-allowed disabled:opacity-50",
            showRing ? "focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-offset-0" : "",
            className
          )}
          ref={ref}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          {...props}
        />
        
        {showRing && isFocused && (
          <motion.span 
            className="absolute inset-0 rounded-md pointer-events-none ring-2 ring-offset-0 ring-blue-500/30"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          />
        )}
        {props.onChange && (
          <div 
            className="absolute bottom-2 right-2 opacity-0 w-2 h-2 bg-blue-500 rounded-full"
            style={{
              animation: 'none',
            }}
            id="textarea-ripple"
          />
        )}
      </div>
    )
  }
)
Textarea.displayName = "Textarea"

export function AnimatedAIChat() {
    const [value, setValue] = useState("");
    const [attachments, setAttachments] = useState<string[]>([]);
    const [imageAttachments, setImageAttachments] = useState<File[]>([]);
    const [isDragOver, setIsDragOver] = useState(false);
    const [isTyping, setIsTyping] = useState(false);
    const [isPending, startTransition] = useTransition();
    const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
    const { textareaRef, adjustHeight } = useAutoResizeTextarea({
        minHeight: 60,
        maxHeight: 200,
    });
    const [inputFocused, setInputFocused] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const chatContainerRef = useRef<HTMLDivElement>(null);
    
    // Sidebar state
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
    const [isMobile, setIsMobile] = useState(false);
    const [conversations, setConversations] = useState([
        {
            id: "1",
            title: "Getting Started with ChatMRR",
            lastMessage: "How can I help you today?",
            timestamp: new Date(Date.now() - 1000 * 60 * 30), // 30 minutes ago
            isActive: true,
        },
        {
            id: "2", 
            title: "Project Planning Discussion",
            lastMessage: "Let's break down the project requirements...",
            timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2), // 2 hours ago
        },
        {
            id: "3",
            title: "Code Review Session",
            lastMessage: "The implementation looks good, but...",
            timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24), // 1 day ago
        },
    ]);
    const [activeConversationId, setActiveConversationId] = useState("1");
    
    // Stripe connection state
    const [stripeConnected, setStripeConnected] = useState(false);
    const [stripeAnalytics, setStripeAnalytics] = useState<any>(null);
    const [showApiKeySetup, setShowApiKeySetup] = useState(false);
    
    // Debug state removed
    
    // Auth state
    const [currentUser, setCurrentUser] = useState<any>(null);
    const [showAuthModal, setShowAuthModal] = useState(false);
    
    // Chat messages state
    const [messages, setMessages] = useState<ChatMessage[]>([
        {
            id: '1',
            content: 'Welcome to ChatMRR! 🚀 I\'m your specialized Stripe analytics AI assistant. I can help you understand your business metrics, analyze revenue trends, track customer behavior, and provide actionable insights from your Stripe data.\n\nTo get started, connect your Stripe account using the button above, then ask me questions like:\n• "What\'s my MRR growth this month?"\n• "Show me my top customers"\n• "How is my churn rate trending?"\n• "Forecast my revenue for next quarter"',
            sender: 'ai',
            timestamp: new Date(),
        }
    ]);
    const [isGenerating, setIsGenerating] = useState(false);
    const [showScrollButton, setShowScrollButton] = useState(false);



    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            setMousePosition({ x: e.clientX, y: e.clientY });
        };

        const handleKeyDown = (e: KeyboardEvent) => {
            // Toggle sidebar with Ctrl/Cmd + B
            if ((e.ctrlKey || e.metaKey) && e.key === 'b') {
                e.preventDefault();
                setIsSidebarCollapsed(!isSidebarCollapsed);
            }
        };

        const checkMobile = () => {
            const mobile = window.innerWidth < 768;
            setIsMobile(mobile);
            // Auto-collapse sidebar on mobile
            if (mobile) {
                setIsSidebarCollapsed(true);
            }
        };

        checkMobile();
        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('resize', checkMobile);
        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('resize', checkMobile);
        };
    }, [isSidebarCollapsed]);


    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            if (value.trim() && !isGenerating) {
                handleSendMessage();
            }
        }
    };

    const handleSendMessage = async () => {
        if ((value.trim() || imageAttachments.length > 0) && !isGenerating) {
            const userMessage = value.trim();
            const messageId = Date.now().toString();
            
            // Add user message to chat
            const newUserMessage: ChatMessage = {
                id: messageId,
                content: userMessage,
                sender: 'user',
                timestamp: new Date(),
                images: imageAttachments.length > 0 ? imageAttachments.map(file => URL.createObjectURL(file)) : undefined,
            };
            
            setMessages(prev => [...prev, newUserMessage]);
            setValue("");
            setImageAttachments([]);
            adjustHeight(true);
            
            // Start generating AI response
            setIsGenerating(true);
            setIsTyping(true);
            
            try {
                let aiResponse: string;
                
                // Debug logging
                console.log('🔍 [DEBUG] Processing message:', userMessage);
                console.log('🔍 [DEBUG] Stripe connected:', stripeConnected);
                console.log('🔍 [DEBUG] Stripe analytics available:', !!stripeAnalytics);
                console.log('🔍 [DEBUG] OpenAI configured:', isOpenAIConfigured());
                console.log('🔍 [DEBUG] Current user:', !!currentUser);
                
                // Process with AI or fallback responses
                
                // For AI metrics SaaS, treat all queries as Stripe-related
                // Users come here specifically to analyze their Stripe data
                const isStripeQuery = true;
                
                // Debug logging for connection status
                console.log('🔍 [DEBUG] Connection Status Check:');
                console.log('🔍 [DEBUG] - stripeConnected:', stripeConnected);
                console.log('🔍 [DEBUG] - stripeAnalytics exists:', !!stripeAnalytics);
                console.log('🔍 [DEBUG] - stripeAnalytics keys:', stripeAnalytics ? Object.keys(stripeAnalytics) : 'none');
                console.log('🔍 [DEBUG] - currentUser exists:', !!currentUser);
                console.log('🔍 [DEBUG] - currentUser.uid:', currentUser?.uid);
                console.log('🔍 [DEBUG] - isOpenAIConfigured:', isOpenAIConfigured());
                
                // Check if OpenAI is configured and use it for all queries
                if (isOpenAIConfigured()) {
                    console.log('🤖 [AI] Using OpenAI with Stripe data:', !!stripeAnalytics);
                    console.log('🤖 [AI] Stripe analytics MRR:', stripeAnalytics?.subscriptions?.mrr);
                    console.log('🤖 [AI] Full analytics object keys:', stripeAnalytics ? Object.keys(stripeAnalytics) : 'none');
                    
                    // Use real OpenAI with Stripe analytics data (should already be loaded from connection time)
                    aiResponse = await generateAIResponse(
                        [...messages, newUserMessage], 
                        stripeAnalytics, 
                        currentUser?.uid
                    );
                } else if (isStripeQuery && stripeConnected && stripeAnalytics) {
                    // Fallback to template responses if OpenAI not configured
                    console.log('📋 [FALLBACK] Using template response with Stripe data');
                    console.log('📋 [FALLBACK] Customer data available:', stripeAnalytics?.customers);
                    aiResponse = generateStripeDataResponse(userMessage, stripeAnalytics);
                } else if (isStripeQuery && !stripeConnected) {
                    // Stripe query but not connected
                    console.log('❌ [DEBUG] Stripe not connected - showing connection message');
                    aiResponse = "I'd love to help analyze your Stripe data! However, I notice you haven't connected your Stripe account yet. Please click the 'Connect Stripe' button to enable me to access your business metrics and provide detailed analytics.";
                } else {
                    // Use mock response for general queries
                    console.log('🔄 [DEBUG] Using mock response - no Stripe data available');
                    aiResponse = getMockAIResponse(userMessage);
                }
                
                // Add AI response to chat
                const aiMessage: ChatMessage = {
                    id: (Date.now() + 1).toString(),
                    content: aiResponse,
                    sender: 'ai',
                    timestamp: new Date(),
                };
                
                setMessages(prev => [...prev, aiMessage]);
                
            } catch (error) {
                console.error('Error generating AI response:', error);
                
                // Add error message
                const errorMessage: ChatMessage = {
                    id: (Date.now() + 1).toString(),
                    content: 'I apologize, but I encountered an error while processing your message. Please try again.',
                    sender: 'ai',
                    timestamp: new Date(),
                };
                
                setMessages(prev => [...prev, errorMessage]);
            } finally {
                setIsGenerating(false);
                setIsTyping(false);
            }
        }
    };


    const handleAttachFile = () => {
        const mockFileName = `file-${Math.floor(Math.random() * 1000)}.pdf`;
        setAttachments(prev => [...prev, mockFileName]);
    };

    const removeAttachment = (index: number) => {
        setAttachments(prev => prev.filter((_, i) => i !== index));
    };

    const removeImageAttachment = (index: number) => {
        setImageAttachments(prev => prev.filter((_, i) => i !== index));
    };

    // Drag and drop handlers
    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragOver(true);
    };

    const handleDragLeave = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragOver(false);
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragOver(false);

        const files = Array.from(e.dataTransfer.files);
        const imageFiles = files.filter(file => file.type.startsWith('image/'));
        
        if (imageFiles.length > 0) {
            setImageAttachments(prev => [...prev, ...imageFiles]);
        }
    };
    

    // Sidebar handlers
    const handleToggleSidebar = () => {
        setIsSidebarCollapsed(!isSidebarCollapsed);
    };

    const handleNewChat = () => {
        const newId = Date.now().toString();
        const newConversation = {
            id: newId,
            title: "New Chat",
            lastMessage: "Start a new conversation...",
            timestamp: new Date(),
        };
        setConversations(prev => [newConversation, ...prev]);
        setActiveConversationId(newId);
        setValue("");
        setAttachments([]);
    };

    const handleSelectConversation = (id: string) => {
        setActiveConversationId(id);
        setConversations(prev => 
            prev.map(conv => ({ ...conv, isActive: conv.id === id }))
        );
    };

    const handleDeleteConversation = (id: string) => {
        setConversations(prev => prev.filter(conv => conv.id !== id));
        if (activeConversationId === id && conversations.length > 1) {
            const remainingConvs = conversations.filter(conv => conv.id !== id);
            setActiveConversationId(remainingConvs[0]?.id || "");
        }
    };

    const handleRenameConversation = (id: string, newTitle: string) => {
        setConversations(prev =>
            prev.map(conv => 
                conv.id === id ? { ...conv, title: newTitle } : conv
            )
        );
    };

    // Stripe connection handler (API keys only)
    const handleConnectStripe = () => {
        if (!currentUser?.uid) {
            setShowAuthModal(true);
            return;
        }
        setShowApiKeySetup(true);
    };

    // Stripe disconnect handler
    const handleDisconnectStripe = async () => {
        if (!currentUser?.uid) return;

        if (!confirm('Are you sure you want to disconnect your Stripe account? This will remove all stored API keys.')) {
            return;
        }

        try {
            console.log('🔌 [DISCONNECT] Disconnecting Stripe for user:', currentUser.uid);
            
            const response = await fetch(`http://localhost:3001/api/stripe/api-keys/${currentUser.uid}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                console.log('✅ [DISCONNECT] Successfully disconnected');
                setStripeConnected(false);
                setStripeAnalytics(null);
                
                // Show success message
                const successMessage = {
                    id: Date.now().toString(),
                    content: '✅ Stripe account disconnected successfully. Your API keys have been removed from our system.',
                    sender: 'ai' as const,
                    timestamp: new Date(),
                };
                setMessages(prev => [...prev, successMessage]);
            } else {
                throw new Error('Failed to disconnect');
            }
        } catch (error: any) {
            console.error('❌ [DISCONNECT] Error:', error);
            
            // Show error message
            const errorMessage = {
                id: Date.now().toString(),
                content: `❌ Failed to disconnect Stripe account: ${error.message}`,
                sender: 'ai' as const,
                timestamp: new Date(),
            };
            setMessages(prev => [...prev, errorMessage]);
        }
    };

    const checkStripeConnection = async (): Promise<any> => {
        try {
            if (!currentUser?.uid) {
                console.log('🔍 [STRIPE] No current user, skipping connection check');
                setStripeConnected(false);
                setStripeAnalytics(null);
                return null;
            }

            console.log('🔍 [STRIPE] Checking API key connection for user:', currentUser.uid);
            
            // Check for API key connection
            try {
                const apiKeyResponse = await fetch(`http://localhost:3001/api/stripe/api-keys/${currentUser.uid}`);
                console.log('🔍 [STRIPE] API key response status:', apiKeyResponse.status);
                
                if (apiKeyResponse.ok) {
                    console.log('🔍 [STRIPE] Found API key connection');
                    setStripeConnected(true);
            
                    // Fetch analytics using API key method
                    console.log('🔍 [STRIPE] Fetching analytics data...');
                    const analyticsResponse = await fetch(`http://localhost:3001/api/stripe/analytics-apikey/${currentUser.uid}`);
                    console.log('🔍 [STRIPE] Analytics response status:', analyticsResponse.status);
                    
                    if (analyticsResponse.ok) {
                        const analyticsData = await analyticsResponse.json();
                        console.log('🔍 [STRIPE] Analytics data received, keys:', Object.keys(analyticsData || {}));
                        console.log('🔍 [STRIPE] Revenue data:', analyticsData?.revenue);
                        setStripeAnalytics(analyticsData);
                        return analyticsData;
                    } else {
                        console.log('❌ [STRIPE] Analytics fetch failed:', analyticsResponse.statusText);
                        const errorText = await analyticsResponse.text();
                        console.log('❌ [STRIPE] Error response:', errorText);
                        return null;
                    }
                } else {
                    console.log('🔍 [STRIPE] No API key connection found, status:', apiKeyResponse.status);
                    setStripeConnected(false);
                    setStripeAnalytics(null);
                    return null;
                }
            } catch (err) {
                console.log('🔍 [STRIPE] Error checking API key connection:', err);
                setStripeConnected(false);
                setStripeAnalytics(null);
                return null;
            }
        } catch (error) {
            console.error('❌ [STRIPE] Error checking connection:', error);
            setStripeConnected(false);
            setStripeAnalytics(null);
            return null;
                }
            };

    // Removed OAuth callback handling - using API keys only

    // Auth state listener
    useEffect(() => {
        console.log('🔥 [CHAT] Setting up auth state listener');
        const unsubscribe = onAuthStateChange((user) => {
            console.log('🔥 [CHAT] Auth state changed, user:', user);
            setCurrentUser(user);
            if (user) {
                console.log('🔥 [CHAT] User authenticated, checking Stripe connection');
                // Add a small delay to ensure user is fully set
                setTimeout(() => checkStripeConnection(), 100);
            } else {
                console.log('🔥 [CHAT] User not authenticated, clearing Stripe data');
                setStripeConnected(false);
                setStripeAnalytics(null);
            }
        });
        
        return unsubscribe;
    }, []);

    // Check connection status when user changes
    useEffect(() => {
        if (currentUser) {
            checkStripeConnection();
        }
    }, [currentUser]);

    // Debug keyboard shortcut removed

    // Auto-scroll to bottom when new messages are added
    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    // Check if user has scrolled up
    const handleScroll = () => {
        if (chatContainerRef.current) {
            const { scrollTop, scrollHeight, clientHeight } = chatContainerRef.current;
            const isAtBottom = scrollTop + clientHeight >= scrollHeight - 10; // 10px threshold
            setShowScrollButton(!isAtBottom && messages.length > 3);
        }
    };

    useEffect(() => {
        // Only auto-scroll after first user message (when we have more than 1 message)
        if (messages.length > 1) {
            scrollToBottom();
        }
    }, [messages, isGenerating]);

    useEffect(() => {
        const chatContainer = chatContainerRef.current;
        // Only add scroll listener after first user message
        if (chatContainer && messages.length > 1) {
            chatContainer.addEventListener('scroll', handleScroll);
            return () => chatContainer.removeEventListener('scroll', handleScroll);
        }
    }, [messages.length]);

    // Generate response using Stripe data
    const generateStripeDataResponse = (query: string, analytics: any): string => {
        const lowerQuery = query.toLowerCase();
        console.log('🔍 [TEMPLATE] Processing query:', lowerQuery);
        console.log('🔍 [TEMPLATE] Analytics available:', !!analytics);
        console.log('🔍 [TEMPLATE] Customer data:', analytics?.customers);
        
        if (!analytics) {
            return "I don't have access to your Stripe data right now. Please make sure your Stripe connection is working properly.";
        }

        // MRR queries
        if (lowerQuery.includes('mrr') || lowerQuery.includes('monthly recurring revenue')) {
            const mrr = analytics.subscriptions?.mrr || 0;
            const activeSubscriptions = analytics.subscriptions?.active || 0;
            return `📊 **Your Monthly Recurring Revenue (MRR)**

💰 **Current MRR:** $${mrr.toLocaleString()}
📈 **Active Subscriptions:** ${activeSubscriptions}
${mrr > 0 ? `💡 **Average Revenue per Subscription:** $${(mrr / Math.max(activeSubscriptions, 1)).toFixed(2)}` : ''}

${mrr > 0 ? 'Great work on building recurring revenue! ' : 'It looks like you\'re just getting started with subscriptions. '}Would you like me to help you forecast future MRR growth or analyze your subscription trends?`;
        }

        // Revenue queries
        if (lowerQuery.includes('revenue') || lowerQuery.includes('sales') || lowerQuery.includes('earnings')) {
            const totalRevenue = analytics.revenue?.total || 0;
            const monthlyRevenue = analytics.revenue?.monthly || 0;
            const growthRate = analytics.revenue?.growth_rate || 0;
            
            return `💰 **Your Revenue Overview**

📊 **Total Revenue:** $${totalRevenue.toLocaleString()}
📈 **This Month:** $${monthlyRevenue.toLocaleString()}
📊 **Growth Rate:** ${growthRate > 0 ? '+' : ''}${growthRate.toFixed(1)}%

${growthRate > 0 ? '🚀 Excellent growth! ' : growthRate < 0 ? '📉 Revenue declined this month. ' : '📊 Revenue is stable. '}${monthlyRevenue > 0 ? 'Would you like me to forecast your revenue for the next quarter?' : 'Let me know if you need help analyzing your revenue trends!'}`;
        }

        // Customer queries - improved matching
        if (lowerQuery.includes('customer') || lowerQuery.includes('client') || 
            lowerQuery.includes('all time customer') || lowerQuery.includes('total customer') ||
            (lowerQuery.includes('all') && lowerQuery.includes('time') && lowerQuery.includes('customer')) ||
            lowerQuery.includes('how many customer')) {
            console.log('🎯 [TEMPLATE] Matched customer query!');
            const totalCustomers = analytics.customers?.total || 0;
            const activeCustomers = analytics.customers?.active || 0;
            const newCustomers = analytics.customers?.new_this_month || 0;
            const ltv = analytics.customers?.lifetime_value || 0;
            
            return `👥 **Your Customer Analytics**

📊 **Total Customers:** ${totalCustomers}
✅ **Active Customers:** ${activeCustomers}
🆕 **New This Month:** ${newCustomers}
💎 **Average Customer LTV:** $${ltv.toLocaleString()}

${newCustomers > 0 ? `🎉 You acquired ${newCustomers} new customers this month! ` : ''}${ltv > 0 ? `Your customers have an average lifetime value of $${ltv.toLocaleString()}. ` : ''}Would you like me to analyze customer retention or acquisition trends?`;
        }

        // Balance queries
        if (lowerQuery.includes('balance') || lowerQuery.includes('available') || lowerQuery.includes('pending')) {
            const available = analytics.balance?.available || 0;
            const pending = analytics.balance?.pending || 0;
            
            return `💳 **Your Stripe Balance**

✅ **Available:** $${available.toLocaleString()}
⏳ **Pending:** $${pending.toLocaleString()}
💰 **Total:** $${(available + pending).toLocaleString()}

${pending > 0 ? `You have $${pending.toLocaleString()} in pending funds that will be available soon. ` : ''}${available > 0 ? 'Funds are ready for payout! ' : ''}Need help understanding your payout schedule?`;
        }

        // Subscription queries
        if (lowerQuery.includes('subscription') || lowerQuery.includes('recurring')) {
            const totalSubs = analytics.subscriptions?.total || 0;
            const activeSubs = analytics.subscriptions?.active || 0;
            const churnRate = analytics.subscriptions?.churn_rate || 0;
            
            return `🔄 **Your Subscription Metrics**

📊 **Total Subscriptions:** ${totalSubs}
✅ **Active Subscriptions:** ${activeSubs}
📉 **Churn Rate:** ${churnRate.toFixed(1)}%

${churnRate < 5 ? '🎉 Excellent retention! ' : churnRate > 10 ? '⚠️ High churn rate - ' : '📊 Moderate churn rate - '}${activeSubs > 0 ? 'Your subscription business is growing! ' : 'Ready to start building recurring revenue? '}Would you like strategies to reduce churn or increase subscriptions?`;
        }

        // Default response for Stripe queries
        console.log('⚠️ [TEMPLATE] No specific template matched, using default response');
        return `📊 **I can help analyze your Stripe data!**

Here's what I can show you:
• 💰 Revenue and growth trends
• 👥 Customer analytics and LTV
• 🔄 Subscription metrics and MRR
• 💳 Account balance and payouts
• 📈 Business forecasts and projections

Try asking me about:
- "What's my MRR?"
- "Show me customer metrics"
- "What's my revenue growth?"
- "Analyze my subscription churn"

What would you like to explore first?`;
    };

    return (
        <div className="min-h-screen flex bg-white text-gray-900 relative overflow-hidden">
            {/* Sidebar */}
            <ChatSidebar
                isCollapsed={isSidebarCollapsed}
                onToggleCollapse={handleToggleSidebar}
                conversations={conversations}
                onNewChat={handleNewChat}
                onSelectConversation={handleSelectConversation}
                onDeleteConversation={handleDeleteConversation}
                onRenameConversation={handleRenameConversation}
                activeConversationId={activeConversationId}
                currentUser={currentUser}
                onSignOut={() => {
                    setCurrentUser(null);
                    setStripeConnected(false);
                    setStripeAnalytics(null);
                }}
            />

            {/* Main Chat Area */}
            <div 
                className={cn(
                "flex-1 flex flex-col p-6 relative",
                messages.length === 1 
                    ? "h-screen max-h-screen items-center justify-center" // Centered for welcome
                        : "h-screen max-h-screen overflow-hidden", // Fixed height for chat
                    isDragOver && "bg-blue-50 border-2 border-dashed border-blue-300"
                )}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
            >
                {/* Aurora Background */}
                <div className="absolute inset-0 overflow-hidden">
                    <div
                        className="absolute -inset-[10px] opacity-50 will-change-transform pointer-events-none
                        [--white-gradient:repeating-linear-gradient(100deg,var(--white)_0%,var(--white)_7%,var(--transparent)_10%,var(--transparent)_12%,var(--white)_16%)]
                        [--aurora:repeating-linear-gradient(100deg,var(--blue-500)_10%,var(--indigo-300)_15%,var(--blue-300)_20%,var(--violet-200)_25%,var(--blue-400)_30%)]
                        [background-image:var(--white-gradient),var(--aurora)]
                        [background-size:300%,_200%]
                        [background-position:50%_50%,50%_50%]
                        filter blur-[10px] invert
                        after:content-[''] after:absolute after:inset-0 after:[background-image:var(--white-gradient),var(--aurora)] 
                        after:[background-size:200%,_100%] 
                        after:animate-aurora after:[background-attachment:fixed] after:mix-blend-difference
                        [mask-image:radial-gradient(ellipse_at_100%_0%,black_10%,var(--transparent)_70%)]"
                    />
                </div>

                {/* Drag and Drop Overlay */}
                <AnimatePresence>
                    {isDragOver && (
                        <motion.div
                            className="absolute inset-0 bg-blue-50 bg-opacity-90 flex items-center justify-center z-50 border-2 border-dashed border-blue-400 rounded-lg"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                        >
                            <div className="text-center">
                                <div className="text-4xl mb-2">📸</div>
                                <div className="text-lg font-medium text-blue-700">Drop images here</div>
                                <div className="text-sm text-blue-600">Images will be included in your message</div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
                
                {/* Mobile Menu Button */}
                <AnimatePresence>
                    {isSidebarCollapsed && isMobile && (
                        <motion.button
                            onClick={handleToggleSidebar}
                            className="fixed top-4 left-4 z-50 p-3 bg-white/95 backdrop-blur-sm rounded-xl shadow-lg border border-gray-200"
                            initial={{ opacity: 0, scale: 0.8, x: -20 }}
                            animate={{ opacity: 1, scale: 1, x: 0 }}
                            exit={{ opacity: 0, scale: 0.8, x: -20 }}
                            whileTap={{ scale: 0.95 }}
                            transition={{ duration: 0.2 }}
                        >
                            <MenuIcon className="w-5 h-5 text-gray-700" />
                        </motion.button>
                    )}
                </AnimatePresence>


                {/* Chat Content */}
                <div className={cn(
                    "w-full mx-auto relative flex flex-col",
                    messages.length === 1 
                        ? "max-w-2xl" // Smaller width for welcome screen
                        : "max-w-4xl flex-1 min-h-0" // Full width for chat
                )}>
                    {/* Chat Messages */}
                    <div 
                        ref={chatContainerRef}
                        className={cn(
                            "space-y-4",
                            messages.length === 1 
                                ? "px-4 py-6" // No scroll for welcome
                                : "flex-1 overflow-y-auto px-4 py-6 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent hover:scrollbar-thumb-gray-400" // Scrollable for chat
                        )}
                        style={{ scrollBehavior: 'smooth' }}
                    >
                        {messages.length === 1 ? (
                            // Show welcome screen for first message only
                            <motion.div 
                                className="text-center space-y-8"
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -20 }}
                                transition={{ duration: 0.6, ease: "easeOut" }}
                            >
                                <div className="space-y-3">
                                    <motion.div
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: 0.2, duration: 0.5 }}
                                        className="inline-block"
                                    >
                                        <h1 className="text-3xl font-medium tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-gray-900 to-gray-600 pb-1">
                                            How can I help today?
                                        </h1>
                                        <motion.div 
                                            className="h-px bg-gradient-to-r from-transparent via-gray-300 to-transparent"
                                            initial={{ width: 0, opacity: 0 }}
                                            animate={{ width: "100%", opacity: 1 }}
                                            transition={{ delay: 0.5, duration: 0.8 }}
                                        />
                                    </motion.div>
                                    <motion.p 
                                        className="text-sm text-gray-600"
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        transition={{ delay: 0.3 }}
                                    >
                                        Type a command or ask a question
                                    </motion.p>
                                </div>
                            </motion.div>
                        ) : (
                            // Show chat messages
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ duration: 0.4 }}
                            >
                                {messages.map((message, index) => (
                                    <motion.div
                                        key={message.id}
                                        className={cn(
                                            "flex gap-3 max-w-3xl",
                                            message.sender === 'user' ? "ml-auto flex-row-reverse" : "mr-auto"
                                        )}
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: index * 0.1 }}
                                    >
                                        {/* Avatar */}
                                        <div className={cn(
                                            "w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0",
                                            message.sender === 'user' 
                                                ? "bg-[#533AFD] text-white" 
                                                : "bg-gray-100 text-gray-700"
                                        )}>
                                            {message.sender === 'user' ? (
                                                currentUser?.photoURL ? (
                                                    <img src={currentUser.photoURL} alt="User" className="w-8 h-8 rounded-full" />
                                                ) : (
                                                    <span className="text-sm font-medium">
                                                        {(currentUser?.displayName || currentUser?.email || 'U').charAt(0).toUpperCase()}
                                                    </span>
                                                )
                                            ) : (
                                                <span className="text-sm font-medium">AI</span>
                                            )}
                                        </div>
                                        
                                        {/* Message Content */}
                                        <div className={cn(
                                            "rounded-2xl px-4 py-3 max-w-lg",
                                            message.sender === 'user'
                                                ? "bg-[#533AFD] text-white"
                                                : "bg-gray-100 text-gray-900"
                                        )}>
                                            {/* Images */}
                                            {message.images && message.images.length > 0 && (
                                                <div className="mb-2 flex flex-wrap gap-2">
                                                    {message.images.map((imageUrl, index) => (
                                                        <div key={index} className="relative group">
                                                            <img
                                                                src={imageUrl}
                                                                alt={`Attachment ${index + 1}`}
                                                                className="max-w-48 max-h-48 object-cover rounded-xl border border-opacity-20 border-white"
                                                            />
                                                            {/* Apple-style remove button - only show on hover and for user messages */}
                                                            {message.sender === 'user' && (
                                                                <button 
                                                                    onClick={() => {
                                                                        // Remove image from message (you'd implement this)
                                                                        console.log('Remove image', index);
                                                                    }}
                                                                    className="absolute -top-2 -right-2 w-6 h-6 bg-black bg-opacity-70 backdrop-blur-sm text-white rounded-full flex items-center justify-center hover:bg-opacity-90 transition-all opacity-0 group-hover:opacity-100 shadow-lg border border-white border-opacity-20"
                                                                    style={{ fontSize: '14px', lineHeight: '1' }}
                                                                >
                                                                    ×
                                                                </button>
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                            {/* Text content */}
                                            {message.content && (
                                            <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                                            )}
                                            <p className={cn(
                                                "text-xs mt-1 opacity-70",
                                                message.sender === 'user' ? "text-white" : "text-gray-500"
                                            )}>
                                                {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </p>
                                        </div>
                                    </motion.div>
                                ))}
                                
                                {/* Typing Indicator */}
                                {isGenerating && (
                                    <motion.div
                                        className="flex gap-3 max-w-3xl mr-auto"
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                    >
                                        <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                                            <span className="text-sm font-medium text-gray-700">AI</span>
                                        </div>
                                        <div className="bg-gray-100 rounded-2xl px-4 py-3">
                                            <TypingDots />
                                        </div>
                                    </motion.div>
                                )}
                            </motion.div>
                        )}
                        
                        {/* Scroll anchor */}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Scroll to bottom button - only show in chat mode */}
                    <AnimatePresence>
                        {showScrollButton && messages.length > 1 && (
                            <motion.button
                                onClick={scrollToBottom}
                                className="absolute bottom-20 right-8 w-10 h-10 bg-white border border-gray-200 rounded-full shadow-lg flex items-center justify-center hover:bg-gray-50 transition-colors z-10"
                                initial={{ opacity: 0, scale: 0.8 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.8 }}
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                            >
                                <ArrowDownIcon className="w-4 h-4 text-gray-600" />
                            </motion.button>
                        )}
                    </AnimatePresence>

                    {/* Chat Input */}
                    <div className={cn(
                        messages.length === 1 
                            ? "mt-12" // Position where buttons used to be
                            : "flex-shrink-0 mt-4" // Fixed position for chat
                    )}>
                        <motion.div 
                            className="relative backdrop-blur-2xl bg-white/80 rounded-2xl border border-gray-200 shadow-2xl"
                            initial={{ scale: 0.98 }}
                            animate={{ scale: 1 }}
                            transition={{ delay: 0.1 }}
                        >

                        <div className="p-4">
                            <Textarea
                                ref={textareaRef}
                                value={value}
                                onChange={(e) => {
                                    setValue(e.target.value);
                                    adjustHeight();
                                }}
                                onKeyDown={handleKeyDown}
                                onFocus={() => setInputFocused(true)}
                                onBlur={() => setInputFocused(false)}
                                placeholder="Ask ChatMRR a question..."
                                containerClassName="w-full"
                                className={cn(
                                    "w-full px-4 py-3",
                                    "resize-none",
                                    "bg-transparent",
                                    "border-none",
                                    "text-gray-900 text-sm",
                                    "focus:outline-none focus-visible:outline-none focus:ring-0 focus-visible:ring-0",
                                    "placeholder:text-gray-400",
                                    "min-h-[60px]"
                                )}
                                style={{
                                    overflow: "hidden",
                                }}
                                showRing={false}
                            />
                        </div>

                        <AnimatePresence>
                            {attachments.length > 0 && (
                                <motion.div 
                                    className="px-4 pb-3 flex gap-2 flex-wrap"
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: "auto" }}
                                    exit={{ opacity: 0, height: 0 }}
                                >
                                    {attachments.map((file, index) => (
                                        <motion.div
                                            key={index}
                                            className="flex items-center gap-2 text-xs bg-gray-100 py-1.5 px-3 rounded-lg text-gray-700"
                                            initial={{ opacity: 0, scale: 0.9 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            exit={{ opacity: 0, scale: 0.9 }}
                                        >
                                            <span>{file}</span>
                                            <button 
                                                onClick={() => removeAttachment(index)}
                                                className="text-gray-500 hover:text-gray-700 transition-colors"
                                            >
                                                <XIcon className="w-3 h-3" />
                                            </button>
                                        </motion.div>
                                    ))}
                                </motion.div>
                            )}
                        </AnimatePresence>

                        <AnimatePresence>
                            {imageAttachments.length > 0 && (
                                <motion.div 
                                    className="px-4 pb-3 flex gap-2 flex-wrap"
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: "auto" }}
                                    exit={{ opacity: 0, height: 0 }}
                                >
                                    {imageAttachments.map((file, index) => (
                                        <motion.div
                                            key={index}
                                            className="relative group"
                                            initial={{ opacity: 0, scale: 0.9 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            exit={{ opacity: 0, scale: 0.9 }}
                                        >
                                            <img
                                                src={URL.createObjectURL(file)}
                                                alt={file.name}
                                                className="w-16 h-16 object-cover rounded-xl border border-gray-200"
                                            />
                                            <button 
                                                onClick={() => removeImageAttachment(index)}
                                                className="absolute -top-2 -right-2 w-6 h-6 bg-black bg-opacity-70 text-white rounded-full flex items-center justify-center hover:bg-opacity-90 transition-all opacity-0 group-hover:opacity-100 shadow-lg border border-white border-opacity-30"
                                                style={{ fontSize: '14px', lineHeight: '1' }}
                                            >
                                                ×
                                            </button>
                                            <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-50 text-white text-xs p-1 rounded-b-xl truncate">
                                                {file.name}
                                            </div>
                                        </motion.div>
                                    ))}
                                </motion.div>
                            )}
                        </AnimatePresence>

                        <div className="p-4 border-t border-gray-200 flex items-center justify-between gap-4">
                            <div className="flex items-center gap-3">
                                <motion.div
                                    onClick={() => {
                                        const input = document.createElement('input');
                                        input.type = 'file';
                                        input.accept = 'image/*';
                                        input.multiple = true;
                                        input.onchange = (e) => {
                                            const files = Array.from((e.target as HTMLInputElement).files || []);
                                            if (files.length > 0) {
                                                setImageAttachments(prev => [...prev, ...files]);
                                            }
                                        };
                                        input.click();
                                    }}
                                    whileHover={{ scale: 1.1 }}
                                    whileTap={{ scale: 0.95 }}
                                    className="text-gray-600 hover:text-gray-800 transition-colors cursor-pointer"
                                    title="Upload Images"
                                >
                                    <CameraIcon className="w-4 h-4" />
                                </motion.div>
                            </div>
                            
                            <div className="flex items-center gap-3">
                                {stripeConnected ? (
                                    // Show as grey text when connected (clickable for settings)
                                    <button
                                    type="button"
                                    onClick={() => setShowApiKeySetup(!showApiKeySetup)}
                                        className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-gray-500 hover:text-gray-700 transition-colors cursor-pointer"
                                        title="Click to manage Stripe connection"
                                >
                                        <img src="/stripe.svg" alt="Stripe" className="w-5 h-5 opacity-60" />
                                        <span>Stripe Connected 🔒</span>
                                    </button>
                                ) : (
                                    // Show as clickable button when not connected
                                        <motion.button
                                            type="button"
                                        onClick={() => setShowApiKeySetup(!showApiKeySetup)}
                                            whileHover={{ scale: 1.01 }}
                                            whileTap={{ scale: 0.98 }}
                                        className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium bg-[#533AFD] text-white"
                                        >
                                        <img src="/stripe.svg" alt="Stripe" className="w-5 h-5" />
                                        <span>Connect Stripe</span>
                                        </motion.button>
                                )}
                                
                                {/* OTP Dialog */}
                                <OTPDialog />
                                
                                
                                <motion.button
                                type="button"
                                onClick={handleSendMessage}
                                whileHover={{ scale: 1.01 }}
                                whileTap={{ scale: 0.98 }}
                                disabled={isTyping || (!value.trim() && imageAttachments.length === 0)}
                                className={cn(
                                    "px-4 py-2 rounded-lg text-sm font-medium transition-all",
                                    "flex items-center gap-2",
                                    (value.trim() || imageAttachments.length > 0)
                                        ? "bg-gray-900 text-white shadow-lg shadow-gray-900/10"
                                        : "bg-gray-100 text-gray-400"
                                )}
                            >
                                {isTyping ? (
                                    <LoaderIcon className="w-4 h-4 animate-[spin_2s_linear_infinite]" />
                                ) : (
                                    <SendIcon className="w-4 h-4" />
                                )}
                                <span>Send</span>
                            </motion.button>
                            </div>
                        </div>
                        </motion.div>
                    </div>
                </div> {/* End Chat Content */}


            </div>

            {/* Auth Modal */}
            <AuthModal
                isOpen={showAuthModal}
                onClose={() => setShowAuthModal(false)}
                onSuccess={(user) => {
                    setCurrentUser(user);
                    setShowAuthModal(false);
                }}
            />

            {/* API Key Setup Modal */}
            {showApiKeySetup && (
                <div 
                    className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
                                onClick={() => setShowApiKeySetup(false)}
                            >
                    <div onClick={(e) => e.stopPropagation()}>
                            <StripeApiKeySetup
                                currentUser={currentUser}
                                onConnectionChange={(connected) => {
                                    if (connected) {
                                        setShowApiKeySetup(false);
                                        checkStripeConnection();
                                    }
                                }}
                            />
                    </div>
                </div>
            )}

            
            {/* Payment Debug Component */}
            <StripePaymentDebug />
        </div>
    );
}

function TypingDots() {
    return (
        <div className="flex items-center ml-1">
            {[1, 2, 3].map((dot) => (
                <motion.div
                    key={dot}
                    className="w-1.5 h-1.5 bg-gray-700 rounded-full mx-0.5"
                    initial={{ opacity: 0.3 }}
                    animate={{ 
                        opacity: [0.3, 0.9, 0.3],
                        scale: [0.85, 1.1, 0.85]
                    }}
                    transition={{
                        duration: 1.2,
                        repeat: Infinity,
                        delay: dot * 0.15,
                        ease: "easeInOut",
                    }}
                    style={{
                        boxShadow: "0 0 4px rgba(75, 85, 99, 0.3)"
                    }}
                />
            ))}
        </div>
    );
}

interface ActionButtonProps {
    icon: React.ReactNode;
    label: string;
}

function ActionButton({ icon, label }: ActionButtonProps) {
    const [isHovered, setIsHovered] = useState(false);
    
    return (
        <motion.button
            type="button"
            whileHover={{ scale: 1.05, y: -2 }}
            whileTap={{ scale: 0.97 }}
            onHoverStart={() => setIsHovered(true)}
            onHoverEnd={() => setIsHovered(false)}
            className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-full border border-gray-300 text-gray-600 hover:text-gray-900 transition-all relative overflow-hidden group"
        >
            <div className="relative z-10 flex items-center gap-2">
                {icon}
                <span className="text-xs relative z-10">{label}</span>
            </div>
            
            <AnimatePresence>
                {isHovered && (
                    <motion.div 
                        className="absolute inset-0 bg-gradient-to-r from-blue-500/10 to-indigo-500/10"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                    />
                )}
            </AnimatePresence>
            
            <motion.span 
                className="absolute bottom-0 left-0 w-full h-0.5 bg-gradient-to-r from-blue-500 to-indigo-500"
                initial={{ width: 0 }}
                whileHover={{ width: "100%" }}
                transition={{ duration: 0.3 }}
            />
        </motion.button>
    );
}

const rippleKeyframes = `
@keyframes ripple {
  0% { transform: scale(0.5); opacity: 0.6; }
  100% { transform: scale(2); opacity: 0; }
}
`;

if (typeof document !== 'undefined') {
    const style = document.createElement('style');
    style.innerHTML = rippleKeyframes;
    document.head.appendChild(style);
}
