"use client";
import { Head, Link, router } from '../../lib/inertia-compat';
import { MessageCircle, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';

import { Flash } from '../../components/flash';
import { Nav } from '../../components/nav';

interface User {
    id: number;
    name: string;
    email: string;
}

interface RecentUser {
    user: User;
    unread_count: number;
    last_message: {
        message: string | null;
        attachment_type: string | null;
        created_at: string;
    } | null;
}

interface Props {
    recent_users: RecentUser[];
    all_users: User[];
    status: string | null;
    error: string | null;
}

export default function Index({ recent_users, all_users, status, error }: Props) {
    const [showNewChat, setShowNewChat] = useState(false);
    const [selectedUserId, setSelectedUserId] = useState('');
    const [deleteContactTarget, setDeleteContactTarget] = useState<User | null>(null);

    const handleStartChat = (e: React.SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (selectedUserId) {
            router.visit(`/messages/${parseInt(selectedUserId)}`);
        }
    };

    const formatLastMessage = (recent: RecentUser): string => {
        if (!recent.last_message) {
            return 'No messages yet';
        }
        if (recent.last_message.attachment_type) {
            return recent.last_message.attachment_type === 'image' ? '📷 Image' : '📎 Attachment';
        }
        return recent.last_message.message ?? '';
    };

    return (
        <div className="min-h-screen bg-gray-50">
            <Head title="Messages" />
            <Nav />

            <div className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 py-2 sm:py-10">
                <Flash status={status} error={error} />

                <div className="h-[calc(100dvh-8rem)] min-h-[24rem] bg-white shadow overflow-hidden sm:h-[70vh] sm:rounded-lg">
                    <div className="flex h-full min-h-0">
                        
                        <div className="w-full border-r border-gray-200 flex flex-col md:w-80">
                            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
                                <span className="font-semibold text-gray-900">Conversations</span>
                                <button
                                    onClick={() => setShowNewChat(true)}
                                    className="inline-flex items-center gap-1 px-2 py-1 bg-red-600 text-white rounded text-xs font-medium hover:bg-red-700 transition"
                                >
                                    <Plus size={14} />
                                    New
                                </button>
                            </div>

                            <div className="flex-1 overflow-y-auto">
                                {recent_users.length === 0 ? (
                                    <div className="p-4 text-center text-sm text-gray-500">
                                        <MessageCircle size={32} className="mx-auto mb-2 opacity-30" />
                                        No conversations yet.
                                        <br />
                                        Start one below.
                                    </div>
                                ) : (
                                    recent_users.map(({ user, unread_count, last_message }) => (
                                        <div
                                            key={user.id}
                                            className="group/contact flex items-center gap-3 px-4 py-3 hover:bg-gray-50 border-b border-gray-100 transition"
                                        >
                                            <Link
                                                href={`/messages/${user.id}`}
                                                className="flex items-center gap-3 flex-1 min-w-0"
                                            >
                                                <div className="w-9 h-9 rounded-full bg-red-100 flex items-center justify-center shrink-0">
                                                    <span className="text-red-700 font-semibold text-sm">
                                                        {user.name.charAt(0).toUpperCase()}
                                                    </span>
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-sm font-medium text-gray-900 truncate">
                                                            {user.name}
                                                        </span>
                                                        {unread_count > 0 && (
                                                            <span className="ml-1 inline-flex items-center justify-center w-5 h-5 rounded-full bg-red-600 text-white text-xs font-bold shrink-0">
                                                                {unread_count}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="text-xs text-gray-400 truncate mt-0.5">
                                                        {formatLastMessage({ user, unread_count, last_message })}
                                                    </p>
                                                </div>
                                            </Link>

                                            
                                            <button
                                                onClick={() => setDeleteContactTarget(user)}
                                                className="shrink-0 rounded p-2 text-gray-400 transition hover:bg-red-50 hover:text-red-500 md:p-1 md:opacity-0 md:group-hover/contact:opacity-100"
                                                title="Delete conversation"
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        
                        <div className="hidden flex-1 flex-col items-center justify-center text-gray-400 md:flex">
                            <MessageCircle size={48} className="mb-3 opacity-30" />
                            <h2 className="text-lg font-medium text-gray-500">Your messages</h2>
                            <p className="text-sm mt-1">Select a conversation or start a new one.</p>
                        </div>
                    </div>
                </div>
            </div>

            
            {deleteContactTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
                    <div className="bg-white rounded-lg shadow-xl w-full max-w-sm mx-4 p-6">
                        <h3 className="text-base font-semibold text-gray-900 mb-1">
                            Remove conversation with {deleteContactTarget.name}?
                        </h3>
                        <p className="text-sm text-gray-500 mb-4">
                            This clears the entire thread from your view and removes them from your list.
                        </p>
                        <div className="flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setDeleteContactTarget(null)}
                                className="px-4 py-2 text-sm text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50 transition"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setDeleteContactTarget(null);
                                    router.delete(
                                        `/api/message-conversations/${deleteContactTarget.id}`,
                                    );
                                }}
                                className="px-4 py-2 text-sm text-white bg-red-600 rounded-md hover:bg-red-700 transition"
                            >
                                Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}

            
            {showNewChat && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
                    <div className="bg-white rounded-lg shadow-xl w-full max-w-sm mx-4 p-6">
                        <h3 className="text-lg font-semibold text-gray-900 mb-4">New Message</h3>
                        <form onSubmit={handleStartChat}>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Select person</label>
                            <select
                                value={selectedUserId}
                                onChange={(e) => setSelectedUserId(e.target.value)}
                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                                required
                            >
                                <option value="" disabled>
                                    Choose a person…
                                </option>
                                {all_users.map((u) => (
                                    <option key={u.id} value={u.id}>
                                        {u.name}
                                    </option>
                                ))}
                            </select>
                            <div className="flex justify-end gap-2 mt-4">
                                <button
                                    type="button"
                                    onClick={() => setShowNewChat(false)}
                                    className="px-4 py-2 text-sm text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50 transition"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 text-sm text-white bg-red-600 rounded-md hover:bg-red-700 transition"
                                >
                                    Start chat
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
