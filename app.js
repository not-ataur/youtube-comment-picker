// TubePicker Pro - YouTube Comment Picker Logic v5

document.addEventListener('DOMContentLoaded', () => {
  // Lucide Icons initialization
  lucide.createIcons();

  // ==========================================
  // CONFIGURATION: Enter your YouTube API Key here
  // ==========================================
  const YOUTUBE_API_KEY = 'YOUR_API_KEY_HERE';

  // App State
  const state = {
    comments: [], // Combined pool of comments fetched
    filteredComments: [], // Matching search filters
    videoInfo: null,
    
    // Pick State Machine (Multiple Winner Support)
    isPicking: false,
    winnersList: [],
    targetWinnersCount: 1,
    currentWinnerRound: 1,
    
    // Synthetic Audio
    audioCtx: null
  };

  // DOM Elements
  const videoUrlInput = document.getElementById('video-url');
  const btnLoadComments = document.getElementById('btn-load-comments');
  const appStatusText = document.getElementById('app-status-text');
  const appStatusDot = document.getElementById('app-status-dot');

  // Filters
  const filterWinnersCount = document.getElementById('filter-winners-count');
  const filterWinnersCustom = document.getElementById('filter-winners-custom');
  const customWinnersContainer = document.getElementById('custom-winners-container');
  const filterUnique = document.getElementById('filter-unique');
  const filterReplies = document.getElementById('filter-replies');
  const filterExcludeCreator = document.getElementById('filter-exclude-creator');
  const filterMinLikes = document.getElementById('filter-min-likes');
  const filterKeyword = document.getElementById('filter-keyword');
  const pickerDuration = document.getElementById('picker-duration');

  // Stats Display
  const statsTotal = document.getElementById('stats-total');
  const statsEligible = document.getElementById('stats-eligible');
  const statsFiltered = document.getElementById('stats-filtered');
  
  // Loading & Progress
  const loadingBarContainer = document.getElementById('loading-bar-container');
  const loadingStatusText = document.getElementById('loading-status-text');
  const loadingPercentage = document.getElementById('loading-percentage');
  const loadingProgressBar = document.getElementById('loading-progress-bar');
  const loadingSubtext = document.getElementById('loading-subtext');

  // Video Info Card
  const videoInfoCard = document.getElementById('video-info-card');
  const videoThumb = document.getElementById('video-thumb');
  const videoDurationBadge = document.getElementById('video-duration-badge');
  const videoTitle = document.getElementById('video-title');
  const videoChannel = document.getElementById('video-channel');
  const videoViews = document.getElementById('video-views');
  const videoCommentCount = document.getElementById('video-comment-count');

  // Picker & Roulette
  const rouletteContainer = document.getElementById('roulette-container');
  const btnPickWinner = document.getElementById('btn-pick-winner');
  const btnPickText = document.getElementById('btn-pick-text');
  const btnReset = document.getElementById('btn-reset');
  const pickerStatusBadge = document.getElementById('picker-status-badge');
  const raffleHeader = document.getElementById('raffle-header-text');

  // Winner Overlay
  const winnerOverlay = document.getElementById('winner-overlay');
  const winnerCardSingle = document.getElementById('winner-card-single');
  const winnerCardMultiple = document.getElementById('winner-card-multiple');
  
  // Single Winner Fields
  const btnCloseWinner = document.getElementById('btn-close-winner');
  const winnerAvatar = document.getElementById('winner-avatar');
  const winnerName = document.getElementById('winner-name');
  const winnerHandle = document.getElementById('winner-handle');
  const winnerCommentText = document.getElementById('winner-comment-text');
  const winnerLikes = document.getElementById('winner-likes');
  const winnerLikesStat = document.getElementById('winner-likes-stat');
  const winnerDate = document.getElementById('winner-date');
  const winnerCommentLink = document.getElementById('winner-comment-link');
  const btnPickAnother = document.getElementById('btn-pick-another');

  // Multi Winner Fields
  const btnCloseWinnerMulti = document.getElementById('btn-close-winner-multi');
  const multipleWinnersList = document.getElementById('multiple-winners-list');
  const btnMultipleWinnersClose = document.getElementById('btn-multiple-winners-close');

  // --- 1. WEB AUDIO API SYNTHETIC TICK SOUND ---
  function initAudio() {
    if (!state.audioCtx) {
      state.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
  }

  function playTickSound() {
    try {
      initAudio();
      if (!state.audioCtx) return;

      if (state.audioCtx.state === 'suspended') {
        state.audioCtx.resume();
      }

      const osc = state.audioCtx.createOscillator();
      const gainNode = state.audioCtx.createGain();
      
      osc.connect(gainNode);
      gainNode.connect(state.audioCtx.destination);
      
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1200, state.audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(150, state.audioCtx.currentTime + 0.035);
      
      gainNode.gain.setValueAtTime(0.05, state.audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, state.audioCtx.currentTime + 0.035);
      
      osc.start(state.audioCtx.currentTime);
      osc.stop(state.audioCtx.currentTime + 0.04);
    } catch (e) {
      console.warn('Audio Context failed to play sound:', e);
    }
  }

  function playWinnerSound() {
    try {
      initAudio();
      if (!state.audioCtx) return;

      const osc1 = state.audioCtx.createOscillator();
      const osc2 = state.audioCtx.createOscillator();
      const gainNode = state.audioCtx.createGain();
      
      osc1.connect(gainNode);
      osc2.connect(gainNode);
      gainNode.connect(state.audioCtx.destination);
      
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(523.25, state.audioCtx.currentTime); // C5
      osc1.frequency.setValueAtTime(659.25, state.audioCtx.currentTime + 0.12); // E5
      osc1.frequency.setValueAtTime(783.99, state.audioCtx.currentTime + 0.24); // G5
      osc1.frequency.setValueAtTime(1046.5, state.audioCtx.currentTime + 0.36); // C6
      
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(261.63, state.audioCtx.currentTime); // C4
      osc2.frequency.setValueAtTime(329.63, state.audioCtx.currentTime + 0.12); // E4
      
      gainNode.gain.setValueAtTime(0.12, state.audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, state.audioCtx.currentTime + 0.7);
      
      osc1.start(state.audioCtx.currentTime);
      osc1.stop(state.audioCtx.currentTime + 0.7);
      osc2.start(state.audioCtx.currentTime);
      osc2.stop(state.audioCtx.currentTime + 0.7);
    } catch (e) {
      console.warn('Winner sound failed:', e);
    }
  }

  // --- 2. YOUTUBE URL PARSER ---
  function extractVideoId(url) {
    if (!url) return null;
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    
    if (!match) {
      const shortsRegExp = /youtube\.com\/shorts\/([^#\&\?]+)/;
      const shortsMatch = url.match(shortsRegExp);
      return (shortsMatch && shortsMatch[1].length === 11) ? shortsMatch[1] : null;
    }
    
    return (match && match[2].length === 11) ? match[2] : null;
  }

  // --- 3. COMMENT TRIGGER ---
  btnLoadComments.addEventListener('click', async () => {
    const url = videoUrlInput.value.trim();
    let videoId = extractVideoId(url);
    
    const isDemo = !url;
    if (!isDemo) {
      if (!videoId) {
        alert('Please enter a valid YouTube Video URL (e.g. https://www.youtube.com/watch?v=...)');
        return;
      }
      // Check if developer has configured the API key in app.js code
      if (!YOUTUBE_API_KEY || YOUTUBE_API_KEY === 'YOUR_API_KEY_HERE') {
        alert('Please configure your YouTube Data API Key on line 10 of app.js to fetch comments from real videos.\n\nSee README.md for instructions on how to get a free Google API key.');
        return;
      }
    } else {
      videoId = 'demo_mode_video';
    }

    resetRaffleState();
    setLoadingState(true);

    try {
      if (isDemo) {
        state.videoInfo = {
          title: "Build a Premium Web App with Custom Animations Tutorial",
          channelTitle: "Creative Design Tech",
          thumbnail: "https://images.unsplash.com/photo-1541462608141-ad4979e408c9?w=500&auto=format&fit=crop&q=60",
          duration: "14:50",
          viewCount: "38,204",
          commentCount: "350"
        };
        updateVideoInfoUI();
        await fetchStandardDemoComments();
      } else {
        await parseYouTubeUrl(videoId);
      }

      applyFilters();
      btnPickWinner.disabled = state.filteredComments.length === 0;
      btnReset.disabled = false;
      
      if (state.filteredComments.length > 0) {
        appStatusText.innerText = "Loaded Video";
        appStatusDot.className = "demo-status-dot";
        pickerStatusBadge.innerText = "Ready to pick";
        pickerStatusBadge.className = "status-indicator-badge ready";
        renderRoulettePlaceholder();
      } else {
        pickerStatusBadge.innerText = "No Comments Match";
        pickerStatusBadge.className = "status-indicator-badge";
      }
    } catch (error) {
      console.error(error);
      alert(`Error loading comments: ${error.message}`);
      appStatusText.innerText = "Error Loading";
      appStatusDot.className = "demo-status-dot loading";
    } finally {
      setLoadingState(false);
    }
  });

  function setLoadingState(isLoading) {
    btnLoadComments.disabled = isLoading;
    if (isLoading) {
      btnLoadComments.innerHTML = `<i data-lucide="loader" class="anim-spin"></i> <span>Fetching Video...</span>`;
      appStatusText.innerText = "Analyzing URL...";
      appStatusDot.className = "demo-status-dot loading";
      loadingBarContainer.classList.remove('hidden');
      videoInfoCard.classList.add('hidden');
    } else {
      btnLoadComments.innerHTML = `<i data-lucide="download-cloud"></i> <span>Load Video & Comments</span>`;
      loadingBarContainer.classList.add('hidden');
    }
    lucide.createIcons();
  }

  // Fetch standard metadata
  async function parseYouTubeUrl(videoId) {
    const detailsUrl = `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,statistics&id=${videoId}&key=${YOUTUBE_API_KEY}`;
    const detailResponse = await fetch(detailsUrl);
    
    if (!detailResponse.ok) {
      const errorJson = await detailResponse.json();
      throw new Error(errorJson.error?.message || 'Failed to fetch details.');
    }

    const detailData = await detailResponse.json();
    if (!detailData.items || detailData.items.length === 0) {
      throw new Error('Video not found or it is private.');
    }

    const videoItem = detailData.items[0];

    state.videoInfo = {
      title: videoItem.snippet.title,
      channelTitle: videoItem.snippet.channelTitle,
      channelId: videoItem.snippet.channelId,
      thumbnail: videoItem.snippet.thumbnails?.medium?.url || videoItem.snippet.thumbnails?.default?.url || '',
      duration: formatISODuration(videoItem.contentDetails.duration),
      viewCount: videoItem.statistics.viewCount ? parseInt(videoItem.statistics.viewCount).toLocaleString() : '0',
      commentCount: videoItem.statistics.commentCount ? parseInt(videoItem.statistics.commentCount).toLocaleString() : 'N/A'
    };

    updateVideoInfoUI();
    await fetchRealComments(videoId);
  }

  function formatISODuration(durationISO) {
    if (!durationISO) return '00:00';
    const duration = durationISO
      .replace('PT', '')
      .replace('H', ':')
      .replace('M', ':')
      .replace('S', '')
      .split(':')
      .map(part => part.padStart(2, '0'))
      .join(':');
    return duration || '00:00';
  }

  async function fetchRealComments(videoId) {
    let nextPageToken = '';
    let pageCount = 1;
    let totalLoaded = 0;

    const totalCommentsMeta = state.videoInfo.commentCount ? parseInt(state.videoInfo.commentCount.replace(/,/g, '')) || 0 : 0;

    do {
      const percentage = totalCommentsMeta > 0
        ? Math.min(99, Math.round((totalLoaded / totalCommentsMeta) * 100))
        : Math.min(99, pageCount * 12);

      updateProgressUI(
        percentage,
        `Loading comments from YouTube API...`,
        `Loaded ${totalLoaded.toLocaleString()} of ${totalCommentsMeta.toLocaleString()} comments...`
      );

      let commentsUrl = `https://www.googleapis.com/youtube/v3/commentThreads?part=snippet,replies&videoId=${videoId}&maxResults=100&key=${YOUTUBE_API_KEY}`;
      if (nextPageToken) {
        commentsUrl += `&pageToken=${nextPageToken}`;
      }

      const res = await fetch(commentsUrl);
      if (!res.ok) {
        const errorJson = await res.json();
        throw new Error(errorJson.error?.message || 'Failed to fetch comments.');
      }

      const data = await res.json();
      const threads = data.items || [];
      
      threads.forEach(thread => {
        const topComment = thread.snippet.topLevelComment.snippet;
        const topCommentId = thread.snippet.topLevelComment.id;
        
        state.comments.push({
          id: topCommentId,
          authorName: topComment.authorDisplayName,
          authorHandle: topComment.authorChannelUrl ? '@' + topComment.authorChannelUrl.split('/').pop() : '@user',
          authorAvatar: topComment.authorProfileImageUrl,
          text: topComment.textDisplay,
          likeCount: topComment.likeCount,
          publishedAt: topComment.publishedAt,
          isReply: false,
          authorChannelId: topComment.authorChannelId ? topComment.authorChannelId.value : null,
          videoId: videoId
        });

        // Parse replies
        if (thread.replies && thread.replies.comments) {
          thread.replies.comments.forEach(reply => {
            const replySnippet = reply.snippet;
            state.comments.push({
              id: reply.id,
              authorName: replySnippet.authorDisplayName,
              authorHandle: replySnippet.authorChannelUrl ? '@' + replySnippet.authorChannelUrl.split('/').pop() : '@user',
              authorAvatar: replySnippet.authorProfileImageUrl,
              text: replySnippet.textDisplay,
              likeCount: replySnippet.likeCount,
              publishedAt: replySnippet.publishedAt,
              isReply: true,
              authorChannelId: replySnippet.authorChannelId ? replySnippet.authorChannelId.value : null,
              videoId: videoId
            });
          });
        }
      });

      totalLoaded = state.comments.length;
      nextPageToken = data.nextPageToken;
      pageCount++;

    } while (nextPageToken);

    updateProgressUI(100, `Done loading!`, `Fetched ${state.comments.length.toLocaleString()} comments.`);
  }

  async function fetchStandardDemoComments() {
    const mockTemplates = [
      { text: "Love the UI layout! Hope I win this slot machine giveaway.", likes: 18, author: "AestheticDev", handle: "aestheticdev" },
      { text: "Awesome project! Subscribed and liked. Count me in #giveaway", likes: 8, author: "Lara Croft", handle: "larac" },
      { text: "Beautiful coding styles. The background glows look extremely premium.", likes: 23, author: "Nate Drake", handle: "nated" },
      { text: "Can we use this on mobile? Keep up the good work. #giveaway #win", likes: 2, author: "CodeMonkey", handle: "monkeycoder" },
      { text: "This ticking sound is satisfying. Hope to win! #win", likes: 5, author: "Elena Fisher", handle: "elena_f" },
      { text: "Subscribed! Love the channel structure.", likes: 11, author: "Peter Parker", handle: "spidey" },
      { text: "Is the repository open source? #giveaway entry!", likes: 0, author: "Wanda Maximoff", handle: "scarlet_code" }
    ];

    const generated = [];
    const now = new Date();

    // Assign Mock Channel ID to creator
    state.videoInfo.channelId = 'UC_creator_demo';

    // Add some creator comments
    for (let i = 0; i < 6; i++) {
      generated.push({
        id: `c_creator_${i}`,
        authorName: "Creative Design Tech",
        authorHandle: "@creativedesigntech",
        authorAvatar: `https://api.dicebear.com/7.x/bottts/svg?seed=creativedesigntech`,
        text: i % 2 === 0 ? "Thanks for checking out the channel!" : "Good luck in the comment raffle!",
        likeCount: 48,
        publishedAt: new Date(now.getTime() - i * 60 * 60 * 1000).toISOString(),
        isReply: i % 2 === 1,
        authorChannelId: 'UC_creator_demo',
        videoId: "demo_video"
      });
    }

    // Create 110 dummy comments
    for (let i = 0; i < 110; i++) {
      const temp = mockTemplates[i % mockTemplates.length];
      const hoursAgo = Math.floor(Math.random() * 48);
      
      generated.push({
        id: `c_demo_${i}`,
        authorName: temp.author,
        authorHandle: `@${temp.handle}`,
        authorAvatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${temp.handle}`,
        text: temp.text + (i % 4 === 0 ? " Please select me!" : ""),
        likeCount: Math.max(0, temp.likes + Math.floor(Math.random() * 10) - 5),
        publishedAt: new Date(now.getTime() - hoursAgo * 60 * 60 * 1000).toISOString(),
        isReply: i % 7 === 0,
        authorChannelId: `UC_${temp.handle}`,
        videoId: "demo_video"
      });
    }

    // Add duplicates
    for (let i = 0; i < 10; i++) {
      generated.push({
        id: `c_dupe_${i}`,
        authorName: "AestheticDev",
        authorHandle: "@aestheticdev",
        authorAvatar: `https://api.dicebear.com/7.x/bottts/svg?seed=aestheticdev`,
        text: `Repeated comment to test duplicates check ${i}`,
        likeCount: 0,
        publishedAt: new Date().toISOString(),
        isReply: false,
        authorChannelId: 'UC_aestheticdev',
        videoId: "demo_video"
      });
    }

    // Short artificial delay
    for (let pct = 20; pct <= 100; pct += 20) {
      await new Promise(r => setTimeout(r, 65));
      updateProgressUI(pct, `Mock Database Query...`, `Loaded ${Math.round((pct/100)*generated.length)} comments`);
    }

    state.comments = generated;
  }

  function updateVideoInfoUI() {
    if (!state.videoInfo) return;
    
    videoThumb.src = state.videoInfo.thumbnail;
    videoDurationBadge.innerText = state.videoInfo.duration;
    videoTitle.innerText = state.videoInfo.title;
    videoChannel.innerText = state.videoInfo.channelTitle;
    videoViews.innerText = state.videoInfo.viewCount;
    videoCommentCount.innerText = state.videoInfo.commentCount;
    
    videoInfoCard.classList.remove('hidden');
  }

  function updateProgressUI(percentage, statusText, subText) {
    loadingStatusText.innerText = statusText;
    loadingPercentage.innerText = `${percentage}%`;
    loadingProgressBar.style.width = `${percentage}%`;
    loadingSubtext.innerText = subText;
  }

  // --- 5. FILTER LOGIC ---
  function applyFilters() {
    const uniqueOnly = filterUnique.checked;
    const includeReplies = filterReplies.checked;
    const excludeCreator = filterExcludeCreator ? filterExcludeCreator.checked : false;
    const minLikes = parseInt(filterMinLikes.value) || 0;
    const keyword = filterKeyword.value.trim().toLowerCase();

    const seenUsers = new Set();
    
    state.filteredComments = state.comments.filter(comment => {
      // 1. Exclude Creator comments / replies
      if (excludeCreator && state.videoInfo && comment.authorChannelId === state.videoInfo.channelId) {
        return false;
      }

      // 2. Check replies
      if (comment.isReply && !includeReplies) {
        return false;
      }

      // 3. Check likes
      if (comment.likeCount < minLikes) {
        return false;
      }

      // 4. Keyword Match
      if (keyword && !comment.text.toLowerCase().includes(keyword)) {
        return false;
      }

      // 5. Duplicate Check
      if (uniqueOnly) {
        const userKey = comment.authorHandle || comment.authorName;
        if (seenUsers.has(userKey)) {
          return false;
        }
        seenUsers.add(userKey);
      }

      return true;
    });

    // Update Stats Display
    const total = state.comments.length;
    const eligible = state.filteredComments.length;
    const filtered = total - eligible;

    statsTotal.innerText = total.toLocaleString();
    statsEligible.innerText = eligible.toLocaleString();
    statsFiltered.innerText = filtered.toLocaleString();
  }

  // Live filter adjustments updates instantly
  [filterUnique, filterReplies, filterExcludeCreator, filterMinLikes, filterKeyword].forEach(element => {
    if (!element) return;
    element.addEventListener('input', () => {
      if (state.comments.length > 0) {
        applyFilters();
        btnPickWinner.disabled = state.filteredComments.length === 0;
        renderRoulettePlaceholder();
      }
    });
  });

  // Handle winners count dropdown change
  filterWinnersCount.addEventListener('change', () => {
    if (filterWinnersCount.value === 'custom') {
      customWinnersContainer.classList.remove('hidden');
    } else {
      customWinnersContainer.classList.add('hidden');
    }
  });

  // Handle custom input validation
  filterWinnersCustom.addEventListener('input', () => {
    let customVal = parseInt(filterWinnersCustom.value) || 1;
    if (customVal < 1) {
      filterWinnersCustom.value = 1;
    } else if (state.comments.length > 0 && customVal > state.filteredComments.length) {
      // Limit to eligible comments length
      filterWinnersCustom.value = state.filteredComments.length;
    }
  });

  function resetRaffleState() {
    state.comments = [];
    state.filteredComments = [];
    state.winnersList = [];
    state.targetWinnersCount = 1;
    state.currentWinnerRound = 1;
    state.isPicking = false;
    
    statsTotal.innerText = '0';
    statsEligible.innerText = '0';
    statsFiltered.innerText = '0';
    
    btnPickWinner.disabled = true;
    btnReset.disabled = true;
    btnPickText.innerText = "Pick a Winner!";
    raffleHeader.innerText = "Random Comment Raffle";
    
    rouletteContainer.innerHTML = '';
    rouletteContainer.style.transition = 'none';
    rouletteContainer.style.transform = 'translateX(0px)';
    
    pickerStatusBadge.innerText = "Ready to pick";
    pickerStatusBadge.className = "status-indicator-badge ready";
    renderRoulettePlaceholder();
  }

  function renderRoulettePlaceholder() {
    rouletteContainer.style.transition = 'none';
    rouletteContainer.style.transform = 'translateX(0px)';
    
    if (state.filteredComments.length === 0) {
      rouletteContainer.innerHTML = `
        <div class="roulette-placeholder">
          <i data-lucide="sparkles" class="pulsing-icon"></i>
          <p>Load comments and click <strong>Pick a Winner</strong> to start the roulette!</p>
        </div>
      `;
    } else {
      rouletteContainer.innerHTML = `
        <div class="roulette-placeholder">
          <i data-lucide="check-circle2" class="pulsing-icon" style="color: var(--success)"></i>
          <p><strong>${state.filteredComments.length} eligible entries</strong> loaded. Click <strong>Pick a Winner</strong> to start!</p>
        </div>
      `;
    }
    lucide.createIcons();
  }

  // --- 6. SEQUENTIAL SPIN WINNERS ---
  btnPickWinner.addEventListener('click', () => {
    if (state.filteredComments.length === 0 || state.isPicking) return;
    
    // Parse target winners count
    const winnersSelection = filterWinnersCount.value;
    if (winnersSelection === 'custom') {
      let customVal = parseInt(filterWinnersCustom.value) || 1;
      if (customVal < 1) customVal = 1;
      
      // Enforce condition: cannot exceed total eligible comments count
      if (customVal > state.filteredComments.length) {
        customVal = state.filteredComments.length;
        filterWinnersCustom.value = customVal;
        alert(`Winners count capped at ${customVal} (maximum eligible comments available).`);
      }
      state.targetWinnersCount = customVal;
    } else {
      state.targetWinnersCount = parseInt(winnersSelection) || 1;
    }

    state.winnersList = [];
    state.currentWinnerRound = 1;
    
    // Start raffle round
    runRaffleRound();
  });

  function runRaffleRound() {
    state.isPicking = true;
    btnPickWinner.disabled = true;
    btnReset.disabled = true;

    const round = state.currentWinnerRound;
    const maxRounds = state.targetWinnersCount;
    
    raffleHeader.innerText = `Raffle: Drawing Winner ${round} of ${maxRounds}...`;
    pickerStatusBadge.innerText = `Drawing ${round}/${maxRounds}...`;
    pickerStatusBadge.className = "status-indicator-badge picking";

    // 1. Pick a unique winner from pool
    const availablePool = state.filteredComments.filter(comment => 
      !state.winnersList.some(drawn => drawn.authorHandle === comment.authorHandle)
    );

    if (availablePool.length === 0) {
      alert("No more eligible unique comments left to pick a winner!");
      finishRaffle();
      return;
    }

    const winnerData = availablePool[Math.floor(Math.random() * availablePool.length)];

    // 2. Build the slot-machine roulette comments row
    const targetIdx = 50; 
    const itemCount = 56;
    const trackItems = [];

    for (let i = 0; i < itemCount; i++) {
      if (i === targetIdx) {
        trackItems.push(winnerData);
      } else {
        const randComment = availablePool[Math.floor(Math.random() * availablePool.length)];
        trackItems.push(randComment);
      }
    }

    // Populate track elements
    rouletteContainer.innerHTML = '';
    
    // Apply initial state: transform translateX(0px) and no transition!
    rouletteContainer.style.transition = 'none';
    rouletteContainer.style.transform = 'translateX(0px)';

    trackItems.forEach((item, index) => {
      const card = document.createElement('div');
      card.className = 'roulette-item';
      if (index === targetIdx) {
        card.id = 'roulette-winner-item';
      }
      
      const cleanComment = item.text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

      card.innerHTML = `
        <div class="roulette-user-row">
          <img class="roulette-avatar" src="${item.authorAvatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=user'}" alt="Avatar">
          <div class="roulette-user-info">
            <span class="roulette-name">${item.authorName}</span>
            <span class="roulette-handle">${item.authorHandle}</span>
          </div>
        </div>
        <div class="roulette-comment-text">${cleanComment}</div>
      `;
      rouletteContainer.appendChild(card);
    });

    // FORCE layout recalculation in DOM to register the initial translateX(0px) bounds
    rouletteContainer.offsetHeight;

    // 3. Screen space boundary crossing indicator ticking sound loop
    let lastTickIndex = -1;
    let animationFrameId = null;

    function checkActiveCenterCard() {
      if (!state.isPicking) return;
      
      const viewportRect = rouletteContainer.parentElement.getBoundingClientRect();
      const centerLineX = viewportRect.left + (viewportRect.width / 2);
      
      const children = rouletteContainer.children;
      let activeIndex = -1;
      
      for (let i = 0; i < children.length; i++) {
        const childRect = children[i].getBoundingClientRect();
        if (childRect.left <= centerLineX && childRect.right >= centerLineX) {
          activeIndex = i;
          children[i].classList.add('center-active');
        } else {
          children[i].classList.remove('center-active');
        }
      }
      
      if (activeIndex !== -1 && activeIndex !== lastTickIndex) {
        playTickSound();
        lastTickIndex = activeIndex;
      }
      
      animationFrameId = requestAnimationFrame(checkActiveCenterCard);
    }

    // Launch ticking loop
    checkActiveCenterCard();

    // 4. Translate track. CardWidth is 300px + 20px margins (10px left/right) = 320px
    const cardWidth = 320;
    const randomOffset = Math.floor(Math.random() * 120) - 60; // offset within card boundary
    
    // Correct alignment formula for padding-left: 50%
    const targetX = - (targetIdx * cardWidth) - (cardWidth / 2) + randomOffset;

    const spinDuration = parseInt(pickerDuration.value) || 7000;

    // Delay setting transition and final transform using setTimeout to ensure CSS animation fires!
    setTimeout(() => {
      rouletteContainer.style.transition = `transform ${spinDuration}ms cubic-bezier(0.1, 0.85, 0.25, 1)`;
      rouletteContainer.style.transform = `translateX(${targetX}px)`;
    }, 50);

    // 5. Completion callback
    setTimeout(() => {
      cancelAnimationFrame(animationFrameId);
      
      const winnerElement = document.getElementById('roulette-winner-item');
      if (winnerElement) {
        winnerElement.classList.remove('center-active');
        winnerElement.classList.add('active-landed');
      }

      playWinnerSound();
      
      // Save winner
      state.winnersList.push(winnerData);
      
      // Show Winner Overlay
      displayWinnerOverlay(winnerData);
      
    }, spinDuration + 100);
  }

  // --- 7. DISPLAY OVERLAYS ---
  function displayWinnerOverlay(currentWinner) {
    winnerCardSingle.classList.add('hidden');
    winnerCardMultiple.classList.add('hidden');

    const totalRounds = state.targetWinnersCount;
    const round = state.currentWinnerRound;

    if (totalRounds === 1) {
      populateSingleWinnerUI(currentWinner);
      
      btnPickAnother.innerHTML = `<i data-lucide="refresh-cw"></i> Spin Again`;
      btnPickAnother.onclick = () => {
        winnerOverlay.classList.add('hidden');
        resetRaffleState();
        applyFilters();
        runRaffleRound();
      };
      
      winnerCardSingle.classList.remove('hidden');
    } else {
      if (round < totalRounds) {
        populateSingleWinnerUI(currentWinner);
        
        btnPickAnother.innerHTML = `<i data-lucide="play"></i> Spin for Winner ${round + 1} of ${totalRounds}`;
        btnPickAnother.onclick = () => {
          winnerOverlay.classList.add('hidden');
          state.currentWinnerRound++;
          runRaffleRound();
        };
        
        winnerCardSingle.classList.remove('hidden');
      } else {
        populateMultipleWinnersUI();
        winnerCardMultiple.classList.remove('hidden');
      }
    }

    winnerOverlay.classList.remove('hidden');
    lucide.createIcons();
    triggerConfettiShower();
  }

  // Populate fields
  function populateSingleWinnerUI(winner) {
    winnerAvatar.src = winner.authorAvatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=user';
    winnerName.innerText = winner.authorName;
    winnerHandle.innerText = winner.authorHandle;
    
    const temp = document.createElement('div');
    temp.innerHTML = winner.text;
    winnerCommentText.innerText = temp.innerText || temp.textContent || winner.text;

    winnerLikes.innerText = winner.likeCount;

    const date = new Date(winner.publishedAt);
    winnerDate.innerText = date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

    winnerCommentLink.href = `https://www.youtube.com/watch?v=${winner.videoId}&lc=${winner.id}`;
  }

  function populateMultipleWinnersUI() {
    multipleWinnersList.innerHTML = '';
    
    state.winnersList.forEach((winner, index) => {
      const row = document.createElement('div');
      row.className = 'winner-row-card';
      
      const cleanComment = winner.text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

      row.innerHTML = `
        <div class="winner-row-num">#${index + 1}</div>
        <img src="${winner.authorAvatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=user'}" class="winner-row-avatar" alt="avatar">
        <div class="winner-row-info">
          <span class="winner-row-name">${winner.authorName}</span>
          <a href="https://www.youtube.com/watch?v=${winner.videoId}" target="_blank" class="winner-row-handle">${winner.authorHandle}</a>
        </div>
        <div class="winner-row-comment">"${cleanComment}"</div>
        <a href="https://www.youtube.com/watch?v=${winner.videoId}&lc=${winner.id}" target="_blank" class="winner-row-link" title="View Comment Link">
          <i data-lucide="external-link"></i>
        </a>
      `;

      multipleWinnersList.appendChild(row);
    });

    lucide.createIcons();
  }

  function triggerConfettiShower() {
    const duration = 2.8 * 1000;
    const end = Date.now() + duration;

    (function frame() {
      confetti({
        particleCount: 4,
        angle: 60,
        spread: 60,
        origin: { x: 0, y: 0.75 },
        colors: ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b']
      });
      confetti({
        particleCount: 4,
        angle: 120,
        spread: 60,
        origin: { x: 1, y: 0.75 },
        colors: ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b']
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    }());
  }

  function finishRaffle() {
    state.isPicking = false;
    btnPickWinner.disabled = false;
    btnReset.disabled = false;
    
    pickerStatusBadge.innerText = "Done Drawing!";
    pickerStatusBadge.className = "status-indicator-badge ready";
  }

  // --- 7. MODAL / OVERLAY ACTIONS ---
  function closeOverlay() {
    winnerOverlay.classList.add('hidden');
    finishRaffle();
    
    const winnersNames = state.winnersList.map(w => w.authorName).join(', ');
    raffleHeader.innerText = `Giveaway Completed!`;
    pickerStatusBadge.innerText = "Finished";
    pickerStatusBadge.className = "status-indicator-badge ready";
    
    rouletteContainer.innerHTML = `
      <div class="roulette-placeholder">
        <i data-lucide="party-popper" class="pulsing-icon" style="color: var(--warning)"></i>
        <p>Congratulations to the winners: <strong>${winnersNames}</strong>!</p>
      </div>
    `;
    lucide.createIcons();
  }

  btnCloseWinner.addEventListener('click', closeOverlay);
  btnCloseWinnerMulti.addEventListener('click', closeOverlay);
  btnMultipleWinnersClose.addEventListener('click', closeOverlay);
  winnerOverlay.addEventListener('click', (e) => {
    if (e.target === winnerOverlay) closeOverlay();
  });

  btnReset.addEventListener('click', () => {
    resetRaffleState();
  });
});
