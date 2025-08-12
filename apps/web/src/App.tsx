import { useEffect, useState } from 'react';
import { supabase } from './supabaseClient';

interface Message {
    id: string;
    sender_name: string;
    content: string;
    created_at: string;
}

function App() {
    const [messages, setMessages] = useState<Message[]>([]);
    const [newMessage, setNewMessage] = useState('');

    // Nachrichten laden + Realtime-Updates abonnieren
    useEffect(() => {
        supabase
            .from('messages')
            .select('*')
            .order('created_at', { ascending: true })
            .then(({ data, error }) => {
                if (error) {
                    console.error(error);
                } else {
                    setMessages(data || []);
                }
            });

        const subscription = supabase
            .channel('public:messages')
            .on(
                'postgres_changes',
                { event: 'INSERT', schema: 'public', table: 'messages' },
                (payload) => {
                    setMessages((prev) => [...prev, payload.new as Message]);
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(subscription);
        };
    }, []);

    // Nachricht senden
    async function sendMessage() {
        if (!newMessage.trim()) return;
        const { error } = await supabase.from('messages').insert([
            {
                sender_id: '00000000-0000-0000-0000-000000000000', // Platzhalter
                sender_name: 'Gast', // Später durch Login ersetzen
                content: newMessage.trim(),
            },
        ]);
        if (error) {
            console.error(error);
        } else {
            setNewMessage('');
        }
    }

    return (
        <div style={{ padding: '20px', maxWidth: 600, margin: '0 auto' }}>
            <h1>Chat Nachrichten</h1>
            <ul style={{ listStyle: 'none', padding: 0 }}>
                {messages.map((msg) => (
                    <li key={msg.id} style={{ marginBottom: '8px' }}>
                        <strong>{msg.sender_name || 'Unbekannt'}:</strong> {msg.content}
                    </li>
                ))}
            </ul>
            <div style={{ marginTop: '20px', display: 'flex', gap: '10px' }}>
                <input
                    type="text"
                    placeholder="Nachricht eingeben..."
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    style={{ flex: 1, padding: '8px' }}
                />
                <button onClick={sendMessage} style={{ padding: '8px 16px' }}>
                    Senden
                </button>
            </div>
        </div>
    );
}

export default App;
