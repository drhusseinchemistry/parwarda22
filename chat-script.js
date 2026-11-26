document.addEventListener('DOMContentLoaded', function () {
    const db = window.CloudflareDB;
    const auth = window.CloudflareAuth;
    const storage = window.CloudflareStorage;

    const CH_UI = {
        ku_ba: {
            title: 'پشتەڤانی',
            wait: 'تکایە چرکەکێ بوەستە...',
            loadingMsgs: 'نامەیێن تە دهێنە ئینان...',
            emptyMsgs: 'نامەیەکا نوو بنێرە بۆ دەستپێکرنا گفتوگۆیێ',
            loadErr: 'کێشەیەک د ئینانا نامەیان دا ڕوویدا',
            sendErr: 'کێشەیەک د ناردنا نامەیێ دا ڕوویدا.',
            inputPh: 'ناما خۆ بنڤیسە...',
            saveImg: 'پاشکەفتن',
            cancelImg: 'پاشگەزبوون',
            connected: 'گرێدایە',
            disconnected: 'گرێدان قەتییایە'
        },
        ku_so: {
            title: 'پشتگیری',
            wait: 'تکایە چرکەیەک بوەستە...',
            loadingMsgs: 'نامەکانت دەهێنرێن...',
            emptyMsgs: 'نامەیەکی نوێ بنێرە بۆ دەستپێکردنی گفتوگۆ',
            loadErr: 'کێشەیەک لە هێنانی نامەکاندا ڕوویدا',
            sendErr: 'کێشەیەک لە ناردنی نامەکەدا ڕوویدا.',
            inputPh: 'نامەکەت بنووسە...',
            saveImg: 'پاشەکەوتکردن',
            cancelImg: 'پاشگەزبوونەوە',
            connected: 'بەستراوەتەوە',
            disconnected: 'پچڕاوە'
        },
        ar: {
            title: 'الدعم الفني',
            wait: 'يرجى الانتظار لحظة...',
            loadingMsgs: 'جاري جلب الرسائل...',
            emptyMsgs: 'أرسل رسالة جديدة لبدء المحادثة',
            loadErr: 'حدث خطأ في جلب الرسائل',
            sendErr: 'حدث خطأ أثناء إرسال الرسالة.',
            inputPh: 'اكتب رسالتك...',
            saveImg: 'حفظ',
            cancelImg: 'إلغاء',
            connected: 'متصل',
            disconnected: 'غير متصل'
        },
        en: {
            title: 'Support Chat',
            wait: 'Please wait a moment...',
            loadingMsgs: 'Loading your messages...',
            emptyMsgs: 'Send a new message to start chatting',
            loadErr: 'Error loading messages',
            sendErr: 'Error sending message.',
            inputPh: 'Type your message...',
            saveImg: 'Save',
            cancelImg: 'Cancel',
            connected: 'Connected',
            disconnected: 'Disconnected'
        },
        syr: {
            title: 'ܣܡܟܐ ܕܬܚܘܝܬܐ',
            wait: 'ܒܦܪܩܐ ܣܒܪ ܩܠܝܠ...',
            loadingMsgs: 'ܡܛܥܢܬܐ ܕܐܓܪܬܐ...',
            emptyMsgs: 'ܫܕܪ ܐܓܪܬܐ ܚܕܬܐ ܠܫܪܝܐ ܕܡܡܠܠܐ',
            loadErr: 'ܦܘܕܐ ܒܡܝܬܝܘܬܐ ܕܐܓܪܬܐ',
            sendErr: 'ܦܘܕܐ ܒܫܕܪܬܐ ܕܐܓܪܬܐ.',
            inputPh: 'ܟܬܘܒ ܐܓܪܬܟ...',
            saveImg: 'ܢܛܪ',
            cancelImg: 'ܒܛܠ',
            connected: 'ܐܣܝܪܐ',
            disconnected: 'ܦܣܝܩܐ'
        }
    };

    function getActiveLang() {
        const raw = localStorage.getItem('userLanguage') || localStorage.getItem('app_active_language') || 'ku_ba';
        return window.normalizeLangCode ? window.normalizeLangCode(raw, 'ku_ba') : raw;
    }
    function chT(key) {
        const l = getActiveLang();
        return (CH_UI[l] && CH_UI[l][key]) || CH_UI.ku_ba[key] || key;
    }

    function applyChatTranslations() {
        const lang = getActiveLang();
        const isLtr = lang === 'en';
        document.title = chT('title');
        const hdr = document.getElementById('chat-header-title');
        if (hdr) hdr.textContent = chT('title');
        const msgIn = document.getElementById('message-input');
        if (msgIn) msgIn.placeholder = chT('inputPh');
        const saveBtn = document.getElementById('save-image-btn');
        if (saveBtn) saveBtn.textContent = chT('saveImg');
        const cancelBtn = document.getElementById('cancel-image-btn');
        if (cancelBtn) cancelBtn.textContent = chT('cancelImg');
        const backIcon = document.getElementById('chat-back-icon');
        if (backIcon) backIcon.className = isLtr ? 'fas fa-arrow-left' : 'fas fa-arrow-right';
        const initMsg = document.getElementById('chat-init-msg');
        if (initMsg) initMsg.textContent = chT('wait');
    }

    applyChatTranslations();
    window.addEventListener('languageChanged', applyChatTranslations);

    let currentUserId = null;
    let currentUserName = null;
    let unsubscribe;

    let chatInitialized = false;

    auth.onAuthStateChanged(async (user) => {
        if (user) {
            currentUserId = user.uid || user.id;
            currentUserName = user.full_name || user.displayName || user.username || user.email || 'بەکارهێنەر';
            try {
                const userDoc = await db.collection('users').doc(currentUserId).get();
                if (userDoc.exists && userDoc.data() && userDoc.data().fullName) {
                    currentUserName = userDoc.data().fullName;
                }
            } catch (e) {}
            if (!chatInitialized) {
                chatInitialized = true;
                initializeApp();
            }
        } else {
            const messagesContainer = document.getElementById('chat-messages');
            if (messagesContainer) {
                messagesContainer.innerHTML = `<p class="system-message">تکایە سەرەتا بچۆ ژوور دا بشێی نامەیان بنێری. <a href="login.html" style="color:var(--blue-accent,#2563eb);font-weight:700;text-decoration:underline;margin-inline-start:6px;">چوونە ژوور</a></p>`;
            }
        }
    });

    function openChatImageLightbox(url) {
        let overlay = document.getElementById('chat-image-lightbox');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'chat-image-lightbox';
            overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.88);z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px;cursor:zoom-out;';
            overlay.innerHTML = '<img style="max-width:95vw;max-height:92vh;border-radius:12px;object-fit:contain;box-shadow:0 12px 40px rgba(0,0,0,0.6);">';
            overlay.addEventListener('click', () => { overlay.style.display = 'none'; });
            document.body.appendChild(overlay);
            if (window.FileViewerTools && typeof window.FileViewerTools.scanAndAttachAll === 'function') {
                window.FileViewerTools.scanAndAttachAll();
            }
        }
        overlay.querySelector('img').src = url;
        overlay.style.display = 'flex';
    }

    function initializeApp() {
        const messagesContainer = document.getElementById('chat-messages');
        const messageForm = document.getElementById('message-form');
        const messageInput = document.getElementById('message-input');
        const sendBtn = document.getElementById('send-btn');
        const connectionStatus = document.getElementById('connection-status');
        const fileInput = document.getElementById('file-input');
        const imagePreviewContainer = document.getElementById('image-preview-container');
        const removePreviewBtn = document.getElementById('remove-preview-btn');
        const editorModal = document.getElementById('editor-modal');
        const saveImageBtn = document.getElementById('save-image-btn');
        const cancelImageBtn = document.getElementById('cancel-image-btn');
        let imageEditorInstance = null;
        let selectedFile = null;

        function dataURLtoFile(dataurl, filename) {
            var arr = dataurl.split(','), mime = arr[0].match(/:(.*?);/)[1],
                bstr = atob(arr[1]), n = bstr.length, u8arr = new Uint8Array(n);
            while (n--) { u8arr[n] = bstr.charCodeAt(n); }
            return new File([u8arr], filename, { type: mime });
        }

        function scrollToBottom() { messagesContainer.scrollTop = messagesContainer.scrollHeight; }
        function formatTimestamp(timestamp) {
            if (!timestamp) return '';
            const lang = getActiveLang();
            const locale = (window.LANGUAGE_META && window.LANGUAGE_META[lang] && window.LANGUAGE_META[lang].locale) || 'ku-IQ';
            try {
                return new Date(timestamp.seconds * 1000).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
            } catch (e) {
                return new Date(timestamp.seconds * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            }
        }

        function updateConnectionUI(isOnline) {
            if (!connectionStatus) return;
            if (isOnline) {
                connectionStatus.classList.remove('disconnected', 'connecting');
                connectionStatus.classList.add('connected');
                connectionStatus.title = chT('connected');
            } else {
                connectionStatus.classList.remove('connected', 'connecting');
                connectionStatus.classList.add('disconnected');
                connectionStatus.title = chT('disconnected');
            }
        }
        updateConnectionUI(typeof navigator === 'undefined' ? true : navigator.onLine);
        window.addEventListener('online', () => updateConnectionUI(true));
        window.addEventListener('offline', () => updateConnectionUI(false));

        if (unsubscribe) unsubscribe();
        messagesContainer.innerHTML = `<p class="system-message">${chT('loadingMsgs')}</p>`;
        const chatRef = db.collection('chats').doc(currentUserId);

        let lastRenderedMessages = null;
        function renderAllMessages(msgs) {
            messagesContainer.innerHTML = '';
            if (msgs && msgs.length > 0) {
                msgs.forEach(msg => renderMessage(msg));
            } else {
                messagesContainer.innerHTML = `<p class="system-message">${chT('emptyMsgs')}</p>`;
            }
            scrollToBottom();
        }

        unsubscribe = chatRef.onSnapshot(doc => {
            updateConnectionUI(true);
            lastRenderedMessages = doc.exists && doc.data().messages ? doc.data().messages : [];
            renderAllMessages(lastRenderedMessages);
        }, error => {
            updateConnectionUI(false);
            console.error("Error listening to chat:", error);
            messagesContainer.innerHTML = `<p class="system-message" style="color:red;">${chT('loadErr')}</p>`;
        });

        window.addEventListener('languageChanged', () => {
            if (lastRenderedMessages !== null) renderAllMessages(lastRenderedMessages);
        });

        function renderMessage(msg) {
            const isSent = msg.sender === currentUserId;
            const bubble = document.createElement('div');
            bubble.classList.add('message-bubble', isSent ? 'sent' : 'received');

            if (msg.fileUrl) {
                if (msg.fileType && msg.fileType.startsWith('video')) {
                    const video = document.createElement('video');
                    video.src = msg.fileUrl;
                    video.classList.add('chat-video');
                    video.controls = true;
                    bubble.appendChild(video);
                } else {
                    const img = document.createElement('img');
                    img.src = msg.fileUrl;
                    img.classList.add('chat-image');
                    img.onclick = () => openChatImageLightbox(msg.fileUrl);
                    bubble.appendChild(img);
                }
                if (!msg.text) { bubble.classList.add('media-only'); }
            }

            if (msg.text) {
                const textP = document.createElement('p');
                textP.textContent = msg.text;
                if (msg.fileUrl) textP.classList.add('caption');
                bubble.appendChild(textP);
            }

            const timestamp = document.createElement('span');
            timestamp.classList.add('message-timestamp');
            timestamp.textContent = formatTimestamp(msg.timestamp);
            bubble.appendChild(timestamp);

            messagesContainer.appendChild(bubble);
        }

        fileInput.addEventListener('change', (e) => {
            if (e.target.files && e.target.files[0]) {
                const file = e.target.files[0];
                if (file.type.startsWith('video/')) {
                    selectedFile = file;
                    resetPreview();
                    const video = document.createElement('video');
                    video.src = URL.createObjectURL(selectedFile);
                    video.autoplay = true; video.muted = true; video.loop = true;
                    imagePreviewContainer.prepend(video);
                    imagePreviewContainer.style.display = 'block';
                    return;
                }
                if (file.type.startsWith('image/')) {
                    editorModal.style.display = 'flex';
                    imageEditorInstance = new tui.ImageEditor('#tui-image-editor-container', {
                        includeUI: { loadImage: { path: URL.createObjectURL(file), name: file.name }, theme: { 'common.backgroundColor': '#1e1e1e', 'submenu.backgroundColor': '#333' }, menu: ['crop', 'flip', 'rotate', 'draw', 'shape', 'text', 'filter'], initMenu: 'draw', uiSize: { width: '100%', height: '100%' }, menuBarPosition: 'bottom', },
                        cssMaxWidth: document.documentElement.clientWidth * 0.9,
                        cssMaxHeight: document.documentElement.clientHeight * 0.8,
                        selectionStyle: { cornerSize: 20, rotatingPointOffset: 70 },
                    });
                    window.dispatchEvent(new Event('resize'));
                }
            }
        });

        saveImageBtn.addEventListener('click', () => {
            if (imageEditorInstance) {
                const dataURL = imageEditorInstance.toDataURL();
                const originalFile = fileInput.files[0];
                selectedFile = dataURLtoFile(dataURL, `edited_${originalFile.name}`);
                resetPreview();
                const img = document.createElement('img');
                img.src = dataURL;
                imagePreviewContainer.prepend(img);
                imagePreviewContainer.style.display = 'block';
                editorModal.style.display = 'none';
                imageEditorInstance.destroy();
                imageEditorInstance = null;
            }
        });

        cancelImageBtn.addEventListener('click', () => {
            editorModal.style.display = 'none';
            if (imageEditorInstance) {
                imageEditorInstance.destroy();
                imageEditorInstance = null;
            }
            fileInput.value = '';
        });

        function resetPreview() {
            selectedFile = null; fileInput.value = ''; imagePreviewContainer.style.display = 'none';
            const previewContent = imagePreviewContainer.querySelector('img, video');
            if (previewContent) previewContent.remove();
        }

        removePreviewBtn.addEventListener('click', resetPreview);

        messageForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const text = messageInput.value.trim();
            if ((!text && !selectedFile) || !currentUserId) return;

            sendBtn.disabled = true;
            sendBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
            let fileUrl = null; let fileType = null;

            try {
                if (selectedFile) {
                    fileType = selectedFile.type;
                    const folder = fileType.startsWith('video') ? 'chat_videos' : 'chat_images';
                    const uploaded = await storage.uploadFile(selectedFile, `${folder}/${currentUserId}`);
                    fileUrl = uploaded.url;
                }

                const msgTimestamp = db.Timestamp.now();
                const serverTs = db.FieldValue.serverTimestamp();

                const message = { sender: currentUserId, timestamp: msgTimestamp };
                if (text) message.text = text;
                if (fileUrl) { message.fileUrl = fileUrl; message.fileType = fileType; }

                const chatDoc = await chatRef.get();

                if (!chatDoc.exists) {
                    await chatRef.set({
                        messages: [message],
                        lastMessageTimestamp: serverTs,
                        userEmail: (auth.currentUser && auth.currentUser.email) || '',
                        userName: currentUserName,
                        isReadByAdmin: false
                    });
                } else {
                    await chatRef.update({
                        messages: db.FieldValue.arrayUnion(message),
                        lastMessageTimestamp: serverTs,
                        isReadByAdmin: false
                    });
                }
                messageInput.value = ''; resetPreview();
            } catch (error) {
                console.error("Error sending message:", error);
                if (window.showAppToast) window.showAppToast(chT('sendErr'), 'error');
            } finally {
                sendBtn.disabled = false; sendBtn.innerHTML = '<i class="fas fa-paper-plane"></i>';
            }
        });
    }
});
