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

    // --- Auth, Chat, & Action Modal Logic ---
    const authModal = document.getElementById('auth-modal');
    const chatModal = document.getElementById('chat-modal');
    const openChatTriggers = document.querySelectorAll('.open-chat-trigger');

    // Auth elements
    const authTabs = document.querySelectorAll('.auth-tab');
    const authForms = document.querySelectorAll('.auth-form');
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');

    // Chat elements
    const closeChatBtn = document.getElementById('close-chat-btn');
    const chatInput = document.getElementById('chat-input');
    const chatMessagesTarget = document.getElementById('chat-messages');
    const currentChannelName = document.getElementById('current-channel-name');
    const channelsContainer = document.querySelector('.chat-channels');

    // Action Prompts (Create Team / Add Member)
    const actionModal = document.getElementById('action-modal');
    const actionTitle = document.getElementById('action-title');
    const actionForm = document.getElementById('action-form');
    const actionInput = document.getElementById('action-input');
    const actionCancelBtn = document.getElementById('action-cancel-btn');
    let currentAction = null;

    // 1. Open Auth modal
    openChatTriggers.forEach(trigger => {
        trigger.addEventListener('click', (e) => {
            e.preventDefault();
            authModal.classList.remove('hidden');
        });
    });

    // 2. Auth Tabs toggle
    authTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            authTabs.forEach(t => t.classList.remove('active'));
            authForms.forEach(f => f.classList.add('hidden'));
            tab.classList.add('active');
            document.getElementById(`${tab.dataset.target}-form`).classList.remove('hidden');

            // Clear any lingering errors on tab switch
            document.getElementById('login-error-msg').classList.add('hidden');
            document.getElementById('register-error-msg').classList.add('hidden');
        });
    });

    // 3. Handle Auth Validation & Submit -> enter chat
    // True Mock Database (Email: Password)
    const registeredUsersData = {
        'test@company.com': 'password123'
    };

    const loginErrorMsg = document.getElementById('login-error-msg');
    const registerErrorMsg = document.getElementById('register-error-msg');

    // Forgot Password elements
    const forgotPasswordLink = document.getElementById('forgot-password-link');
    const forgotPasswordForm = document.getElementById('forgot-password-form');
    const resetPasswordForm = document.getElementById('reset-password-form');
    const forgotErrorMsg = document.getElementById('forgot-error-msg');
    const resetErrorMsg = document.getElementById('reset-error-msg');
    const backToLoginLink = document.getElementById('back-to-login-link');

    let emailToReset = null;

    forgotPasswordLink.addEventListener('click', (e) => {
        e.preventDefault();
        loginForm.classList.add('hidden');
        forgotPasswordForm.classList.remove('hidden');
        forgotErrorMsg.classList.add('hidden');
        document.getElementById('forgot-pw-email').value = '';
    });

    backToLoginLink.addEventListener('click', (e) => {
        e.preventDefault();
        forgotPasswordForm.classList.add('hidden');
        loginForm.classList.remove('hidden');
    });

    forgotPasswordForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const emailInput = document.getElementById('forgot-pw-email').value.trim().toLowerCase();

        if (!registeredUsersData.hasOwnProperty(emailInput)) {
            forgotErrorMsg.textContent = "Email not found in database.";
            forgotErrorMsg.style.color = "#f23f42";
            forgotErrorMsg.classList.remove('hidden');
        } else {
            emailToReset = emailInput;
            forgotErrorMsg.textContent = "Reset link sent! Redirecting to secure reset...";
            forgotErrorMsg.style.color = "#23a559"; // Green success
            forgotErrorMsg.classList.remove('hidden');

            // Simulate clicking link in email after 2 seconds
            setTimeout(() => {
                forgotPasswordForm.classList.add('hidden');
                resetPasswordForm.classList.remove('hidden');
                resetErrorMsg.classList.add('hidden');
                document.getElementById('reset-pw-new').value = '';
                document.getElementById('reset-pw-confirm').value = '';
            }, 2000);
        }
    });

    resetPasswordForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const newPw = document.getElementById('reset-pw-new').value;
        const confirmPw = document.getElementById('reset-pw-confirm').value;

        if (newPw !== confirmPw) {
            resetErrorMsg.textContent = "Passwords do not match.";
            resetErrorMsg.style.color = "#f23f42";
            resetErrorMsg.classList.remove('hidden');
        } else if (newPw.length < 6) {
            resetErrorMsg.textContent = "Password must be at least 6 characters.";
            resetErrorMsg.style.color = "#f23f42";
            resetErrorMsg.classList.remove('hidden');
        } else {
            // Update Database
            registeredUsersData[emailToReset] = newPw;

            resetPasswordForm.classList.add('hidden');
            loginForm.classList.remove('hidden');

            // Provide feedback on login form
            loginErrorMsg.textContent = "Password updated successfully! Please login.";
            loginErrorMsg.style.color = "#23a559";
            loginErrorMsg.classList.remove('hidden');
        }
    });

    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const emailInput = loginForm.querySelector('input[type="email"]').value.trim().toLowerCase();
        const passwordInput = loginForm.querySelector('input[type="password"]').value;

        loginErrorMsg.style.color = "#f23f42"; // reset to error red

        if (!registeredUsersData.hasOwnProperty(emailInput)) {
            loginErrorMsg.textContent = "You are not a registered user.";
            loginErrorMsg.classList.remove('hidden');
        } else if (registeredUsersData[emailInput] !== passwordInput) {
            loginErrorMsg.textContent = "Incorrect password.";
            loginErrorMsg.classList.remove('hidden');
        } else {
            loginErrorMsg.classList.add('hidden');
            authModal.classList.add('hidden');
            chatModal.classList.remove('hidden');
            chatInput.focus();

            // Optional: reset fields
            loginForm.reset();
        }
    });

    registerForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const emailInput = registerForm.querySelector('input[type="email"]').value.trim().toLowerCase();
        const passwordInput = registerForm.querySelector('input[type="password"]').value;

        if (registeredUsersData.hasOwnProperty(emailInput)) {
            registerErrorMsg.textContent = "Email already registered.";
            registerErrorMsg.classList.remove('hidden');
        } else {
            registerErrorMsg.classList.add('hidden');

            // Add to database
            registeredUsersData[emailInput] = passwordInput;

            // Successfully registered, auto-login to chat
            authModal.classList.add('hidden');
            chatModal.classList.remove('hidden');
            chatInput.focus();

            // Optional: reset fields
            registerForm.reset();
        }
    });

    // 4. Close chat and backdrops
    const closeChat = () => {
        chatModal.classList.add('hidden');
    };
    closeChatBtn.addEventListener('click', closeChat);

    document.querySelectorAll('.chat-backdrop, .action-backdrop').forEach(backdrop => {
        backdrop.addEventListener('click', () => {
            authModal.classList.add('hidden');
            chatModal.classList.add('hidden');
            actionModal.classList.add('hidden');
        });
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            authModal.classList.add('hidden');
            chatModal.classList.add('hidden');
            actionModal.classList.add('hidden');
        }
    });

    // 5. Channel Switching
    const bindChannelEvents = () => {
        const channels = document.querySelectorAll('.channel');
        channels.forEach(channel => {
            // Remove old listener to avoid duplicates if rebound
            const newChannel = channel.cloneNode(true);
            if (channel.parentNode) {
                channel.parentNode.replaceChild(newChannel, channel);
            }

            newChannel.addEventListener('click', () => {
                document.querySelectorAll('.channel').forEach(ch => ch.classList.remove('active'));
                newChannel.classList.add('active');

                const channelName = newChannel.getAttribute('data-channel');
                currentChannelName.textContent = channelName;
                chatInput.placeholder = `Message #${channelName}`;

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
    };
    bindChannelEvents(); // Initial bind

    // Mock company master table (Moved to top scope for shared access)
    const masterEmployees = {
        'EMP-1001': { name: 'Aarav Sharma', email: 'aarav.sharma@company.com', phone: '+91 9876543210' },
        'EMP-1002': { name: 'Vihaan Verma', email: 'vihaan.v@company.com', phone: '+91 9876512345' },
        'EMP-1003': { name: 'Sneha Patel', email: 'sneha.patel@company.com', phone: '+91 9123456780' },
        'EMP-1004': { name: 'Rahul Desai', email: 'rahul.desai@company.com', phone: '+91 9832145670' },
        'EMP-1005': { name: 'Priya Singh', email: 'priya.singh@company.com', phone: '+91 9988776655' },
        'EMP-1006': { name: 'Amit Kumar', email: 'amit.k@company.com', phone: '+91 9812345670' },
        'EMP-1007': { name: 'Rohan Yadav', email: 'rohan.yadav@company.com', phone: '+91 9898989898' },
        'EMP-1008': { name: 'Diya Rao', email: 'diya.rao@company.com', phone: '+91 9123123123' },
        'EMP-1009': { name: 'Ananya Desai', email: 'ananya.d@company.com', phone: '+91 9876987654' },
        'EMP-1010': { name: 'Vivaan Patel', email: 'vivaan.p@company.com', phone: '+91 9988112233' },
        'EMP-1011': { name: 'Neha Sharma', email: 'neha.s@company.com', phone: '+91 9876543123' },
        'EMP-1012': { name: 'Vikram Singh', email: 'vikram.singh@company.com', phone: '+91 9123456781' },
        'EMP-1013': { name: 'Kavita Verma', email: 'kavita.v@company.com', phone: '+91 9988776650' },
        'EMP-1014': { name: 'Arjun Rao', email: 'arjun.rao@company.com', phone: '+91 9832145671' },
        'EMP-1015': { name: 'Pooja Yadav', email: 'pooja.yadav@company.com', phone: '+91 9123123124' }
    };

    // 6. Action Modal Handlers
    const autocompleteDropdown = document.getElementById('action-autocomplete-dropdown');

    const openActionModal = (title, placeholder, actionType) => {
        actionTitle.textContent = title;
        actionInput.placeholder = placeholder;
        actionInput.value = '';
        currentAction = actionType;
        autocompleteDropdown.classList.add('hidden');
        actionModal.classList.remove('hidden');
        actionInput.focus();
    };

    const closeActionModal = () => {
        actionModal.classList.add('hidden');
        autocompleteDropdown.classList.add('hidden');
        currentAction = null;
    };

    actionCancelBtn.addEventListener('click', closeActionModal);

    document.getElementById('create-team-btn').addEventListener('click', () => {
        openActionModal('Create New Team', 'Enter team name (e.g. smart-city)', 'create_team');
    });

    document.getElementById('add-member-btn').addEventListener('click', () => {
        openActionModal('Add Member', 'Search by name or email...', 'add_member');
    });

    // Autocomplete Logic
    actionInput.addEventListener('input', (e) => {
        if (currentAction !== 'add_member') return;

        const query = e.target.value.toLowerCase().trim();
        autocompleteDropdown.innerHTML = ''; // clear previous

        if (query.length === 0) {
            autocompleteDropdown.classList.add('hidden');
            return;
        }

        // Filter master employees by name or email
        const matches = Object.values(masterEmployees).filter(emp =>
            emp.name.toLowerCase().includes(query) || emp.email.toLowerCase().includes(query)
        );

        if (matches.length > 0) {
            matches.forEach(emp => {
                const itemHtml = `
                    <div class="autocomplete-item" data-value="${emp.name}">
                        <div>
                            <strong>${escapeHtml(emp.name)}</strong>
                            <div style="font-size: 0.8rem; color: #949ba4;">${escapeHtml(emp.email)}</div>
                        </div>
                    </div>
                `;
                autocompleteDropdown.insertAdjacentHTML('beforeend', itemHtml);
            });
            autocompleteDropdown.classList.remove('hidden');

            // Add click listeners to items
            const items = autocompleteDropdown.querySelectorAll('.autocomplete-item');
            items.forEach(item => {
                item.addEventListener('click', function () {
                    actionInput.value = this.getAttribute('data-value');
                    autocompleteDropdown.classList.add('hidden');
                });
            });
        } else {
            autocompleteDropdown.classList.add('hidden');
        }
    });

    // Close dropdown on click outside
    document.addEventListener('click', (e) => {
        if (!autocompleteDropdown.contains(e.target) && e.target !== actionInput) {
            autocompleteDropdown.classList.add('hidden');
        }
    });

    actionForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const val = actionInput.value.trim();
        if (!val) return;

        if (currentAction === 'create_team') {
            const formattedName = val.toLowerCase().replace(/\s+/g, '-');
            const newChHtml = `
                <div class="channel" data-channel="${formattedName}">
                    <span class="channel-hash">#</span> ${formattedName}
                </div>
            `;
            channelsContainer.insertAdjacentHTML('beforeend', newChHtml);
            bindChannelEvents(); // re-bind clicks

        } else if (currentAction === 'add_member') {
            // Validate that the entered value exists in the master list
            let selectedEmpKey = null;
            let selectedEmpData = null;

            for (const [key, emp] of Object.entries(masterEmployees)) {
                if (emp.name.toLowerCase() === val.toLowerCase()) {
                    selectedEmpKey = key;
                    selectedEmpData = emp;
                    break;
                }
            }

            if (!selectedEmpData) {
                alert("Please select a valid employee from the dropdown list.");
                return; // Prevent submission
            }

            // Simulate success message injection in Chat
            const msgHtml = `
                <div class="message">
                    <div class="message-content-wrapper" style="color: #23a559; font-style: italic;">
                        System: ${escapeHtml(selectedEmpData.name)} has been added to the team!
                    </div>
                </div>
            `;
            chatMessagesTarget.insertAdjacentHTML('beforeend', msgHtml);
            chatMessagesTarget.scrollTop = chatMessagesTarget.scrollHeight;

            // Push to persistent state
            const currentChannel = document.getElementById('current-channel-name').textContent;
            if (!teamMembersState[currentChannel]) teamMembersState[currentChannel] = [];

            // Avoid duplicates
            if (!teamMembersState[currentChannel].some(emp => emp.id === selectedEmpKey)) {
                teamMembersState[currentChannel].push({
                    id: selectedEmpKey,
                    name: selectedEmpData.name,
                    email: selectedEmpData.email,
                    phone: selectedEmpData.phone
                });
            }
        }
        closeActionModal();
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

    // 7. Team Details Modal & Persistent State Logic
    const teamCards = document.querySelectorAll('.interactive-team-card');
    const teamModal = document.getElementById('team-modal');
    const teamModalTitle = document.getElementById('team-modal-title');
    const closeTeamModalBtn = document.getElementById('close-team-modal');
    const teamMembersList = document.getElementById('team-members-list');
    const importCsvBtn = document.getElementById('import-csv-btn');
    const teamAddMemberBtn = document.getElementById('team-add-member-btn');

    // Persistent State for Team Members (Channel Name -> Array of Employee Objects)
    const teamMembersState = {};

    // Seed initial teams with 5 random distinct members
    const seedInitialTeams = () => {
        const teamNames = new Set();

        // Collect all default channel names
        document.querySelectorAll('.channel').forEach(ch => {
            if (ch.getAttribute('data-channel')) {
                teamNames.add(ch.getAttribute('data-channel'));
            }
        });

        // Collect all team card names
        document.querySelectorAll('.interactive-team-card').forEach(card => {
            if (card.getAttribute('data-team-name')) {
                teamNames.add(card.getAttribute('data-team-name'));
            }
        });

        const allEmployees = Object.entries(masterEmployees).map(([id, data]) => ({ id, ...data }));

        teamNames.forEach(teamName => {
            teamMembersState[teamName] = [];
            // Pick 5 random unique employees
            const shuffled = [...allEmployees].sort(() => 0.5 - Math.random());
            const selected = shuffled.slice(0, 5);
            selected.forEach(emp => {
                teamMembersState[teamName].push(emp);
            });
        });
    };
    seedInitialTeams();

    // Helper to format an employee object into an HTML row
    const createEmployeeRowHtml = (empId, name, email, phone) => {
        return `
            <tr style="border-bottom: 1px solid rgba(255,255,255,0.05);">
                <td style="padding: 12px; color: #b5bac1;">${escapeHtml(empId)}</td>
                <td style="padding: 12px; color: #f2f3f5; font-weight: 500;">${escapeHtml(name)}</td>
                <td style="padding: 12px; color: #b5bac1;">${escapeHtml(email)}</td>
                <td style="padding: 12px; color: #b5bac1;">${escapeHtml(phone)}</td>
            </tr>
        `;
    };

    // Open Team Modal Function
    const openTeamModal = (teamName) => {
        teamModalTitle.textContent = teamName;

        // Render from persistent state
        const members = teamMembersState[teamName] || [];

        if (members.length === 0) {
            teamMembersList.innerHTML = `<tr><td colspan="4" style="text-align: center; padding: 20px; color: #949ba4;">No members added yet.</td></tr>`;
        } else {
            let rowsHtml = '';
            members.forEach(member => {
                rowsHtml += createEmployeeRowHtml(member.id, member.name, member.email, member.phone);
            });
            teamMembersList.innerHTML = rowsHtml;
        }

        teamModal.classList.remove('hidden');
    };

    // Open Team Modal from Cards
    teamCards.forEach(card => {
        card.addEventListener('click', () => {
            const teamName = card.getAttribute('data-team-name');
            openTeamModal(teamName);
        });
    });

    // Open Team Modal from Chat Header
    const viewMembersBtn = document.getElementById('view-members-btn');
    if (viewMembersBtn) {
        viewMembersBtn.addEventListener('click', () => {
            const currentChannel = document.getElementById('current-channel-name').textContent;
            openTeamModal(currentChannel);
        });
    }

    // Close Team Modal
    closeTeamModalBtn.addEventListener('click', () => {
        teamModal.classList.add('hidden');
    });

    // Import CSV Logic (Actual parsing)
    const csvUploadInput = document.getElementById('csv-upload-input');

    csvUploadInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            const csvData = event.target.result;
            const lines = csvData.split('\n');
            const currentTeam = teamModalTitle.textContent;
            if (!teamMembersState[currentTeam]) teamMembersState[currentTeam] = [];

            // Assuming CSV format: EmpID,Name,Phone,Email (with or without header)
            for (let i = 0; i < lines.length; i++) {
                const line = lines[i].trim();
                // Skip completely empty lines
                if (!line) continue;

                const columns = line.split(',');
                // If it looks like a header or doesn't have enough columns, skip or handle carefully
                if (columns.length >= 4) {
                    const empId = columns[0].trim();
                    const name = columns[1].trim();
                    const phone = columns[2].trim();
                    const email = columns[3].trim();

                    // Simple skip if it's likely a header row
                    if (empId.toLowerCase() === 'empid' || name.toLowerCase() === 'name') continue;

                    // Push to state
                    if (!teamMembersState[currentTeam].some(emp => emp.id === empId)) {
                        teamMembersState[currentTeam].push({ id: empId, name, phone, email });
                    }
                }
            }

            // Re-render table
            openTeamModal(currentTeam);

            // Reset input so the same file can be selected again if needed
            csvUploadInput.value = '';
        };

        reader.onerror = () => {
            alert('Error reading CSV file');
        };

        reader.readAsText(file);
    });

    // Advanced Add Member Logic with Autofill
    const advancedAddMemberModal = document.getElementById('advanced-add-member-modal');
    const advancedAddMemberForm = document.getElementById('advanced-add-member-form');
    const closeAdvancedAddMemberBtn = document.getElementById('close-advanced-add-member');
    const empIdInput = document.getElementById('new-member-empid');
    const nameInput = document.getElementById('new-member-name');
    const emailInput = document.getElementById('new-member-email');
    const phoneInput = document.getElementById('new-member-phone');

    // Mock company master table (now moved to top scope for shared access)

    empIdInput.addEventListener('input', (e) => {
        const id = e.target.value.trim().toUpperCase();
        if (masterEmployees[id]) {
            nameInput.value = masterEmployees[id].name;
            emailInput.value = masterEmployees[id].email;
            phoneInput.value = masterEmployees[id].phone;
        }
    });

    teamAddMemberBtn.addEventListener('click', () => {
        advancedAddMemberForm.reset();
        advancedAddMemberModal.classList.remove('hidden');
        empIdInput.focus();
    });

    closeAdvancedAddMemberBtn.addEventListener('click', () => {
        advancedAddMemberModal.classList.add('hidden');
    });

    advancedAddMemberForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const empId = document.getElementById('new-member-empid').value.trim();
        const name = document.getElementById('new-member-name').value.trim();
        const email = document.getElementById('new-member-email').value.trim();
        const phone = document.getElementById('new-member-phone').value.trim();

        if (empId && name && email && phone) {
            const currentTeam = teamModalTitle.textContent;
            if (!teamMembersState[currentTeam]) teamMembersState[currentTeam] = [];

            if (!teamMembersState[currentTeam].some(emp => emp.id === empId)) {
                teamMembersState[currentTeam].push({ id: empId, name, email, phone });
            }

            // Re-render table
            openTeamModal(currentTeam);

            advancedAddMemberModal.classList.add('hidden');
        }
    });

    // Search Logic
    const teamSearchInput = document.getElementById('team-search-input');

    teamSearchInput.addEventListener('input', (e) => {
        const searchTerm = e.target.value.toLowerCase();
        const rows = teamMembersList.querySelectorAll('tr');

        rows.forEach(row => {
            const textContent = row.textContent.toLowerCase();
            if (textContent.includes(searchTerm)) {
                row.style.display = '';
            } else {
                row.style.display = 'none';
            }
        });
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
