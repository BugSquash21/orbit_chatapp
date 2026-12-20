const socket = io(location.port === '5500'
    ? `${location.protocol}//${location.hostname}:5000`
    : undefined);
const form = document.getElementById('send-container');
const messageInput = document.getElementById('messageInp');
const messageContainer = document.getElementById('messages');
const welcomeCard = document.getElementById('welcome-card');
const joinForm = document.getElementById('join-form');
const joinOverlay = document.getElementById('join-overlay');
const nameInput = document.getElementById('nameInp');
const joinPreview = document.getElementById('join-preview');
const joinButton = document.getElementById('join-button');
const joinButtonLabel = joinButton.querySelector('.join-button-label');
const joinButtonIcon = joinButton.querySelector('.join-button-icon');
const avatarOptions = [...document.querySelectorAll('.avatar-option')];
const currentUser = document.getElementById('current-user');
const userAvatar = document.querySelector('.avatar-you');
const connectionStatus = document.getElementById('connection-status');
const connectionLabel = document.getElementById('connection-label');
const sendButton = form.querySelector('button[type="submit"]');
const typingIndicator = document.getElementById('typing-indicator');
const typingLabel = document.getElementById('typing-label');
const jumpLatestButton = document.getElementById('jump-latest');
const emojiPicker = document.getElementById('emoji-picker');
const commandMenu = document.getElementById('command-menu');
const suggestionTray = document.getElementById('suggestion-tray');
const presenceStack = document.getElementById('presence-stack');
const privateRoomTools = document.getElementById('private-room-tools');
const createPrivateRoomButton = document.getElementById('create-private-room');
const privateRoomCodeWrap = document.getElementById('private-room-code-wrap');
const privateRoomCodeText = document.getElementById('private-room-code');
const closePrivateRoomButton = document.getElementById('close-private-room');
const privateRoomJoinForm = document.getElementById('private-room-join-form');
const privateRoomCodeInput = document.getElementById('private-room-code-input');
const requestPrivateRoomButton = document.getElementById('request-private-room');
const privateRoomFeedback = document.getElementById('private-room-feedback');
const privateRoomRequest = document.getElementById('private-room-request');
const privateRoomRequester = document.getElementById('private-room-requester');
const approvePrivateRoomButton = document.getElementById('approve-private-room');
const declinePrivateRoomButton = document.getElementById('decline-private-room');
const privateChatStrip = document.getElementById('private-chat-strip');
const privateChatPeer = document.getElementById('private-chat-peer');
const leavePrivateChatButton = document.getElementById('leave-private-chat');
const chatRoomTitle = document.getElementById('chat-room-title');
const chatRoomDescription = document.getElementById('chat-room-description');
const chatHeader = document.querySelector('.chat-header');
const html = document.documentElement;

const reactionEmojis = ['❤️', '🔥', '😂', '👍', '😮'];
const pickerEmojis = ['😀', '😂', '🥰', '😍', '😊', '😉', '🤔', '😮', '😭', '🙌', '👏', '👍', '❤️', '🔥', '✨', '🎉', '🙏', '💯'];
const commands = [
    { command: '/shrug', description: 'Send a shrug' },
    { command: '/giphy', description: 'Search for a GIF' },
    { command: '/poll', description: 'Start a poll' }
];

const messagesById = new Map();
const reactionsByMessage = new Map();
const reactionByUser = new Map();
const typingUsers = new Map();

let name = '';
let hasJoined = false;
let onlineUsers = [];
let createdPrivateRoomCode = '';
let pendingPrivateRequesterId = '';
let hasPendingPrivateRequest = false;
let activePrivateRoom = null;
let typingTimer;
let typingActive = false;
let soundMuted = false;
let audioContext;
const loungeTitle = chatRoomTitle.textContent;
const loungeDescription = chatRoomDescription.textContent;
const availableAvatars = avatarOptions.map((option) => option.dataset.avatar);
const storedAvatar = localStorage.getItem('orbit-avatar');
let selectedAvatar = availableAvatars.includes(storedAvatar) ? storedAvatar : availableAvatars[0];

if (window.matchMedia('(max-width: 680px)').matches) {
    privateRoomTools.open = false;
}

const positionPrivateRoomPanel = () => {
    if (window.matchMedia('(max-width: 680px)').matches) {
        const panelTop = Math.ceil(chatHeader.getBoundingClientRect().bottom + 8);
        privateRoomTools.style.setProperty('--private-room-top', `${panelTop}px`);
    } else {
        privateRoomTools.style.removeProperty('--private-room-top');
    }
};

privateRoomTools.addEventListener('toggle', () => {
    if (privateRoomTools.open) {
        positionPrivateRoomPanel();
    }
});

window.addEventListener('resize', () => {
    if (privateRoomTools.open) {
        positionPrivateRoomPanel();
    }
});

const selectAvatar = (avatar) => {
    selectedAvatar = avatar;
    avatarOptions.forEach((option) => {
        const isSelected = option.dataset.avatar === avatar;
        option.classList.toggle('is-selected', isSelected);
        option.setAttribute('aria-pressed', String(isSelected));
    });
    localStorage.setItem('orbit-avatar', avatar);
};

const updateJoinPreview = () => {
    const enteredName = nameInput.value.trim();
    joinPreview.textContent = enteredName
        ? `Hey ${enteredName} 👋, ready to orbit?`
        : 'Hey there 👋, ready to orbit?';
    const canJoin = enteredName.length >= 2;
    joinButton.disabled = !canJoin;
    joinButton.classList.toggle('is-ready', canJoin);
};

selectAvatar(selectedAvatar);
updateJoinPreview();

const makeId = () => {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
        return window.crypto.randomUUID();
    }

    return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

const getInitial = (sender) => {
    const trimmedName = sender.trim();
    return trimmedName ? Array.from(trimmedName)[0].toUpperCase() : '?';
};

const getAvatarColor = (userName) => {
    const normalizedName = userName.trim().toLowerCase();
    if (normalizedName === 'ayushman') {
        return '#0D9488';
    }
    if (normalizedName === 'admin') {
        return '#F97316';
    }

    let hash = 0;
    for (const character of normalizedName) {
        hash = (hash * 31 + character.codePointAt(0)) >>> 0;
    }
    return `hsl(${hash % 360} 68% 42%)`;
};

const setAvatarColor = (avatar, userName) => {
    avatar.style.setProperty('--avatar-color', getAvatarColor(userName));
};

const isNearLatest = () => messageContainer.scrollHeight - messageContainer.scrollTop - messageContainer.clientHeight < 120;

const scrollToLatest = (behavior = 'smooth') => {
    messageContainer.scrollTo({ top: messageContainer.scrollHeight, behavior });
};

const updateJumpButton = () => {
    const hasChatHistory = messageContainer.querySelector('.message-row, .system-message');
    const awayFromLatest = Boolean(hasChatHistory) && !isNearLatest();
    jumpLatestButton.classList.toggle('is-visible', awayFromLatest);
    jumpLatestButton.setAttribute('aria-hidden', String(!awayFromLatest));
};

const updatePrivateRoomControls = () => {
    const canUsePrivateRooms = socket.connected && hasJoined && !activePrivateRoom;
    createPrivateRoomButton.disabled = !canUsePrivateRooms || Boolean(createdPrivateRoomCode);
    privateRoomCodeInput.disabled = !canUsePrivateRooms || Boolean(createdPrivateRoomCode) || hasPendingPrivateRequest;
    requestPrivateRoomButton.disabled = !canUsePrivateRooms || Boolean(createdPrivateRoomCode) || hasPendingPrivateRequest;
    createPrivateRoomButton.hidden = Boolean(createdPrivateRoomCode);
    privateRoomCodeWrap.hidden = !createdPrivateRoomCode;
    closePrivateRoomButton.disabled = !socket.connected;
};

const setConnectionStatus = (connected) => {
    connectionStatus.classList.toggle('is-connected', connected);
    connectionStatus.classList.toggle('is-disconnected', !connected);
    connectionLabel.textContent = connected ? 'Connected' : 'Reconnecting';
    messageInput.disabled = !connected || !hasJoined;
    sendButton.disabled = !connected || !hasJoined;
    document.getElementById('emoji-trigger').disabled = !connected || !hasJoined;
    document.querySelector('.online-pulse').classList.toggle('is-offline', !connected);
    updatePrivateRoomControls();
};

const renderPresence = (names) => {
    const uniqueNames = [...new Set(names.filter(Boolean))].slice(0, 4);
    presenceStack.replaceChildren();

    uniqueNames.forEach((userName, index) => {
        const avatar = document.createElement('span');
        avatar.className = 'presence-avatar';
        setAvatarColor(avatar, userName);
        avatar.textContent = getInitial(userName);
        avatar.title = userName;
        avatar.setAttribute('aria-label', userName);
        presenceStack.append(avatar);
    });

    presenceStack.setAttribute('aria-label', `${uniqueNames.length} people connected`);
}

const ensureDateDivider = () => {
    let divider = messageContainer.querySelector('.date-divider');
    if (!divider) {
        divider = document.createElement('div');
        divider.className = 'date-divider';
        divider.innerHTML = '<span>Today</span>';
        messageContainer.insertBefore(divider, messageContainer.firstChild);
    }
};

const appendNotice = (message) => {
    const shouldFollow = isNearLatest();
    welcomeCard.remove();
    ensureDateDivider();

    const notice = document.createElement('div');
    notice.className = 'system-message';
    notice.textContent = message;
    messageContainer.insertBefore(notice, typingIndicator);

    if (shouldFollow) {
        scrollToLatest();
    }
};

const resetMessageTimeline = (isPrivate) => {
    messagesById.clear();
    reactionsByMessage.clear();
    reactionByUser.clear();
    typingUsers.clear();
    typingIndicator.hidden = true;
    typingLabel.textContent = '';
    welcomeCard.querySelector('h2').textContent = isPrivate ? 'Your private space.' : 'This is your space.';
    welcomeCard.querySelector('p').innerHTML = isPrivate
        ? 'Only you two can see this conversation.'
        : 'Drop a message, share a thought, or just say hi.<br>Someone might be glad you did.';
    messageContainer.replaceChildren(welcomeCard, typingIndicator, jumpLatestButton);
    updateJumpButton();
};

const enterPrivateChat = ({ peerName, isCreator }) => {
    activePrivateRoom = { peerName, isCreator };
    privateChatPeer.textContent = peerName;
    privateChatStrip.hidden = false;
    leavePrivateChatButton.textContent = isCreator ? 'End private room' : 'Leave chat';
    chatRoomTitle.textContent = 'Private chat';
    chatRoomDescription.textContent = `One-to-one with ${peerName}`;
    privateRoomRequest.hidden = true;
    pendingPrivateRequesterId = '';
    hasPendingPrivateRequest = false;
    privateRoomFeedback.textContent = `Connected with ${peerName}.`;
    resetMessageTimeline(true);
    renderPresence([name, peerName]);
    updatePrivateRoomControls();
};

const returnToLounge = (notice) => {
    activePrivateRoom = null;
    privateChatStrip.hidden = true;
    chatRoomTitle.textContent = loungeTitle;
    chatRoomDescription.textContent = loungeDescription;
    typingActive = false;
    resetMessageTimeline(false);
    renderPresence(onlineUsers);
    updatePrivateRoomControls();
    if (notice) {
        appendNotice(notice);
    }
};

const clearPrivateRoomPanel = (feedback = '') => {
    createdPrivateRoomCode = '';
    pendingPrivateRequesterId = '';
    hasPendingPrivateRequest = false;
    privateRoomCodeText.textContent = '';
    privateRoomRequester.textContent = '';
    privateRoomRequest.hidden = true;
    privateRoomFeedback.textContent = feedback;
    updatePrivateRoomControls();
};

const playMessageSound = () => {
    if (soundMuted || !audioContext) {
        return;
    }

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const now = audioContext.currentTime;

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(740, now);
    oscillator.frequency.exponentialRampToValueAtTime(520, now + 0.075);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.035, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.12);
};

const renderReactions = (messageId, row) => {
    let reactionBar = row.querySelector('.reaction-bar');
    if (!reactionBar) {
        reactionBar = document.createElement('div');
        reactionBar.className = 'reaction-bar';
        row.querySelector('.message-content').append(reactionBar);
    }

    reactionBar.replaceChildren();
    const reactions = reactionsByMessage.get(messageId);
    if (!reactions) {
        reactionBar.remove();
        return;
    }

    reactions.forEach((users, emoji) => {
        if (users.size === 0) {
            return;
        }

        const chip = document.createElement('span');
        chip.className = 'reaction-chip';
        chip.textContent = `${emoji} ${users.size}`;
        chip.title = [...users].join(', ');
        if (users.has(name)) {
            chip.classList.add('is-mine');
        }
        reactionBar.append(chip);
    });

    if (!reactionBar.childElementCount) {
        reactionBar.remove();
    }
};

const applyReaction = ({ messageId, emoji, sender, action }) => {
    const row = messagesById.get(messageId);
    if (!row || !reactionEmojis.includes(emoji) || !sender) {
        return;
    }

    let userReactions = reactionByUser.get(messageId);
    if (!userReactions) {
        userReactions = new Map();
        reactionByUser.set(messageId, userReactions);
    }

    let reactions = reactionsByMessage.get(messageId);
    if (!reactions) {
        reactions = new Map();
        reactionsByMessage.set(messageId, reactions);
    }

    const previousEmoji = userReactions.get(sender);
    if (previousEmoji) {
        const previousUsers = reactions.get(previousEmoji);
        previousUsers.delete(sender);
        if (!previousUsers.size) {
            reactions.delete(previousEmoji);
        }
    }

    if (action === 'remove') {
        if (previousEmoji === emoji) {
            userReactions.delete(sender);
        }
    } else {
        userReactions.set(sender, emoji);
        if (!reactions.has(emoji)) {
            reactions.set(emoji, new Set());
        }
        reactions.get(emoji).add(sender);
        row.classList.remove('reaction-pop');
        requestAnimationFrame(() => row.classList.add('reaction-pop'));
    }

    renderReactions(messageId, row);
};

const burstReaction = (button) => {
    const offsets = [
        [-12, -13], [0, -18], [13, -12], [17, 2],
        [10, 14], [-5, 17], [-16, 5]
    ];
    const burst = document.createElement('span');
    burst.className = 'reaction-burst';
    burst.setAttribute('aria-hidden', 'true');

    offsets.forEach(([x, y]) => {
        const particle = document.createElement('i');
        particle.style.setProperty('--particle-x', `${x}px`);
        particle.style.setProperty('--particle-y', `${y}px`);
        burst.append(particle);
    });

    button.append(burst);
    burst.addEventListener('animationend', () => burst.remove(), { once: true });
};

const positionReactionPicker = (row, picker) => {
    const messageRect = row.querySelector('.message-bubble').getBoundingClientRect();
    const pickerRect = picker.getBoundingClientRect();
    const left = Math.max(8, Math.min(messageRect.left, window.innerWidth - pickerRect.width - 8));
    const top = Math.max(8, messageRect.top - pickerRect.height - 8);
    picker.style.left = `${left}px`;
    picker.style.top = `${top}px`;
};

const addReactionPicker = (row, messageId) => {
    const picker = document.createElement('div');
    picker.className = 'reaction-picker';
    picker.setAttribute('aria-label', 'React to message');
    let pressTimer;
    let pressStart;

    reactionEmojis.forEach((emoji) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = emoji;
        button.setAttribute('aria-label', `React with ${emoji}`);
        button.addEventListener('click', () => {
            burstReaction(button);
            const previousEmoji = reactionByUser.get(messageId)?.get(name);
            const action = previousEmoji === emoji ? 'remove' : 'set';
            applyReaction({ messageId, emoji, sender: name, action });
            socket.emit('message-reaction', { messageId, emoji, action });
            row.classList.remove('is-reaction-picker-open');
        });
        picker.append(button);
    });

    row.querySelector('.message-content').append(picker);

    const clearPressTimer = () => {
        window.clearTimeout(pressTimer);
        pressTimer = undefined;
    };

    const bubble = row.querySelector('.message-bubble');
    bubble.addEventListener('pointerdown', (event) => {
        if (event.button !== 0) {
            return;
        }

        clearPressTimer();
        pressStart = { x: event.clientX, y: event.clientY };
        pressTimer = window.setTimeout(() => {
            row.classList.add('is-reaction-picker-open');
            positionReactionPicker(row, picker);
            pressTimer = undefined;
        }, 1000);
    });
    bubble.addEventListener('pointermove', (event) => {
        if (!pressStart) {
            return;
        }
        if (Math.hypot(event.clientX - pressStart.x, event.clientY - pressStart.y) > 10) {
            clearPressTimer();
            pressStart = undefined;
        }
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((eventName) => {
        bubble.addEventListener(eventName, () => {
            clearPressTimer();
            pressStart = undefined;
        });
    });
    bubble.addEventListener('contextmenu', (event) => event.preventDefault());
};

const appendMessage = (sender, message, isMine, id = makeId()) => {
    const shouldFollow = isMine || isNearLatest();
    welcomeCard.remove();
    ensureDateDivider();

    const row = document.createElement('article');
    row.className = `message-row${isMine ? ' mine' : ''}`;
    row.dataset.messageId = id;

    const avatar = document.createElement('div');
    avatar.className = 'avatar';
    setAvatarColor(avatar, sender);
    avatar.setAttribute('aria-hidden', 'true');
    avatar.textContent = isMine ? selectedAvatar : getInitial(sender);
    if (isMine) {
        avatar.classList.add('has-picked-avatar');
    }

    const content = document.createElement('div');
    content.className = 'message-content';

    const meta = document.createElement('div');
    meta.className = 'message-meta';

    const senderName = document.createElement('span');
    senderName.className = 'message-name';
    senderName.textContent = sender;

    const time = document.createElement('time');
    time.className = 'message-time';
    time.dateTime = new Date().toISOString();
    time.textContent = new Intl.DateTimeFormat([], {
        hour: 'numeric',
        minute: '2-digit'
    }).format(new Date());

    const bubble = document.createElement('div');
    bubble.className = 'message-bubble';
    bubble.textContent = message;

    meta.append(senderName, time);
    content.append(meta, bubble);
    row.append(avatar, content);
    addReactionPicker(row, id);
    messageContainer.insertBefore(row, typingIndicator);
    messagesById.set(id, row);

    if (shouldFollow) {
        scrollToLatest();
    }
};

const updateTypingIndicator = () => {
    const activeNames = [...typingUsers.values()].filter((userName) => userName !== name);
    typingIndicator.hidden = activeNames.length === 0;
    if (activeNames.length === 1) {
        typingLabel.textContent = `${activeNames[0]} is typing`;
    } else if (activeNames.length > 1) {
        typingLabel.textContent = `${activeNames.length} people are typing`;
    } else {
        typingLabel.textContent = '';
    }

    if (activeNames.length && isNearLatest()) {
        scrollToLatest();
    }
};

const emitTyping = (isTyping) => {
    if (!hasJoined || !socket.connected || typingActive === isTyping) {
        return;
    }
    typingActive = isTyping;
    socket.emit('typing', { isTyping });
};

const resizeComposer = () => {
    messageInput.style.height = 'auto';
    const lineHeight = Number.parseFloat(getComputedStyle(messageInput).lineHeight) || 20;
    messageInput.style.height = `${Math.min(messageInput.scrollHeight, lineHeight * 3)}px`;
    messageInput.classList.toggle('has-content', Boolean(messageInput.value.trim()));
    messageInput.closest('.composer-field').classList.toggle('has-content', Boolean(messageInput.value.trim()));
    sendButton.classList.toggle('is-ready', Boolean(messageInput.value.trim()));
};

const closeFloatingMenus = (except) => {
    if (except !== emojiPicker) {
        emojiPicker.hidden = true;
    }
    if (except !== commandMenu) {
        commandMenu.hidden = true;
    }
    if (except !== suggestionTray) {
        suggestionTray.hidden = true;
    }
};

const insertAtCursor = (text) => {
    const start = messageInput.selectionStart;
    const end = messageInput.selectionEnd;
    messageInput.setRangeText(text, start, end, 'end');
    messageInput.focus();
    resizeComposer();
    messageInput.dispatchEvent(new Event('input', { bubbles: true }));
};

const renderEmojiPicker = () => {
    emojiPicker.replaceChildren();
    pickerEmojis.forEach((emoji) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = emoji;
        button.setAttribute('aria-label', `Insert ${emoji}`);
        button.addEventListener('click', () => {
            insertAtCursor(emoji);
            emojiPicker.hidden = true;
        });
        emojiPicker.append(button);
    });
};

const renderCommandMenu = () => {
    const matchingCommands = commands.filter(({ command }) => command.startsWith(messageInput.value.trim().split(/\s/)[0]));
    commandMenu.replaceChildren();

    if (!messageInput.value.startsWith('/') || !matchingCommands.length) {
        commandMenu.hidden = true;
        return;
    }

    matchingCommands.forEach(({ command, description }) => {
        const option = document.createElement('button');
        option.type = 'button';
        option.className = 'command-option';
        option.innerHTML = `<span class="command-name"></span><span class="command-description"></span>`;
        option.querySelector('.command-name').textContent = command;
        option.querySelector('.command-description').textContent = description;
        option.addEventListener('click', () => {
            messageInput.value = `${command} `;
            messageInput.focus();
            resizeComposer();
            commandMenu.hidden = true;
        });
        commandMenu.append(option);
    });

    closeFloatingMenus(commandMenu);
    commandMenu.hidden = false;
};

const makeSuggestions = () => {
    const recentMessage = [...messageContainer.querySelectorAll('.message-bubble')]
        .at(-1)?.textContent?.trim() || 'the conversation';
    const shortContext = recentMessage.length > 48 ? `${recentMessage.slice(0, 45)}...` : recentMessage;
    const normalized = recentMessage.toLowerCase();

    if (normalized.includes('?')) {
        return [
            `Great question — let me think about it.`,
            `The short answer? I'm glad you asked 😄`,
            `I have a thought on that: tell me more!`
        ];
    }
    if (/\b(hello|hi|hey)\b/.test(normalized)) {
        return ['Hey! So glad you stopped by 👋', 'Hi hi! How is your day going?', 'Well hello there 😊'];
    }
    if (/\b(lol|haha|😂|joke|funny)\b/.test(normalized)) {
        return ['Okay, you got me 😂', 'I am absolutely stealing that one.', 'That made my day, not gonna lie 😄'];
    }
    return [
        `“${shortContext}” — okay, tell me more 👀`,
        `I love where this is going 😄`,
        `Wait, that's actually a great point.`
    ];
};

const showSuggestions = () => {
    const suggestions = makeSuggestions();
    suggestionTray.replaceChildren();
    suggestions.forEach((suggestion) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'suggestion-option';
        button.textContent = suggestion;
        button.addEventListener('click', () => {
            messageInput.value = suggestion;
            resizeComposer();
            suggestionTray.hidden = true;
            messageInput.focus();
        });
        suggestionTray.append(button);
    });
    closeFloatingMenus(suggestionTray);
    suggestionTray.hidden = false;
};

const flashSentButton = () => {
    sendButton.classList.remove('is-sent');
    requestAnimationFrame(() => sendButton.classList.add('is-sent'));
    window.setTimeout(() => sendButton.classList.remove('is-sent'), 520);
};

const sendMessage = () => {
    let message = messageInput.value.trim();
    if (!message || !hasJoined || !socket.connected) {
        return;
    }

    if (message === '/shrug') {
        message = '¯\\_(ツ)_/¯';
    } else if (message.startsWith('/poll ')) {
        message = `📊 Poll: ${message.slice(6).trim()}`;
    } else if (message.startsWith('/giphy ')) {
        message = `🎞️ GIF search: ${message.slice(7).trim()}`;
    }

    const messageId = makeId();
    appendMessage(name, message, true, messageId);
    socket.emit('send', { id: messageId, message });
    emitTyping(false);
    clearTimeout(typingTimer);
    messageInput.value = '';
    resizeComposer();
    closeFloatingMenus();
    messageInput.focus();
    flashSentButton();
};

renderEmojiPicker();
setConnectionStatus(socket.connected);
resizeComposer();
updateJumpButton();

socket.on('connect', () => {
    setConnectionStatus(true);
    if (hasJoined) {
        socket.emit('new-user-joined', name);
    }
});

socket.on('disconnect', () => {
    if (activePrivateRoom) {
        returnToLounge('Connection lost. The private room has ended.');
    }
    if (createdPrivateRoomCode || hasPendingPrivateRequest || pendingPrivateRequesterId) {
        clearPrivateRoomPanel('Connection lost. Create or request a room again after reconnecting.');
    }
    setConnectionStatus(false);
    typingActive = false;
    typingUsers.clear();
    updateTypingIndicator();
});

socket.on('users-online', (names) => {
    onlineUsers = Array.isArray(names) ? names : [];
    renderPresence(activePrivateRoom ? [name, activePrivateRoom.peerName] : onlineUsers);
});

joinForm.addEventListener('submit', (event) => {
    event.preventDefault();
    name = nameInput.value.trim();
    if (name.length < 2 || hasJoined) {
        nameInput.focus();
        return;
    }

    hasJoined = true;
    joinButton.disabled = true;
    joinButton.classList.remove('is-ready');
    joinButton.classList.add('is-joining');
    joinButtonLabel.textContent = 'Joining... ✦';
    joinButtonIcon.classList.add('is-loading');

    window.setTimeout(() => {
        currentUser.textContent = name;
        userAvatar.textContent = selectedAvatar;
        userAvatar.classList.add('has-picked-avatar');
        setAvatarColor(userAvatar, name);
        joinOverlay.classList.add('is-hidden');
        privateRoomTools.hidden = false;
        setConnectionStatus(socket.connected);
        if (socket.connected) {
            socket.emit('new-user-joined', name);
        }

        if (window.AudioContext) {
            audioContext = new AudioContext();
        }
        messageInput.focus();
    }, 420);
});

createPrivateRoomButton.addEventListener('click', () => {
    privateRoomFeedback.textContent = 'Creating your room...';
    socket.emit('private-room-create');
});

closePrivateRoomButton.addEventListener('click', () => {
    closePrivateRoomButton.disabled = true;
    privateRoomFeedback.textContent = 'Closing your room...';
    socket.emit('private-room-close');
});

privateRoomJoinForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const code = privateRoomCodeInput.value.trim();
    if (!/^\d{4}$/.test(code)) {
        privateRoomFeedback.textContent = 'Enter a four-digit code.';
        return;
    }

    hasPendingPrivateRequest = true;
    privateRoomFeedback.textContent = 'Request sent. Waiting for the room creator...';
    updatePrivateRoomControls();
    socket.emit('private-room-request', code);
});

approvePrivateRoomButton.addEventListener('click', () => {
    if (!pendingPrivateRequesterId) {
        return;
    }
    approvePrivateRoomButton.disabled = true;
    declinePrivateRoomButton.disabled = true;
    privateRoomFeedback.textContent = 'Approving request...';
    socket.emit('private-room-approve', { requesterId: pendingPrivateRequesterId });
});

declinePrivateRoomButton.addEventListener('click', () => {
    if (!pendingPrivateRequesterId) {
        return;
    }
    socket.emit('private-room-decline', { requesterId: pendingPrivateRequesterId });
    pendingPrivateRequesterId = '';
    privateRoomRequest.hidden = true;
    privateRoomFeedback.textContent = 'Request declined.';
});

leavePrivateChatButton.addEventListener('click', () => {
    if (!activePrivateRoom) {
        return;
    }
    leavePrivateChatButton.disabled = true;
    socket.emit(activePrivateRoom.isCreator ? 'private-room-close' : 'private-room-leave');
});

nameInput.addEventListener('input', updateJoinPreview);

avatarOptions.forEach((option) => {
    option.addEventListener('click', () => selectAvatar(option.dataset.avatar));
});

form.addEventListener('submit', (event) => {
    event.preventDefault();
    sendMessage();
});

messageInput.addEventListener('input', () => {
    resizeComposer();
    renderCommandMenu();

    if (messageInput.value.trim()) {
        emitTyping(true);
        clearTimeout(typingTimer);
        typingTimer = window.setTimeout(() => emitTyping(false), 1200);
    } else {
        clearTimeout(typingTimer);
        emitTyping(false);
    }
});

messageInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
    } else if (event.key === 'Escape') {
        closeFloatingMenus();
    }
});

document.getElementById('emoji-trigger').addEventListener('click', () => {
    const willOpen = emojiPicker.hidden;
    closeFloatingMenus(willOpen ? emojiPicker : null);
    emojiPicker.hidden = !willOpen;
});

document.getElementById('ai-suggest').addEventListener('click', showSuggestions);

document.getElementById('theme-toggle').addEventListener('click', (event) => {
    const nextTheme = html.dataset.theme === 'dark' ? 'light' : 'dark';
    html.dataset.theme = nextTheme;
    event.currentTarget.setAttribute('aria-label', `Switch to ${nextTheme === 'dark' ? 'light' : 'dark'} mode`);
    event.currentTarget.title = `Switch to ${nextTheme === 'dark' ? 'light' : 'dark'} mode`;
    event.currentTarget.querySelector('span').textContent = nextTheme === 'dark' ? '☀' : '☾';
    localStorage.setItem('orbit-theme', nextTheme);
});

const sidebarNote = document.querySelector('.sidebar-note');
sidebarNote.addEventListener('pointermove', (event) => {
    const bounds = sidebarNote.getBoundingClientRect();
    sidebarNote.style.setProperty('--spot-x', `${event.clientX - bounds.left}px`);
    sidebarNote.style.setProperty('--spot-y', `${event.clientY - bounds.top}px`);
});

document.addEventListener('pointermove', (event) => {
    const bounds = sendButton.getBoundingClientRect();
    const centerX = bounds.left + bounds.width / 2;
    const centerY = bounds.top + bounds.height / 2;
    const distance = Math.hypot(event.clientX - centerX, event.clientY - centerY);

    if (distance < 110 && !sendButton.disabled) {
        const strength = (1 - distance / 110) * 5;
        sendButton.style.setProperty('--mag-x', `${(event.clientX - centerX) / 110 * strength}px`);
        sendButton.style.setProperty('--mag-y', `${(event.clientY - centerY) / 110 * strength}px`);
    } else {
        sendButton.style.setProperty('--mag-x', '0px');
        sendButton.style.setProperty('--mag-y', '0px');
    }
});

const savedTheme = localStorage.getItem('orbit-theme');
if (savedTheme === 'dark' || savedTheme === 'light') {
    html.dataset.theme = savedTheme;
    const themeIcon = document.querySelector('#theme-toggle span');
    themeIcon.textContent = savedTheme === 'dark' ? '☀' : '☾';
    document.getElementById('theme-toggle').setAttribute('aria-label', `Switch to ${savedTheme === 'dark' ? 'light' : 'dark'} mode`);
}

const soundToggle = document.getElementById('sound-toggle');
soundToggle.addEventListener('click', () => {
    soundMuted = !soundMuted;
    soundToggle.classList.toggle('is-muted', soundMuted);
    soundToggle.setAttribute('aria-label', soundMuted ? 'Unmute sounds' : 'Mute sounds');
    soundToggle.title = soundMuted ? 'Unmute sounds' : 'Mute sounds';
    soundToggle.querySelector('span').textContent = soundMuted ? '🔇' : '♫';
});

jumpLatestButton.addEventListener('click', () => scrollToLatest());
messageContainer.addEventListener('scroll', updateJumpButton, { passive: true });
messageContainer.addEventListener('scroll', () => {
    messageContainer.querySelectorAll('.message-row').forEach((row) => {
        if (row.classList.contains('is-reaction-picker-open')) {
            const picker = row.querySelector('.reaction-picker');
            if (picker) {
                positionReactionPicker(row, picker);
            }
        }
    });
}, { passive: true });

document.addEventListener('pointerdown', (event) => {
    const targetRow = event.target.closest('.message-row');
    messageContainer.querySelectorAll('.message-row.is-reaction-picker-open').forEach((row) => {
        if (row !== targetRow) {
            row.classList.remove('is-reaction-picker-open');
        }
    });
});

document.addEventListener('click', (event) => {
    if (!event.target.closest('.composer-wrap')) {
        closeFloatingMenus();
    }
});

socket.on('user-joined', (joinedName) => {
    appendNotice(`${joinedName} joined the conversation`);
});

socket.on('user-left', (leftName) => {
    appendNotice(`${leftName} left the conversation`);
});

socket.on('receive', (data) => {
    if (data && typeof data.name === 'string' && typeof data.message === 'string') {
        appendMessage(data.name, data.message, false, data.id || makeId());
        playMessageSound();
    }
});

socket.on('typing', ({ id, name: typingName, isTyping }) => {
    if (!id || !typingName || typingName === name) {
        return;
    }
    if (isTyping) {
        typingUsers.set(id, typingName);
    } else {
        typingUsers.delete(id);
    }
    updateTypingIndicator();
});

socket.on('message-reaction', applyReaction);

socket.on('private-room-created', ({ code } = {}) => {
    if (typeof code !== 'string' || !/^\d{4}$/.test(code)) {
        return;
    }
    createdPrivateRoomCode = code;
    privateRoomCodeText.textContent = code;
    privateRoomFeedback.textContent = 'Share this code. You will approve anyone who requests to join.';
    updatePrivateRoomControls();
});

socket.on('private-room-requested', ({ requesterId, requesterName } = {}) => {
    if (!requesterId || !requesterName) {
        return;
    }
    pendingPrivateRequesterId = requesterId;
    privateRoomRequester.textContent = requesterName;
    privateRoomRequest.hidden = false;
    approvePrivateRoomButton.disabled = false;
    declinePrivateRoomButton.disabled = false;
    privateRoomFeedback.textContent = 'Review the request before letting them in.';
});

socket.on('private-room-request-cancelled', () => {
    pendingPrivateRequesterId = '';
    privateRoomRequest.hidden = true;
    approvePrivateRoomButton.disabled = false;
    declinePrivateRoomButton.disabled = false;
    privateRoomFeedback.textContent = 'The join request was cancelled.';
});

socket.on('private-room-pending', () => {
    hasPendingPrivateRequest = true;
    privateRoomFeedback.textContent = 'Request sent. Waiting for the room creator...';
    updatePrivateRoomControls();
});

socket.on('private-room-joined', (room) => {
    hasPendingPrivateRequest = false;
    privateRoomCodeInput.value = '';
    leavePrivateChatButton.disabled = false;
    enterPrivateChat(room);
});

socket.on('private-room-declined', () => {
    hasPendingPrivateRequest = false;
    privateRoomCodeInput.value = '';
    privateRoomFeedback.textContent = 'The room creator declined your request.';
    updatePrivateRoomControls();
});

socket.on('private-room-error', (message) => {
    hasPendingPrivateRequest = false;
    privateRoomFeedback.textContent = typeof message === 'string' ? message : 'Unable to join that room.';
    updatePrivateRoomControls();
});

socket.on('private-room-ended', () => {
    clearPrivateRoomPanel('The private room has ended.');
    leavePrivateChatButton.disabled = false;
    returnToLounge('The private room has ended.');
});

socket.on('private-room-closed', () => {
    clearPrivateRoomPanel('Private room closed.');
    leavePrivateChatButton.disabled = false;
    returnToLounge('Private room closed.');
});

socket.on('private-room-left', () => {
    leavePrivateChatButton.disabled = false;
    returnToLounge('You left the private room.');
});

const prefersDark = localStorage.getItem('orbit-theme') === 'dark';
if (prefersDark) {
    html.dataset.theme = 'dark';
}
