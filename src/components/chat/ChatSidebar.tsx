import React, { useState } from 'react';

interface Conversation {
  id: string;
  title: string;
  lastMessage: string;
  timestamp: Date;
}

interface ChatSidebarProps {
  conversations: Conversation[];
  activeConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onNewConversation: () => void;
  onDeleteConversation: (id: string) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}

const ChatSidebar: React.FC<ChatSidebarProps> = ({
  conversations,
  activeConversationId,
  onSelectConversation,
  onNewConversation,
  onDeleteConversation,
  isCollapsed,
  onToggleCollapse,
}) => {
  const [hoveredConversation, setHoveredConversation] = useState<string | null>(null);

  if (isCollapsed) {
    return (
      <div className="w-12 bg-gray-900 flex flex-col items-center py-4">
        <button
          onClick={onToggleCollapse}
          className="p-2 text-gray-400 hover:text-white transition-colors"
          title="Expand sidebar"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 12h18m-9-9l9 9-9 9"/>
          </svg>
        </button>
        <button
          onClick={onNewConversation}
          className="mt-4 p-2 text-gray-400 hover:text-white transition-colors"
          title="New conversation"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 5v14m-7-7h14"/>
          </svg>
        </button>
      </div>
    );
  }

  return (
    <div className="w-64 bg-gray-900 flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-gray-700">
        <div className="flex items-center justify-between">
          <h2 className="text-white font-semibold">Conversations</h2>
          <button
            onClick={onToggleCollapse}
            className="p-1 text-gray-400 hover:text-white transition-colors"
            title="Collapse sidebar"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 12H3m18-9l-9 9 9 9"/>
            </svg>
          </button>
        </div>
        <button
          onClick={onNewConversation}
          className="w-full mt-3 px-3 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded-md text-sm font-medium transition-colors flex items-center justify-center space-x-2"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 5v14m-7-7h14"/>
          </svg>
          <span>New Chat</span>
        </button>
      </div>

      {/* Conversations List */}
      <div className="flex-1 overflow-y-auto p-2">
        {conversations.length === 0 ? (
          <div className="text-gray-400 text-sm text-center py-8">
            No conversations yet
          </div>
        ) : (
          conversations.map((conversation) => (
            <div
              key={conversation.id}
              className={`relative group mb-1 rounded-md cursor-pointer transition-colors ${
                activeConversationId === conversation.id
                  ? 'bg-gray-700'
                  : 'hover:bg-gray-800'
              }`}
              onClick={() => onSelectConversation(conversation.id)}
              onMouseEnter={() => setHoveredConversation(conversation.id)}
              onMouseLeave={() => setHoveredConversation(null)}
            >
              <div className="p-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-white text-sm font-medium truncate">
                      {conversation.title}
                    </h3>
                    <p className="text-gray-400 text-xs mt-1 truncate">
                      {conversation.lastMessage}
                    </p>
                    <p className="text-gray-500 text-xs mt-1">
                      {conversation.timestamp.toLocaleDateString()}
                    </p>
                  </div>
                  {hoveredConversation === conversation.id && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteConversation(conversation.id);
                      }}
                      className="ml-2 p-1 text-gray-400 hover:text-red-400 transition-colors"
                      title="Delete conversation"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M3 6h18m-2 0v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6m3 0V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
                        <path d="M10 11v6m4-6v6"/>
                      </svg>
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-gray-700">
        <div className="text-gray-400 text-xs text-center">
          ChatMRR v1.0
        </div>
      </div>
    </div>
  );
};

export default ChatSidebar;
