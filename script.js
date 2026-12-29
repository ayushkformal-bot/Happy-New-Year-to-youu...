(() => {
  "use strict";
  const content = window.CAPSULE_CONTENT || {};
  const $ = (id) => document.getElementById(id);
  // 00:00 on 1 January 2027 in India Standard Time = 18:30 UTC on 31 Dec 2026.
  const TARGET_UTC_MS = Date.UTC(2026, 11, 31, 18, 30, 0);
  let finaleStarted = false, celebrationRevealed = false;
  let audioContext = null, musicOn = false, externalAudio = null;
  let masterGain = null, musicGain = null, sfxGain = null, musicTimer = null, musicStep = 0;
  let animationFrame = null, particles = [], launchers = [];
  let finaleInterval = null, celebrationTimers = [];

  // Mysterious opening: the visitor chooses to unseal the capsule.
  const introGate = $("introGate"), openCapsule = $("openCapsule");
  if (introGate && openCapsule) {
    document.body.classList.add("gate-locked");
    const openGate = () => {
      introGate.classList.add("gate-opened");
      document.body.classList.remove("gate-locked");
      window.setTimeout(() => introGate.remove(), 950);
    };
    openCapsule.addEventListener("click", openGate);
    openCapsule.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") openGate(); });
  }

  // Small messages from the familiar cartoon friends.
  const characterMessage = $("characterMessage");
  document.querySelectorAll(".character-sticker").forEach(sticker => {
    sticker.addEventListener("click", () => {
      if (!characterMessage) return;
      characterMessage.textContent = sticker.dataset.message || "A little hello from the gang!";
      characterMessage.classList.remove("message-pop"); void characterMessage.offsetWidth;
      characterMessage.classList.add("message-pop", "message-visible");
      sticker.classList.remove("sticker-bounce"); void sticker.offsetWidth;
      sticker.classList.add("sticker-bounce");
      window.setTimeout(() => sticker.classList.remove("sticker-bounce"), 650);
    });
  });

  // Personal content is editable in content.js.
  const heroHeading = document.querySelector(".hero-copy h1");
  if (heroHeading) heroHeading.innerHTML = `HAPPY NEW YEAR,<br><em>${escapeHTML(content.recipient || "Vanya")}!</em>`;
  const celebrationHeading = $("celebrationContent")?.querySelector("h2");
  if (celebrationHeading) celebrationHeading.innerHTML = `HAPPY NEW YEAR,<br><em>${escapeHTML(content.recipient || "Vanya")}!</em>`;
  const dedication = document.querySelector(".dedication-copy");
  if (dedication && content.dedication) dedication.textContent = content.dedication;
  const signoff = document.querySelector(".dedication-signoff");
  if (signoff && content.closingWish) signoff.textContent = content.closingWish;
  const signature = document.querySelector(".signature");
  if (signature) signature.textContent = "— " + (content.creator || "Ayush");
  const secretNote = $("secretNote");
  if (secretNote && content.secretNote) secretNote.textContent = content.secretNote;
  const footerMessage = document.querySelector(".footer p");
  if (footerMessage && content.footerMessage) footerMessage.textContent = content.footerMessage;

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }

  // Countdown. The cinematic finale begins exactly three seconds before midnight.
  function updateCountdown() {
    const remaining = Math.max(0, TARGET_UTC_MS - Date.now());
    const total = Math.ceil(remaining / 1000);
    const days = Math.floor(total / 86400);
    const hours = Math.floor((total % 86400) / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const seconds = total % 60;
    $("days").textContent = String(days).padStart(2, "0");
    $("hours").textContent = String(hours).padStart(2, "0");
    $("minutes").textContent = String(minutes).padStart(2, "0");
    $("seconds").textContent = String(seconds).padStart(2, "0");
    if (remaining <= 3000 && !finaleStarted) beginFinale();
    if (remaining === 0) revealNewYear();
  }

  // Scrapbook cards: prompts are deliberately editable, not fabricated memories.
  const memoryGrid = $("memoryGrid");
  if (memoryGrid && Array.isArray(content.memories)) {
    const symbols = ["✿", "☻", "✧", "☼", "♡", "✳"];
    memoryGrid.innerHTML = content.memories.map((m, i) => `
      <article class="memory-card card-blue memory-card-${i+1}">
        <span class="tape ${m.theme === "lilac" ? "tape-lilac" : m.theme === "cream" ? "tape-gold" : ""}"></span>
        <span class="card-number">${escapeHTML(m.label || `MEMORY ${String(i+1).padStart(2,"0")}`)}</span>
        <div class="memory-doodle">${symbols[i % symbols.length]}</div>
        <h3>${escapeHTML(m.title || "A little memory")}</h3>
        <p>${escapeHTML(m.description || "")}</p>
        <span class="card-foot">${escapeHTML(m.footer || "kept with care")}</span>
      </article>`).join("");
  }

  // Optional timeline: it remains absent until Ayush adds real entries in content.js.
  const timelineWrap = $("timelineWrap"), timelineList = $("timelineList");
  if (timelineWrap && timelineList && Array.isArray(content.timeline)) {
    const entries = content.timeline.filter(item => {
      const title = String(item.title || "").trim(), note = String(item.note || "").trim();
      return title && !title.startsWith("[") && note && !note.startsWith("[");
    });
    if (entries.length) {
      timelineList.innerHTML = entries.map(item => `<article class="timeline-entry"><span>${escapeHTML(item.date || "A LITTLE MEMORY")}</span><h4>${escapeHTML(item.title)}</h4><p>${escapeHTML(item.note)}</p></article>`).join("");
      timelineWrap.hidden = false;
    }
  }

  // Four-photo scrapbook: first card is a two-image collage; second has a
  // scroll-triggered cuteness meter that starts empty and fills on entry.
  const photoGrid = $("photoGrid");
  if (photoGrid && Array.isArray(content.photos)) {
    photoGrid.innerHTML = content.photos.map((photo, i) => {
      const index = String(i + 1).padStart(2, "0");
      let visual = "";
      if (photo.type === "collage") {
        const mine = photo.yourPhoto || "", hers = photo.herPhoto || "";
        visual = `<div class="photo-collage">
          <button class="photo-open collage-shot collage-you" type="button" aria-label="Open Ayush's photograph"><img src="${escapeHTML(mine)}" alt="Ayush" loading="lazy"></button>
          <button class="photo-open collage-shot collage-her" type="button" aria-label="Open Vanya's photograph"><img src="${escapeHTML(hers)}" alt="Vanya" loading="lazy"></button>
          <span class="collage-heart" aria-hidden="true">♡</span>
        </div>`;
      } else if (photo.type === "cuteness") {
        visual = `<button class="photo-open" type="button" aria-label="Open photograph ${index}"><img src="${escapeHTML(photo.src || "")}" alt="Vanya" loading="lazy"></button>
          <div class="cuteness-meter" data-meter>
            <div class="meter-heading"><span></span><strong>CUTENESS LEVEL</strong></div>
            <div class="meter-track" role="img" aria-label="Cuteness level exceeded the measuring scale"><span class="meter-fill"></span><i class="meter-overflow">✦</i></div>
            <p class="meter-caption">${escapeHTML(photo.meterLabel || "Exceeded the measuring scale")}</p>
          </div>`;
      } else {
        visual = `<button class="photo-open" type="button" aria-label="Open photograph ${index}"><img src="${escapeHTML(photo.src || "")}" alt="${escapeHTML(photo.caption || "A memory")}" loading="lazy"></button>`;
      }
      return `<figure class="photo-placeholder ${i === 0 ? "photo-tall photo-collage-card" : ""} ${photo.type === "cuteness" ? "photo-cuteness-card" : ""}">
        ${visual}
        <figcaption><strong>${escapeHTML(photo.caption || `Photo ${index}`)}</strong><small>${escapeHTML(photo.date || "")}</small></figcaption>
      </figure>`;
    }).join("");

    photoGrid.querySelectorAll(".photo-open").forEach(btn => btn.addEventListener("click", () => {
      const img = btn.querySelector("img");
      if (img && img.src) openLightbox(img.src, img.alt);
    }));

    // Reveal the full meter only when the actual cuteness photo card enters
    // the viewport. Reading the memory cards above the gallery will not trigger it.
    const cutenessCard = photoGrid.querySelector(".photo-cuteness-card");
    if (cutenessCard && "IntersectionObserver" in window) {
      const meterObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.35) {
            const meter = entry.target.querySelector("[data-meter]");
            if (meter) meter.classList.add("meter-in-view");
            meterObserver.unobserve(entry.target);
          }
        });
      }, { threshold: [0, 0.35], rootMargin: "0px 0px -8% 0px" });
      meterObserver.observe(cutenessCard);
    } else if (cutenessCard) {
      // Older-browser fallback: trigger only after the photo card is on screen.
      const revealMeterOnScroll = () => {
        const rect = cutenessCard.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.82 && rect.bottom > 0) {
          cutenessCard.querySelector("[data-meter]")?.classList.add("meter-in-view");
          window.removeEventListener("scroll", revealMeterOnScroll);
        }
      };
      window.addEventListener("scroll", revealMeterOnScroll, { passive: true });
      revealMeterOnScroll();
    }
  }
  function openLightbox(src, alt) {
    const overlay = document.createElement("div");
    overlay.className = "lightbox"; overlay.setAttribute("role", "dialog"); overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Photograph viewer");
    overlay.innerHTML = `<button type="button" aria-label="Close photograph" class="lightbox-close">×</button><img src="${src}" alt="${escapeHTML(alt)}">`;
    document.body.appendChild(overlay);
    const close = () => overlay.remove();
    overlay.addEventListener("click", e => { if (e.target === overlay || e.target.closest(".lightbox-close")) close(); });
    document.addEventListener("keydown", function esc(e) { if (e.key === "Escape") { close(); document.removeEventListener("keydown", esc); } });
    overlay.querySelector("button").focus();
  }
  const lightboxStyle = document.createElement("style");
  lightboxStyle.textContent = `.photo-open{display:block;width:100%;padding:0;border:0;background:none;cursor:zoom-in}.photo-open img{display:block;width:100%;height:235px;object-fit:cover}.photo-placeholder:not(.photo-tall) .photo-open img{height:190px}.photo-collage{height:235px;display:grid;grid-template-columns:1fr 1fr;gap:5px;position:relative;overflow:hidden;border-radius:3px;background:#dceaff;padding:5px}.photo-collage .collage-shot{height:100%;min-width:0;overflow:hidden}.photo-collage .collage-shot img{height:100%;object-fit:cover}.collage-you{transform:rotate(-2deg) scale(.98)}.collage-her{transform:rotate(2deg) scale(.98)}.collage-heart{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:#fff;color:#789ac0;box-shadow:0 3px 12px #29496930;font-size:20px}.cuteness-meter{padding:13px 5px 2px}.meter-heading{display:flex;justify-content:flex-end;align-items:center;gap:8px;color:#294b70;font:700 12px 'Inter',sans-serif}.meter-heading strong{font:800 11px 'Inter',sans-serif;letter-spacing:.12em;color:#527da9}.meter-track{height:16px;margin-top:10px;border-radius:20px;background:#e2ebf7;overflow:visible;position:relative;box-shadow:inset 0 1px 3px #29496920,0 2px 7px #29496912;border:1px solid #c8d9ed}.meter-fill{display:block;width:7%;height:100%;border-radius:20px;background:linear-gradient(90deg,#a9c9ed,#7fa9d8,#a99de2);transition:width 1.8s cubic-bezier(.2,.8,.2,1);box-shadow:0 0 8px #88addb70}.meter-in-view .meter-fill{width:100%}.meter-overflow{position:absolute;right:-8px;top:50%;transform:translateY(-50%);color:#617fcb;font-style:normal;font-size:23px;opacity:0;text-shadow:0 0 9px #b8caff}.meter-in-view .meter-overflow{opacity:1;animation:meterSparkle .8s 1.6s both}.meter-caption{display:inline-block;margin:11px 0 0;padding:7px 11px;border-radius:999px;background:#eaf2fc;border:1px solid #d4e3f5;color:#294b70;font:700 13px 'Inter',sans-serif;letter-spacing:.005em;box-shadow:0 3px 10px #29496912}.photo-cuteness-card .photo-open img{height:190px}.lightbox{position:fixed;inset:0;z-index:80;background:#08172bed;display:grid;place-items:center;padding:35px}.lightbox img{max-width:min(100%,1000px);max-height:85vh;object-fit:contain;box-shadow:0 20px 70px #0008}.lightbox-close{position:absolute;top:18px;right:22px;border:1px solid #ffffff66;background:#ffffff18;color:white;border-radius:50%;width:40px;height:40px;font-size:25px;cursor:pointer}`;
  document.head.appendChild(lightboxStyle);

  // Little hidden notes.
  $("secretButton")?.addEventListener("click", () => {
    const note = $("secretNote"), isHidden = note.hidden;
    note.hidden = !isHidden; $("secretButton").setAttribute("aria-expanded", String(isHidden));
    $("secretButton").innerHTML = isHidden ? "A little note, just for you <span>♡</span>" : "Psst… one tiny extra note <span>♡</span>";
  });
  $("puffSecretButton")?.addEventListener("click", () => {
    const note = $("puffSecret"), hidden = note.hidden;
    note.hidden = !hidden; note.classList.toggle("puff-note-open", !hidden);
  });

  // Original soft synthesized BGM and sound effects. Audio starts only after
  // the visitor deliberately enables the sound toggle (browser autoplay safe).
  function setupAudio() {
    if (audioContext) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) throw new Error("Audio unavailable");
    audioContext = new AudioCtx();
    masterGain = audioContext.createGain(); masterGain.gain.value = .72; masterGain.connect(audioContext.destination);
    musicGain = audioContext.createGain(); musicGain.gain.value = .44; musicGain.connect(masterGain);
    sfxGain = audioContext.createGain(); sfxGain.gain.value = .9; sfxGain.connect(masterGain);
  }
  function tone(freq, duration=.35, volume=.09, waveform="sine", delay=0, destination=sfxGain, endFreq=null) {
    if (!musicOn || !audioContext || !destination) return;
    const osc = audioContext.createOscillator(), gain = audioContext.createGain();
    const t = audioContext.currentTime + delay;
    osc.type = waveform; osc.frequency.setValueAtTime(freq, t);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(1,endFreq), t+duration);
    gain.gain.setValueAtTime(.0001,t);
    gain.gain.exponentialRampToValueAtTime(Math.max(.0002,volume),t+.018);
    gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
    osc.connect(gain); gain.connect(destination); osc.start(t); osc.stop(t+duration+.025);
  }
  function playClickSound() {
    if (!musicOn || !audioContext || audioContext.state !== "running") return;
    tone(740,.075,.075,"triangle",0,sfxGain,590);
    tone(1080,.11,.045,"sine",.035,sfxGain,820);
  }
  function playCountdownSound(step) {
    if (!musicOn || !audioContext || audioContext.state !== "running") return;
    const notes={3:493.88,2:659.25,1:880}; const f=notes[step]||880;
    tone(f,.28,.16,"triangle",0,sfxGain,f*.72);
    tone(f*2,.18,.055,"sine",.025,sfxGain,f*1.6);
  }
  function playNewYearSound() {
    if (!musicOn || !audioContext || audioContext.state !== "running") return;
    [523.25,659.25,783.99,1046.5].forEach((f,i)=>tone(f,1.25,.12,"sine",i*.13,sfxGain,f*.985));
    tone(392,1.6,.065,"triangle",.12,sfxGain,784);
    window.setTimeout(()=>{ if(musicOn) { tone(880,.42,.07,"sine",0,sfxGain,1320); tone(1174.66,.55,.055,"sine",.08,sfxGain,1568); } },520);
  }
  const melody=[
    [523.25,659.25,783.99,659.25], [493.88,587.33,783.99,587.33],
    [440,523.25,659.25,523.25], [349.23,440,523.25,440]
  ];
  function playMusicStep() {
    if (!musicOn || !audioContext || audioContext.state !== "running") return;
    const bar=Math.floor(musicStep/4)%melody.length, beat=musicStep%4, note=melody[bar][beat];
    tone(note,.72,.043,"sine",0,musicGain,note*1.003);
    tone(note/2,1.25,.018,"triangle",0,musicGain,note/2*.998);
    if (beat===0) {
      const chordRoots=[261.63,246.94,220,174.61];
      tone(chordRoots[bar],2.35,.026,"sine",.02,musicGain,chordRoots[bar]*.999);
      tone(chordRoots[bar]*1.5,1.9,.014,"sine",.06,musicGain,chordRoots[bar]*1.5);
    }
    musicStep++;
    musicTimer=window.setTimeout(playMusicStep,620);
  }
  function startMusic() { if (musicTimer) return; musicStep=0; playMusicStep(); }
  async function toggleMusic() {
    if (musicOn) {
      musicOn=false; if(musicTimer) window.clearTimeout(musicTimer); musicTimer=null;
      if (externalAudio) externalAudio.pause();
      if (audioContext && audioContext.state === "running") await audioContext.suspend();
      $("musicLabel").textContent="Sound off"; $("musicToggle").setAttribute("aria-pressed","false"); return;
    }
    try {
      setupAudio(); await audioContext.resume(); musicOn=true;
      if (content.musicSrc) {
        if (!externalAudio) { externalAudio=new Audio(content.musicSrc); externalAudio.loop=true; externalAudio.volume=.24; }
        await externalAudio.play();
      } else startMusic();
      $("musicLabel").textContent="Sound on"; $("musicToggle").setAttribute("aria-pressed","true");
      playClickSound();
    } catch(err) { musicOn=false; $("musicLabel").textContent="Audio unavailable"; window.setTimeout(()=>$("musicLabel").textContent="Sound off",1800); }
  }
  $("musicToggle")?.addEventListener("click", toggleMusic);
  // One soft click for interactive controls while sound is enabled.
  document.addEventListener("click", e => {
    const control=e.target.closest("button, a");
    if (control && control.id!=="musicToggle") playClickSound();
  });

  // Cinematic 3–2–1 and grand midnight reveal.
  const overlay = $("celebration"), canvas = $("fireworksCanvas"), ctx = canvas.getContext("2d");
  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr); canvas.height = Math.floor(window.innerHeight * dpr);
    canvas.style.width = window.innerWidth + "px"; canvas.style.height = window.innerHeight + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeCanvas(); window.addEventListener("resize", resizeCanvas);

  const palette = ["#d7efff", "#8bc5ff", "#b9b8ff", "#ffffff", "#f6e8ff", "#75e0e8", "#ffe6ad"];
  function burst(x, y, count = 90, power = 5.5) {
    for (let i=0; i<count; i++) {
      const angle = Math.PI * 2 * i / count + Math.random() * .08;
      const speed = .7 + Math.random() * power;
      particles.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,gravity:.035+Math.random()*.025,life:70+Math.random()*50,max:120,size:1.3+Math.random()*3.2,color:palette[Math.floor(Math.random()*palette.length)],spark:Math.random()>.72});
    }
  }
  function launchFirework() {
    const x = window.innerWidth * (.12 + Math.random() * .76);
    const y = window.innerHeight * (.12 + Math.random() * .42);
    launchers.push({x, y:window.innerHeight+10, target:y, vx:(Math.random()-.5)*1.1, speed:7+Math.random()*3, color:palette[Math.floor(Math.random()*palette.length)]});
  }
  function renderFireworks() {
    if (!overlay.classList.contains("active")) { animationFrame = null; return; }
    ctx.clearRect(0,0,window.innerWidth,window.innerHeight);
    if (celebrationRevealed && Math.random() < .105) launchFirework();
    launchers = launchers.filter(r => r.y > r.target);
    launchers.forEach(r => {
      r.x += r.vx; r.y -= r.speed;
      ctx.fillStyle = r.color; ctx.shadowBlur = 14; ctx.shadowColor = r.color;
      ctx.beginPath(); ctx.arc(r.x,r.y,2.4,0,Math.PI*2); ctx.fill(); ctx.shadowBlur = 0;
      if (r.y <= r.target) burst(r.x,r.y,65+Math.floor(Math.random()*45),6.4);
    });
    particles = particles.filter(p => p.life > 0);
    particles.forEach(p => {
      p.x += p.vx; p.y += p.vy; p.vy += p.gravity; p.vx *= .991; p.life--;
      ctx.globalAlpha = Math.max(0,p.life/p.max); ctx.fillStyle = p.color;
      if (p.spark) { ctx.fillRect(p.x,p.y,p.size*.65,p.size*2.8); }
      else { ctx.beginPath(); ctx.arc(p.x,p.y,p.size,0,Math.PI*2); ctx.fill(); }
    });
    ctx.globalAlpha = 1;
    animationFrame = requestAnimationFrame(renderFireworks);
  }
  function makeStars() {
    const holder = $("celebrationStars"); holder.innerHTML = "";
    for (let i=0;i<75;i++) {
      const star = document.createElement("span"); star.className = "celebration-star";
      star.textContent = i%4===0 ? "✦" : i%4===1 ? "·" : i%4===2 ? "✧" : "＋";
      star.style.left = Math.random()*100+"%"; star.style.top = Math.random()*100+"%";
      star.style.fontSize = (7+Math.random()*22)+"px"; star.style.animationDelay = Math.random()*2.5+"s";
      holder.appendChild(star);
    }
  }
  function beginFinale() {
    if (finaleStarted) return;
    finaleStarted = true;
    overlay.classList.add("active", "finale-counting"); overlay.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden"; makeStars();
    if (!animationFrame) renderFireworks();
    const number = $("finaleNumber");
    let last = 4;
    const tick = () => {
      const remaining = Math.max(0, TARGET_UTC_MS - Date.now());
      const next = Math.max(1, Math.ceil(remaining / 1000));
      if (remaining > 0 && next !== last) {
        last = next; number.textContent = String(next);
        playCountdownSound(next);
        number.classList.remove("number-pulse"); void number.offsetWidth; number.classList.add("number-pulse");
        burst(window.innerWidth*.5, window.innerHeight*.43, 24, 2.7);
      }
      if (remaining <= 0) { clearInterval(finaleInterval); finaleInterval = null; revealNewYear(); }
    };
    number.textContent = "3"; number.classList.add("number-pulse");
    playCountdownSound(3);
    burst(window.innerWidth*.5, window.innerHeight*.42, 30, 3.1);
    finaleInterval = window.setInterval(tick, 35);
  }
  function revealNewYear() {
    if (celebrationRevealed) return;
    celebrationRevealed = true;
    overlay.classList.remove("finale-counting"); overlay.classList.add("new-year-revealed");
    $("countdownFinale").setAttribute("aria-hidden", "true");
    $("celebrationContent").setAttribute("aria-hidden", "false");
    $("countdownCaption").textContent = "A brand-new year is here";
    $("days").textContent = "00"; $("hours").textContent = "00"; $("minutes").textContent = "00"; $("seconds").textContent = "00";
    playNewYearSound(); overlay.classList.add("midnight-flash");
    burst(window.innerWidth*.5, window.innerHeight*.42, 210, 8.5);
    burst(window.innerWidth*.18, window.innerHeight*.34, 105, 7.4);
    burst(window.innerWidth*.82, window.innerHeight*.32, 105, 7.4);
    const sequence = [
      [250, () => { burst(window.innerWidth*.5, window.innerHeight*.25, 150, 8); launchFirework(); }],
      [750, () => { burst(window.innerWidth*.28, window.innerHeight*.26, 105, 7.2); burst(window.innerWidth*.72, window.innerHeight*.22, 105, 7.2); }],
      [1450, () => { for(let i=0;i<4;i++) launchFirework(); }],
      [2600, () => { burst(window.innerWidth*.5, window.innerHeight*.18, 130, 8); }],
      [4200, () => { for(let i=0;i<3;i++) launchFirework(); }]
    ];
    sequence.forEach(([delay, fn]) => celebrationTimers.push(window.setTimeout(fn, delay)));
    window.setTimeout(() => overlay.classList.remove("midnight-flash"), 850);
    window.setTimeout(() => { timelineInvitation?.classList.add("invitation-visible"); timelineInvitation?.setAttribute("aria-hidden", "false"); playClickSound(); }, 10000);
  }
  function closeCelebration() {
    overlay.classList.remove("active", "finale-counting", "new-year-revealed", "midnight-flash");
    overlay.setAttribute("aria-hidden", "true"); document.body.style.overflow = "";
    if (animationFrame) cancelAnimationFrame(animationFrame); animationFrame = null;
    if (finaleInterval) clearInterval(finaleInterval); finaleInterval = null;
    celebrationTimers.forEach(clearTimeout); celebrationTimers = [];
    particles = []; launchers = [];
  }
  $("closeCelebration")?.addEventListener("click", closeCelebration);
  document.addEventListener("keydown", e => { if (e.key === "Escape" && overlay.classList.contains("active") && celebrationRevealed) closeCelebration(); });

  // Start only after every finale dependency has been initialized. This also
  // handles visitors who open the page during the final three seconds.
  updateCountdown();
  window.setInterval(updateCountdown, 100);
  // Surprise life timeline: invitation appears ten seconds after New Year.
  const timelineInvitation=$('timelineInvitation'), timelineOverlay=$('lifeTimelineOverlay'), lifeTimelineList=$('lifeTimelineList');
  function renderLifeTimeline(){if(!lifeTimelineList||!Array.isArray(content.lifeTimeline))return;lifeTimelineList.innerHTML=content.lifeTimeline.map((item,i)=>`<article class="life-timeline-item ${item.kind==='special'?'timeline-special':''}"><div class="timeline-marker"><span>${item.kind==='special'?'♡':String(i+1).padStart(2,'0')}</span></div><div class="timeline-entry"><div class="timeline-age">${escapeHTML(item.age)}</div><h3>${escapeHTML(item.title)}</h3><figure class="timeline-photo-frame"><button class="timeline-photo-open" type="button" aria-label="View ${escapeHTML(item.title)} photograph"><img src="${escapeHTML(item.src)}" alt="${escapeHTML(item.title)}" loading="lazy"></button><figcaption>${escapeHTML(item.caption)}</figcaption></figure>${item.note?`<p class="timeline-hand-note">↗ ${escapeHTML(item.note)}</p>`:''}</div></article>`).join('');lifeTimelineList.querySelectorAll('.timeline-photo-open').forEach(b=>b.addEventListener('click',()=>{const im=b.querySelector('img');if(im)openLightbox(im.src,im.alt);playClickSound()}));}
  function openLifeTimeline(){renderLifeTimeline();timelineOverlay?.classList.add('timeline-open');timelineOverlay?.setAttribute('aria-hidden','false');document.body.classList.add('timeline-modal-open');playClickSound();$('closeLifeTimeline')?.focus();}
  function closeLifeTimeline(){timelineOverlay?.classList.remove('timeline-open');timelineOverlay?.setAttribute('aria-hidden','true');document.body.classList.remove('timeline-modal-open');$('openLifeTimeline')?.focus();}
  $('openLifeTimeline')?.addEventListener('click',openLifeTimeline);$('closeLifeTimeline')?.addEventListener('click',closeLifeTimeline);timelineOverlay?.addEventListener('click',e=>{if(e.target===timelineOverlay)closeLifeTimeline()});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&timelineOverlay?.classList.contains('timeline-open'))closeLifeTimeline()});

})();
