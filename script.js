// ==========================================
// SETTINGS
// RSVP: Apps Script-ის Web app URL (იხ. RSVP-SETUP.md)
// ==========================================

const RSVP_URL = 'PASTE_APPS_SCRIPT_URL_HERE';
const WEDDING_DATE = new Date('2027-06-12T15:00:00+04:00');
const RSVP_THANKS_YES = 'გელოდებით 12 ივნისს! ♡';
const RSVP_THANKS_NO = 'გვენანება, რომ ვერ მოხვალთ. მადლობა, რომ შეგვატყობინეთ.';


// ==========================================
// MUSIC
// ==========================================

const music = document.getElementById('bgMusic');
const musicBtn = document.getElementById('musicBtn');

const setMusicState = (isPlaying) => {
  musicBtn.classList.toggle('playing', isPlaying);
  musicBtn.setAttribute('aria-pressed', String(isPlaying));
  musicBtn.setAttribute('aria-label', isPlaying ? 'მუსიკის გამორთვა' : 'მუსიკის ჩართვა');
};

const playMusic = () => music.play().then(() => setMusicState(true)).catch(() => setMusicState(false));

musicBtn.addEventListener('click', () => (music.paused ? playMusic() : music.pause()));
music.addEventListener('pause', () => setMusicState(false));
music.addEventListener('play', () => setMusicState(true));


// ==========================================
// SCROLL REVEAL (starts when the envelope opens)
// ==========================================

const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('in');
    revealObserver.unobserve(entry.target);
  });
}, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });

const startReveals = () => {
  document.querySelectorAll('section, footer').forEach((block) => {
    block.querySelectorAll('.reveal, .pop').forEach((node, index) => {
      node.style.transitionDelay = `${Math.min(index, 5) * 90}ms`;
      revealObserver.observe(node);
    });
  });
};


// ==========================================
// OPEN ENVELOPE
// ==========================================

const intro = document.getElementById('envelopeIntro');

document.getElementById('openSeal').addEventListener('click', () => {
  intro.classList.add('opening');
  document.body.classList.add('opened');
  document.body.classList.remove('locked');
  window.scrollTo({ top: 0, behavior: 'instant' });
  music.currentTime = 0;
  playMusic();
  setTimeout(startReveals, 900);
  setTimeout(() => intro.remove(), 1900);
}, { once: true });


// ==========================================
// COUNTDOWN
// ==========================================

const cells = Object.fromEntries(['d', 'h', 'm', 's'].map((unit) => [unit, document.querySelector(`[data-unit="${unit}"]`)]));
const pad = (value) => String(value).padStart(2, '0');

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const setCell = (cell, value) => {
  const text = String(value);
  if (cell.textContent === text) return;
  cell.textContent = text;
  if (reduceMotion || !document.body.classList.contains('opened')) return;
  cell.animate(
    [{ transform: 'translateY(-40%)', opacity: 0 }, { transform: 'none', opacity: 1 }],
    { duration: 420, easing: 'cubic-bezier(.22, .8, .24, 1)' }
  );
};

const tick = () => {
  const seconds = Math.floor(Math.max(0, WEDDING_DATE - Date.now()) / 1000);
  setCell(cells.d, Math.floor(seconds / 86400));
  setCell(cells.h, pad(Math.floor((seconds % 86400) / 3600)));
  setCell(cells.m, pad(Math.floor((seconds % 3600) / 60)));
  setCell(cells.s, pad(seconds % 60));
};

tick();
setInterval(tick, 1000);


// ==========================================
// ADD TO CALENDAR (iPhone/Mac → .ics, others → Google Calendar)
// ==========================================

const EVENT = {
  title: 'სესილისა და ედუარდის ქორწილი',
  place: 'მამული „ვენახი“, მუხრანი',
  start: '20270612T110000Z',
  end: '20270612T220000Z'
};

document.getElementById('addToCalendar').addEventListener('click', () => {
  if (/iPhone|iPad|Macintosh/.test(navigator.userAgent)) {
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT', `DTSTART:${EVENT.start}`, `DTEND:${EVENT.end}`,
      `SUMMARY:${EVENT.title}`, `LOCATION:${EVENT.place}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    link.download = 'wedding.ics';
    link.click();
    return;
  }
  const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(EVENT.title)}&dates=${EVENT.start}/${EVENT.end}&location=${encodeURIComponent(EVENT.place)}`;
  window.open(url, '_blank', 'noopener');
});


// ==========================================
// CHAMPAGNE LINE
// ==========================================

const timeline = document.getElementById('timeline');
const pourFill = document.getElementById('pourFill');
const heroArt = document.getElementById('heroArt');
const marginArt = [...document.querySelectorAll('.margin-art img')];
let frameQueued = false;

const onScroll = () => {
  const rect = timeline.getBoundingClientRect();
  const progress = (window.innerHeight * 0.7 - rect.top) / rect.height;
  pourFill.style.strokeDashoffset = String(1 - Math.min(1, Math.max(0, progress)));
  heroArt.style.setProperty('--parallax', `${Math.min(window.scrollY, 900) * 0.06}px`);
  marginArt.forEach((img) => img.style.setProperty('--shift', `${-window.scrollY * Number(img.dataset.depth)}px`));
  frameQueued = false;
};

window.addEventListener('scroll', () => {
  if (frameQueued) return;
  frameQueued = true;
  requestAnimationFrame(onScroll);
}, { passive: true });
window.addEventListener('resize', onScroll);
onScroll();


// ==========================================
// COPY IBAN
// ==========================================

const copyBtn = document.getElementById('copyIban');

copyBtn.addEventListener('click', async () => {
  const iban = document.getElementById('iban').textContent.replace(/\s+/g, '');
  try {
    await navigator.clipboard.writeText(iban);
  } catch (error) {
    const helper = Object.assign(document.createElement('textarea'), { value: iban });
    document.body.appendChild(helper);
    helper.select();
    document.execCommand('copy');
    helper.remove();
  }
  copyBtn.textContent = 'დაკოპირდა ✓';
  copyBtn.classList.add('done');
  setTimeout(() => {
    copyBtn.textContent = 'დაკოპირება';
    copyBtn.classList.remove('done');
  }, 2200);
});


// ==========================================
// RSVP
// ==========================================

const rsvpForm = document.getElementById('rsvpForm');
const rsvpDone = document.getElementById('rsvpDone');
const statusEl = document.getElementById('formStatus');
const guestsOut = document.getElementById('guests');
const nameInput = document.getElementById('name');

document.querySelectorAll('[data-step]').forEach((button) => {
  button.addEventListener('click', () => {
    guestsOut.textContent = Math.min(6, Math.max(1, Number(guestsOut.textContent) + Number(button.dataset.step)));
  });
});

rsvpForm.addEventListener('change', (event) => {
  if (event.target.name !== 'attendance') return;
  document.getElementById('attendField').classList.remove('invalid');
  rsvpForm.classList.toggle('declined', event.target.value === 'no');
});

nameInput.addEventListener('input', () => document.getElementById('nameField').classList.remove('invalid'));

const showDone = (name, coming) => {
  document.getElementById('doneTitle').textContent = `მადლობა, ${name.split(' ')[0]}!`;
  document.getElementById('doneText').textContent = coming ? RSVP_THANKS_YES : RSVP_THANKS_NO;
  rsvpForm.hidden = true;
  rsvpDone.hidden = false;
  rsvpDone.classList.add('in');
};

document.getElementById('rsvpAgain').addEventListener('click', () => {
  rsvpForm.reset();
  rsvpForm.classList.remove('declined');
  guestsOut.textContent = '1';
  statusEl.textContent = '';
  rsvpDone.hidden = true;
  rsvpForm.hidden = false;
  nameInput.focus();
});

rsvpForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const button = rsvpForm.querySelector('.submit');
  const name = nameInput.value.trim();
  const attendance = rsvpForm.querySelector('input[name="attendance"]:checked');

  document.getElementById('nameField').classList.toggle('invalid', !name);
  document.getElementById('attendField').classList.toggle('invalid', !attendance);
  statusEl.textContent = '';

  if (!name) { nameInput.focus(); return; }
  if (!attendance) return;

  if (RSVP_URL.startsWith('PASTE_')) {
    statusEl.textContent = 'RSVP ჯერ არ არის დაკავშირებული Google Sheet-თან.';
    return;
  }

  button.disabled = true;
  button.textContent = 'იგზავნება...';

  try {
    // text/plain keeps this a "simple" request, so Apps Script accepts it without a CORS preflight
    await fetch(RSVP_URL, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        name,
        attendance: attendance.value,
        guests: attendance.value === 'yes' ? guestsOut.textContent : '0',
        note: document.getElementById('note').value.trim()
      })
    });
    showDone(name, attendance.value === 'yes');
  } catch (error) {
    statusEl.textContent = 'დაფიქსირდა შეცდომა. გთხოვთ, სცადოთ თავიდან.';
  } finally {
    button.disabled = false;
    button.textContent = 'პასუხის გაგზავნა';
  }
});
