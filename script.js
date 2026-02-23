document.addEventListener('DOMContentLoaded', () => {
    // --- Theme Toggle Logic ---
    const themeToggle = document.getElementById('theme-toggle');
    const prefersDarkScheme = window.matchMedia('(prefers-color-scheme: dark)');

    // Check local storage or system preference
    const currentTheme = localStorage.getItem('theme');
    if (currentTheme == 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark');
    } else if (currentTheme == 'light') {
        document.documentElement.setAttribute('data-theme', 'light');
    } else if (prefersDarkScheme.matches) {
        document.documentElement.setAttribute('data-theme', 'dark');
    }

    themeToggle.addEventListener('click', () => {
        let theme = document.documentElement.getAttribute('data-theme');
        let newTheme = theme === 'dark' ? 'light' : 'dark';

        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
    });

    // --- Header Scroll Effect ---
    const header = document.querySelector('.header');
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    });

    // --- Scroll Animations (Intersection Observer) ---
    const fadeElements = document.querySelectorAll('.fade-in');

    const observerOptions = {
        root: null,
        rootMargin: '0px',
        threshold: 0.1
    };

    const observer = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                observer.unobserve(entry.target); // Stop observing once it's visible
            }
        });
    }, observerOptions);

    fadeElements.forEach(el => observer.observe(el));

    // --- Form Submission Handling ---
    const joinForm = document.getElementById('join-form');
    const formMessage = document.getElementById('form-message');

    joinForm.addEventListener('submit', (e) => {
        e.preventDefault(); // Prevent page reload

        // Gather data
        const formData = {
            name: document.getElementById('name').value,
            email: document.getElementById('email').value,
            team: document.getElementById('team').value,
            readyToVibeCode: document.getElementById('vibe-check').checked
        };

        // Log to console per requirements
        console.log('--- New Join Form Submission ---');
        console.table(formData);

        // Show success message
        formMessage.classList.remove('hidden');

        // Optionally reset form
        joinForm.reset();

        // Hide message after 5 seconds
        setTimeout(() => {
            formMessage.classList.add('hidden');
        }, 5000);
    });

    // --- Chat Modal Logic ---
    const chatModal = document.getElementById('chat-modal');
    const openChatBtn = document.getElementById('open-chat-btn');
    const closeChatBtn = document.getElementById('close-chat-btn');
    const chatBackdrop = document.querySelector('.chat-backdrop');
    const chatMessagesTarget = document.getElementById('chat-messages');
    const chatInput = document.getElementById('chat-input');
    const channels = document.querySelectorAll('.channel');
    const currentChannelName = document.getElementById('current-channel-name');

    // Open chat modal
    openChatBtn.addEventListener('click', (e) => {
        e.preventDefault();
        chatModal.classList.remove('hidden');
        chatInput.focus();
    });

    // Close chat modal functionality
    const closeChat = () => {
        chatModal.classList.add('hidden');
    };

    closeChatBtn.addEventListener('click', closeChat);
    chatBackdrop.addEventListener('click', closeChat);

    // Escape key to close
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !chatModal.classList.contains('hidden')) {
            closeChat();
        }
    });

    // Channel Switching
    channels.forEach(channel => {
        channel.addEventListener('click', () => {
            // Remove active class from all
            channels.forEach(ch => ch.classList.remove('active'));
            // Add active class to clicked
            channel.classList.add('active');

            // Update header and input placeholder
            const channelName = channel.getAttribute('data-channel');
            currentChannelName.textContent = channelName;
            chatInput.placeholder = `Message #${channelName}`;

            // Clear messages and add a welcome message for the new channel
            const welcomeHtml = `
                <div class="chat-welcome">
                    <div class="welcome-icon">👋</div>
                    <h2>Welcome to #${channelName}!</h2>
                    <p>This is the start of the #${channelName} channel.</p>
                </div>
            `;
            chatMessagesTarget.innerHTML = welcomeHtml;
        });
    });

    // Sending Messages
    chatInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && chatInput.value.trim() !== '') {
            const messageText = chatInput.value.trim();
            const now = new Date();
            const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

            // Avoid XSS by creating text node or safely interpolating
            // Using a simple template for prototype purposes
            const messageHtml = `
                <div class="message">
                    <div class="user-avatar">SM</div>
                    <div class="message-content-wrapper">
                        <div class="message-header">
                            <span class="message-author">Guest User</span>
                            <span class="message-timestamp">Today at ${timeString}</span>
                        </div>
                        <div class="message-text">${escapeHtml(messageText)}</div>
                    </div>
                </div>
            `;

            chatMessagesTarget.insertAdjacentHTML('beforeend', messageHtml);

            // Clear input and scroll to bottom
            chatInput.value = '';
            chatMessagesTarget.scrollTop = chatMessagesTarget.scrollHeight;
        }
    });

    // Simple HTML Escaper for basic security
    function escapeHtml(unsafe) {
        return unsafe
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }
});
