document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const feedContainer = document.getElementById('feed-container');
    const loadingState = document.getElementById('loading-state');
    const errorState = document.getElementById('error-state');
    const emptyState = document.getElementById('empty-state');
    const errorMessage = document.getElementById('error-message');
    
    const refreshBtn = document.getElementById('refresh-btn');
    const btnSpinner = document.getElementById('btn-spinner');
    const retryBtn = document.getElementById('retry-btn');
    
    const searchInput = document.getElementById('search-input');
    const categoryFilters = document.getElementById('category-filters');
    
    // Tweet Modal Elements
    const tweetModal = document.getElementById('tweet-modal');
    const tweetTextarea = document.getElementById('tweet-textarea');
    const charCount = document.getElementById('char-count');
    const postTweetBtn = document.getElementById('post-tweet-btn');
    const cancelTweetBtn = document.getElementById('cancel-tweet-btn');
    const closeModalBtn = document.getElementById('close-modal-btn');
    
    const toast = document.getElementById('toast');

    // App State
    let allReleases = [];
    let activeCategory = 'all';
    let searchQuery = '';
    let selectedUpdateForTweet = null;

    // Fetch releases from local API
    async function fetchReleases(isSilent = false) {
        if (!isSilent) {
            showState('loading');
        }
        setRefreshing(true);
        
        try {
            const response = await fetch('/api/releases');
            if (!response.ok) {
                const data = await response.json();
                throw new Error(data.error || 'Failed to fetch release notes from server.');
            }
            const data = await response.json();
            allReleases = data.releases || [];
            
            renderFeed();
            showToast('Feed successfully updated');
        } catch (error) {
            console.error('Fetch error:', error);
            if (allReleases.length === 0) {
                errorMessage.textContent = error.message || 'Unable to load BigQuery release notes. Please check connection and try again.';
                showState('error');
            } else {
                showToast(`Update failed: ${error.message}`);
            }
        } finally {
            setRefreshing(false);
        }
    }

    // Toggle button refreshing state
    function setRefreshing(isRefreshing) {
        if (isRefreshing) {
            refreshBtn.disabled = true;
            btnSpinner.classList.add('active');
        } else {
            refreshBtn.disabled = false;
            btnSpinner.classList.remove('active');
        }
    }

    // Manage UI States (feed, loading, error, empty)
    function showState(state) {
        feedContainer.classList.add('hidden');
        loadingState.classList.add('hidden');
        errorState.classList.add('hidden');
        emptyState.classList.add('hidden');

        if (state === 'feed') {
            feedContainer.classList.remove('hidden');
        } else if (state === 'loading') {
            loadingState.classList.remove('hidden');
        } else if (state === 'error') {
            errorState.classList.remove('hidden');
        } else if (state === 'empty') {
            emptyState.classList.remove('hidden');
        }
    }

    // Render feed items based on filters and search
    function renderFeed() {
        // Filter elements
        const filtered = allReleases.filter(item => {
            const matchesCategory = activeCategory === 'all' || item.category.toLowerCase() === activeCategory.toLowerCase();
            
            const cleanQuery = searchQuery.toLowerCase().trim();
            const matchesSearch = !cleanQuery || 
                item.title.toLowerCase().includes(cleanQuery) ||
                item.category.toLowerCase().includes(cleanQuery) ||
                item.plain_text.toLowerCase().includes(cleanQuery);
                
            return matchesCategory && matchesSearch;
        });

        if (filtered.length === 0) {
            showState(allReleases.length === 0 ? 'empty' : 'empty');
            if (allReleases.length === 0) {
                showState('empty');
                emptyState.querySelector('p').textContent = 'No release notes found.';
            } else {
                emptyState.querySelector('p').textContent = 'No matches found for your filter/search criteria.';
            }
            return;
        }

        feedContainer.innerHTML = '';
        filtered.forEach(item => {
            const card = document.createElement('article');
            card.className = 'feed-card animate-fade-in';
            
            // Generate clean ID for anchors
            const cardId = `update-${item.date.replace(/[^a-zA-Z0-9]/g, '-')}-${item.category.toLowerCase()}`;
            card.id = cardId;

            // Generate Badge Class
            const categoryClass = item.category.toLowerCase();
            const badgeClass = ['feature', 'change', 'issue', 'announcement', 'breaking'].includes(categoryClass)
                ? `badge-${categoryClass}`
                : 'badge-update';

            card.innerHTML = `
                <div class="card-header">
                    <span class="badge ${badgeClass}">${item.category}</span>
                    <time class="card-date" datetime="${item.date}">${item.date}</time>
                </div>
                <div class="card-body">
                    ${item.content}
                </div>
                <div class="card-footer">
                    <button class="btn-card-tweet" aria-label="Tweet about this update">
                        <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                        </svg>
                        <span>Share on X</span>
                    </button>
                </div>
            `;

            // Attach event listener for Tweet button
            const tweetBtn = card.querySelector('.btn-card-tweet');
            tweetBtn.addEventListener('click', () => openTweetModal(item));

            feedContainer.appendChild(card);
        });

        showState('feed');
    }

    // Modal Operations
    function openTweetModal(updateItem) {
        selectedUpdateForTweet = updateItem;
        
        // Construct tweet template text
        // "BigQuery Feature (June 15, 2026): [text] [link]"
        const maxTweetLength = 280;
        const prefix = `BigQuery ${updateItem.category} (${updateItem.date}): `;
        
        // Reserve space for prefix, link (Twitter treats all URLs as 23 characters), and spacing
        const urlLength = 23;
        const reservedSpace = prefix.length + urlLength + 2; // +2 for spaces/newlines
        const availableTextSpace = maxTweetLength - reservedSpace;

        let tweetText = updateItem.plain_text;
        if (tweetText.length > availableTextSpace) {
            tweetText = tweetText.substring(0, availableTextSpace - 3) + '...';
        }

        tweetTextarea.value = `${prefix}${tweetText}`;
        updateCharCount();
        
        tweetModal.classList.remove('hidden');
        tweetModal.setAttribute('aria-hidden', 'false');
        tweetTextarea.focus();
    }

    function closeTweetModal() {
        tweetModal.classList.add('hidden');
        tweetModal.setAttribute('aria-hidden', 'true');
        selectedUpdateForTweet = null;
    }

    function updateCharCount() {
        const text = tweetTextarea.value;
        
        // Twitter URL character counting replacement rule:
        // We replace any URL in the text with a 23-char placeholder for correct length assessment.
        const urlRegex = /https?:\/\/[^\s]+/g;
        let count = text.replace(urlRegex, 'a'.repeat(23)).length;
        
        charCount.textContent = count;

        if (count > 280) {
            charCount.className = 'char-count-container error';
            postTweetBtn.disabled = true;
        } else if (count > 250) {
            charCount.className = 'char-count-container warning';
            postTweetBtn.disabled = false;
        } else {
            charCount.className = 'char-count-container';
            postTweetBtn.disabled = false;
        }
    }

    function handlePostTweet() {
        if (!selectedUpdateForTweet) return;
        
        const text = tweetTextarea.value;
        const url = selectedUpdateForTweet.link || '';
        
        // Open standard Twitter/X sharing Intent
        const twitterIntentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
        window.open(twitterIntentUrl, '_blank', 'noopener,noreferrer');
        
        closeTweetModal();
        showToast('Redirected to Twitter (X) Share Dialog');
    }

    // Toast Messages
    function showToast(message) {
        toast.textContent = message;
        toast.classList.add('show');
        toast.classList.remove('hidden');
        
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.classList.add('hidden'), 300);
        }, 3000);
    }

    // Event Listeners
    refreshBtn.addEventListener('click', () => fetchReleases(true));
    retryBtn.addEventListener('click', () => fetchReleases(false));
    
    // Realtime search
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        renderFeed();
    });

    // Category Buttons Filter
    categoryFilters.addEventListener('click', (e) => {
        const btn = e.target.closest('.filter-btn');
        if (!btn) return;
        
        // Set active class
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        activeCategory = btn.dataset.category;
        renderFeed();
    });

    // Tweet Modal controls
    tweetTextarea.addEventListener('input', updateCharCount);
    closeModalBtn.addEventListener('click', closeTweetModal);
    cancelTweetBtn.addEventListener('click', closeTweetModal);
    postTweetBtn.addEventListener('click', handlePostTweet);

    // Close modal on escape key or outer click
    window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !tweetModal.classList.contains('hidden')) {
            closeTweetModal();
        }
    });
    
    tweetModal.addEventListener('click', (e) => {
        if (e.target === tweetModal) {
            closeTweetModal();
        }
    });

    // Initial load
    fetchReleases();
});
