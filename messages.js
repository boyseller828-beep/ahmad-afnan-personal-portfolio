/* =========================================
   SELLER BOY - REAL-TIME MESSAGING
   ========================================= */

let activeChatId = null;
let currentRecipient = null;
let messageUnsubscribe = null;

document.addEventListener('DOMContentLoaded', () => {
    if (!currentUser) {
        window.location.href = 'index.html';
        return;
    }

    loadChatList();

    // Event Listeners
    document.getElementById('chatForm')?.addEventListener('submit', sendMessage);
    
    // Check if we came here with a specific recipient (from Contact Seller)
    const urlParams = new URLSearchParams(window.location.search);
    const targetUserId = urlParams.get('to');
    if (targetUserId) {
        startChatWith(targetUserId);
    }
});

// --- LOAD CHAT LIST ---
function loadChatList() {
    const chatListEl = document.getElementById('chatList');
    if (!chatListEl || !isFirebaseReady()) {
        chatListEl.innerHTML = '<div class="text-secondary py-8 text-center">Messaging requires Firebase.</div>';
        return;
    }

    // Listen for chats where the current user is a participant
    window.sb_firebase.db.collection('chats')
        .where('participants', 'array-contains', currentUser.id)
        .orderBy('lastMessageAt', 'desc')
        .onSnapshot(snap => {
            if (snap.empty) {
                chatListEl.innerHTML = '<div class="text-secondary py-8 text-center">No conversations yet.</div>';
                return;
            }

            chatListEl.innerHTML = '';
            snap.forEach(doc => {
                const chat = doc.data();
                const otherParticipant = chat.participantNames.find(n => n.id !== currentUser.id);
                
                const div = document.createElement('div');
                div.className = `chat-list-item ${activeChatId === doc.id ? 'active' : ''}`;
                div.innerHTML = `
                    <div style="width: 45px; height: 45px; border-radius: 50%; background: var(--accent-secondary); flex-shrink: 0;"></div>
                    <div style="flex:1; overflow: hidden;">
                        <h4 style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${otherParticipant.name}</h4>
                        <p class="text-xs text-secondary" style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${chat.lastMessage || 'Start a conversation...'}</p>
                    </div>
                `;
                div.onclick = () => selectChat(doc.id, otherParticipant);
                chatListEl.appendChild(div);
            });
        });
}

// --- SELECT CHAT ---
function selectChat(chatId, recipient) {
    activeChatId = chatId;
    currentRecipient = recipient;

    // Update UI
    document.getElementById('noChatSelected').style.display = 'none';
    document.getElementById('chatInterface').style.display = 'flex';
    document.getElementById('activeChatName').innerText = recipient.name;
    
    const listItems = document.querySelectorAll('.chat-list-item');
    listItems.forEach(item => item.classList.remove('active'));
    // (Actual DOM element selection handled by loadChatList refresh)

    // Listen for messages
    if (messageUnsubscribe) messageUnsubscribe();
    
    const chatWindow = document.getElementById('chatWindow');
    chatWindow.innerHTML = '<div class="text-center py-4 opacity-50">Loading messages...</div>';

    messageUnsubscribe = window.sb_firebase.db.collection('chats').doc(chatId)
        .collection('messages')
        .orderBy('createdAt', 'asc')
        .onSnapshot(snap => {
            chatWindow.innerHTML = '';
            snap.forEach(doc => {
                const msg = doc.data();
                const isSent = msg.senderId === currentUser.id;
                
                const div = document.createElement('div');
                div.className = `message ${isSent ? 'sent' : 'received'}`;
                div.innerText = msg.text;
                chatWindow.appendChild(div);
            });
            chatWindow.scrollTop = chatWindow.scrollHeight;
        });
}

// --- SEND MESSAGE ---
async function sendMessage(e) {
    e.preventDefault();
    const input = document.getElementById('msgInput');
    const text = input.value.trim();
    
    if (!text || !activeChatId) return;

    const messageData = {
        text,
        senderId: currentUser.id,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
    };

    input.value = '';

    try {
        // Add message to subcollection
        await window.sb_firebase.db.collection('chats').doc(activeChatId)
            .collection('messages').add(messageData);

        // Update parent chat doc
        await window.sb_firebase.db.collection('chats').doc(activeChatId).update({
            lastMessage: text,
            lastMessageAt: firebase.firestore.FieldValue.serverTimestamp()
        });
    } catch (error) {
        console.error("Error sending message:", error);
        showToast("Failed to send message.");
    }
}

// --- START NEW CHAT ---
async function startChatWith(userId) {
    if (!isFirebaseReady()) return;

    try {
        // Check if chat already exists
        const existing = await window.sb_firebase.db.collection('chats')
            .where('participants', 'array-contains', currentUser.id)
            .get();
        
        let targetChat = existing.docs.find(doc => doc.data().participants.includes(userId));

        if (targetChat) {
            const data = targetChat.data();
            const recipient = data.participantNames.find(n => n.id === userId);
            selectChat(targetChat.id, recipient);
        } else {
            // Fetch recipient name
            const userDoc = await window.sb_firebase.db.collection('users').doc(userId).get();
            if (!userDoc.exists) return;
            const userData = userDoc.data();

            // Create new chat doc
            const newChat = {
                participants: [currentUser.id, userId],
                participantNames: [
                    { id: currentUser.id, name: currentUser.name },
                    { id: userId, name: userData.name }
                ],
                lastMessage: '',
                lastMessageAt: firebase.firestore.FieldValue.serverTimestamp()
            };

            const docRef = await window.sb_firebase.db.collection('chats').add(newChat);
            selectChat(docRef.id, { id: userId, name: userData.name });
        }
    } catch (error) {
        console.error("Error starting chat:", error);
    }
}
